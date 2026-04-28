import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
}

interface UIState {
  toastQueue: Toast[];
  loadingFlags: Record<string, boolean>;
  modalState: { open: boolean; type: string | null; data?: unknown };
}

const initialState: UIState = {
  toastQueue: [],
  loadingFlags: {},
  modalState: { open: false, type: null },
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    showToast(state, action: PayloadAction<Omit<Toast, 'id'>>) {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      state.toastQueue.push({ ...action.payload, id });
    },
    dismissToast(state, action: PayloadAction<string>) {
      state.toastQueue = state.toastQueue.filter(t => t.id !== action.payload);
    },
    setLoading(state, action: PayloadAction<{ key: string; value: boolean }>) {
      state.loadingFlags[action.payload.key] = action.payload.value;
    },
    openModal(state, action: PayloadAction<{ type: string; data?: unknown }>) {
      state.modalState = { open: true, type: action.payload.type, data: action.payload.data };
    },
    closeModal(state) {
      state.modalState = { open: false, type: null };
    },
  },
});

export const { showToast, dismissToast, setLoading, openModal, closeModal } = uiSlice.actions;
export default uiSlice.reducer;
