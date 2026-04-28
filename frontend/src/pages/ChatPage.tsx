import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../store';
import {
  appendMessage,
  appendToken,
  clearStream,
  resetSession,
  setSessionId,
  setError,
} from '../store/slices/chatSlice';
import { showToast } from '../store/slices/uiSlice';
import { ChatMessageBubble, StreamingBubble } from '../components/chat/ChatMessage';
import { createChatSession, sendMessage, subscribeToStream } from '../api/geminiApi';

export function ChatPage() {
  const dispatch = useDispatch<AppDispatch>();
  const { conversationHistory, isStreaming, streamingToken, sessionId, error } = useSelector(
    (state: RootState) => state.chat
  );
  const [input, setInput] = useState('');
  const [initializing, setInitializing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  // Initialize session on mount
  useEffect(() => {
    const init = async () => {
      setInitializing(true);
      try {
        const sid = await createChatSession();
        dispatch(setSessionId(sid));
      } catch {
        dispatch(showToast({ type: 'error', message: 'Failed to start chat session' }));
      } finally {
        setInitializing(false);
      }
    };
    dispatch(resetSession());
    init();

    return () => {
      cleanupRef.current?.();
    };
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversationHistory, streamingToken]);

  const handleSend = async () => {
    if (!input.trim() || isStreaming || !sessionId) return;

    const userMessage = input.trim();
    setInput('');

    // Add user message to history
    dispatch(appendMessage({
      role: 'user',
      content: userMessage,
      timestamp: new Date().toISOString(),
    }));

    try {
      // Send message to backend
      await sendMessage(sessionId, userMessage);

      // Subscribe to SSE stream
      cleanupRef.current = subscribeToStream(
        sessionId,
        (token) => dispatch(appendToken(token)),
        (fullResponse) => {
          dispatch(appendMessage({
            role: 'assistant',
            content: fullResponse,
            timestamp: new Date().toISOString(),
          }));
        },
        (errMsg) => {
          dispatch(setError(errMsg));
          dispatch(clearStream());
          dispatch(showToast({ type: 'error', message: `AI error: ${errMsg}` }));
        }
      );
    } catch {
      dispatch(clearStream());
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const SUGGESTIONS = [
    'Which area needs the most attention?',
    'How many volunteers are available today?',
    'Generate a summary for donors',
    'What are the top 3 critical needs?',
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-0px)] p-6">
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-gray-900">ResourceIQ Advisor</h1>
        <p className="text-sm text-gray-500 mt-1">AI assistant with live awareness of your needs and volunteer data</p>
      </div>

      <div className="flex-1 bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col overflow-hidden">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6">
          {conversationHistory.length === 0 && !isStreaming && (
            <div className="text-center py-8">
              <p className="text-4xl mb-3">🤖</p>
              <p className="text-gray-600 font-medium">ResourceIQ Advisor</p>
              <p className="text-sm text-gray-400 mt-1 mb-6">Ask me anything about your operations</p>
              <div className="flex flex-wrap gap-2 justify-center">
                {SUGGESTIONS.map(s => (
                  <button
                    key={s}
                    onClick={() => setInput(s)}
                    className="text-xs px-3 py-2 bg-gray-50 hover:bg-blue-50 hover:text-primary border border-gray-200 rounded-full transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {conversationHistory.map((msg, i) => (
            <ChatMessageBubble key={i} message={msg} />
          ))}

          {isStreaming && streamingToken && (
            <StreamingBubble token={streamingToken} />
          )}

          {error && (
            <div className="text-center py-2">
              <p className="text-sm text-red-500">{error}</p>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="border-t border-gray-100 p-4">
          <div className="flex gap-3 items-end">
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={initializing ? 'Initializing...' : 'Ask about needs, volunteers, or operations...'}
              disabled={isStreaming || initializing || !sessionId}
              rows={2}
              className="flex-1 input resize-none text-sm"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isStreaming || initializing || !sessionId}
              className="btn-primary px-5 py-3 flex-shrink-0"
              aria-label="Send message"
            >
              {isStreaming ? '⏳' : '➤'}
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-2">Press Enter to send · Shift+Enter for new line</p>
        </div>
      </div>
    </div>
  );
}
