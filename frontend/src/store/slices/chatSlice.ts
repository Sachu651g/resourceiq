import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { ChatMessage } from '../../types';

interface ChatState {
  conversationHistory: ChatMessage[];
  isStreaming: boolean;
  streamingToken: string;
  sessionId: string | null;
  error: string | null;
}

const initialState: ChatState = {
  conversationHistory: [],
  isStreaming: false,
  streamingToken: '',
  sessionId: null,
  error: null,
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setSessionId(state, action: PayloadAction<string>) {
      state.sessionId = action.payload;
    },
    appendMessage(state, action: PayloadAction<ChatMessage>) {
      state.conversationHistory.push(action.payload);
      state.streamingToken = '';
      state.isStreaming = false;
    },
    appendToken(state, action: PayloadAction<string>) {
      state.streamingToken += action.payload;
      state.isStreaming = true;
    },
    clearStream(state) {
      state.streamingToken = '';
      state.isStreaming = false;
    },
    resetSession(state) {
      state.conversationHistory = [];
      state.streamingToken = '';
      state.isStreaming = false;
      state.sessionId = null;
      state.error = null;
    },
    setError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
      state.isStreaming = false;
    },
  },
});

export const { setSessionId, appendMessage, appendToken, clearStream, resetSession, setError } = chatSlice.actions;
export default chatSlice.reducer;
