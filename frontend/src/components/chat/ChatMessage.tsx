import React from 'react';
import { ChatMessage as ChatMessageType } from '../../types';

interface ChatMessageProps {
  message: ChatMessageType;
}

export function ChatMessageBubble({ message }: ChatMessageProps) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-sm mr-2 flex-shrink-0 mt-1">
          🤖
        </div>
      )}
      <div
        className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
          isUser
            ? 'bg-primary text-white rounded-tr-sm'
            : 'bg-gray-100 text-gray-800 rounded-tl-sm'
        }`}
      >
        <p className="whitespace-pre-wrap">{message.content}</p>
        <p className={`text-xs mt-1 ${isUser ? 'text-blue-200' : 'text-gray-400'}`}>
          {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
      {isUser && (
        <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-sm ml-2 flex-shrink-0 mt-1">
          👤
        </div>
      )}
    </div>
  );
}

export function StreamingBubble({ token }: { token: string }) {
  return (
    <div className="flex justify-start mb-4">
      <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-sm mr-2 flex-shrink-0 mt-1">
        🤖
      </div>
      <div className="max-w-[75%] rounded-2xl rounded-tl-sm px-4 py-3 bg-gray-100 text-gray-800 text-sm leading-relaxed">
        <p className="whitespace-pre-wrap">{token}<span className="inline-block w-1.5 h-4 bg-gray-400 ml-0.5 animate-pulse" /></p>
      </div>
    </div>
  );
}
