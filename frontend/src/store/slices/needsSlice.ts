import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { Need, BulkUploadResponse, MatchResponse } from '../../types';
import * as needsApi from '../../api/needsApi';

interface NeedsState {
  needs: Need[];
  selectedNeed: Need | null;
  matchResults: MatchResponse | null;
  uploadResult: BulkUploadResponse | null;
  loading: { fetch: boolean; create: boolean; upload: boolean; match: boolean };
  error: string | null;
}

const initialState: NeedsState = {
  needs: [],
  selectedNeed: null,
  matchResults: null,
  uploadResult: null,
  loading: { fetch: false, create: false, upload: false, match: false },
  error: null,
};

export const fetchNeeds = createAsyncThunk('needs/fetchAll', async (filter?: Record<string, string>) => {
  return needsApi.getNeeds(filter);
});

export const createNeed = createAsyncThunk('needs/create', async (data: Parameters<typeof needsApi.createNeed>[0]) => {
  return needsApi.createNeed(data);
});

export const uploadBulk = createAsyncThunk('needs/uploadBulk', async (file: File) => {
  return needsApi.uploadBulk(file);
});

export const fetchMatches = createAsyncThunk('needs/fetchMatches', async (needId: string) => {
  return needsApi.getMatches(needId);
});

const needsSlice = createSlice({
  name: 'needs',
  initialState,
  reducers: {
    setNeeds(state, action: PayloadAction<Need[]>) {
      state.needs = action.payload;
    },
    upsertNeed(state, action: PayloadAction<Need>) {
      const idx = state.needs.findIndex(n => n.id === action.payload.id);
      if (idx >= 0) state.needs[idx] = action.payload;
      else state.needs.unshift(action.payload);
    },
    selectNeed(state, action: PayloadAction<Need | null>) {
      state.selectedNeed = action.payload;
    },
    clearMatchResults(state) {
      state.matchResults = null;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(fetchNeeds.pending, state => { state.loading.fetch = true; })
      .addCase(fetchNeeds.fulfilled, (state, action) => {
        state.loading.fetch = false;
        state.needs = action.payload;
      })
      .addCase(fetchNeeds.rejected, (state, action) => {
        state.loading.fetch = false;
        state.error = action.error.message || 'Failed to fetch needs';
      })
      .addCase(createNeed.pending, state => { state.loading.create = true; })
      .addCase(createNeed.fulfilled, state => { state.loading.create = false; })
      .addCase(createNeed.rejected, (state, action) => {
        state.loading.create = false;
        state.error = action.error.message || 'Failed to create need';
      })
      .addCase(uploadBulk.pending, state => { state.loading.upload = true; })
      .addCase(uploadBulk.fulfilled, (state, action) => {
        state.loading.upload = false;
        state.uploadResult = action.payload;
      })
      .addCase(uploadBulk.rejected, (state, action) => {
        state.loading.upload = false;
        state.error = action.error.message || 'Upload failed';
      })
      .addCase(fetchMatches.pending, state => { state.loading.match = true; })
      .addCase(fetchMatches.fulfilled, (state, action) => {
        state.loading.match = false;
        state.matchResults = action.payload;
      })
      .addCase(fetchMatches.rejected, (state, action) => {
        state.loading.match = false;
        state.error = action.error.message || 'Failed to fetch matches';
      });
  },
});

export const { setNeeds, upsertNeed, selectNeed, clearMatchResults } = needsSlice.actions;
export default needsSlice.reducer;
