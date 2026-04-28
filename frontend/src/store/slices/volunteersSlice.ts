import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { Volunteer } from '../../types';
import * as volunteersApi from '../../api/volunteersApi';

interface VolunteersState {
  volunteers: Volunteer[];
  selectedVolunteer: Volunteer | null;
  loading: { fetch: boolean; create: boolean; update: boolean; dispatch: boolean; rating: boolean };
  error: string | null;
}

const initialState: VolunteersState = {
  volunteers: [],
  selectedVolunteer: null,
  loading: { fetch: false, create: false, update: false, dispatch: false, rating: false },
  error: null,
};

export const fetchVolunteers = createAsyncThunk('volunteers/fetchAll', async () => {
  return volunteersApi.getVolunteers();
});

export const createVolunteer = createAsyncThunk(
  'volunteers/create',
  async (data: Parameters<typeof volunteersApi.createVolunteer>[0]) => {
    return volunteersApi.createVolunteer(data);
  }
);

export const updateVolunteer = createAsyncThunk(
  'volunteers/update',
  async ({ volunteerId, patch }: { volunteerId: string; patch: Partial<Volunteer> }) => {
    await volunteersApi.updateVolunteer(volunteerId, patch);
    return { volunteerId, patch };
  }
);

export const dispatchVolunteer = createAsyncThunk(
  'volunteers/dispatch',
  async ({ volunteerId, needId }: { volunteerId: string; needId: string }) => {
    return volunteersApi.dispatch(volunteerId, needId);
  }
);

export const submitRating = createAsyncThunk(
  'volunteers/submitRating',
  async ({ taskId, rating, notes }: { taskId: string; rating: number; notes?: string }) => {
    return volunteersApi.submitRating(taskId, rating, notes);
  }
);

const volunteersSlice = createSlice({
  name: 'volunteers',
  initialState,
  reducers: {
    setVolunteers(state, action: PayloadAction<Volunteer[]>) {
      state.volunteers = action.payload;
    },
    selectVolunteer(state, action: PayloadAction<Volunteer | null>) {
      state.selectedVolunteer = action.payload;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(fetchVolunteers.pending, state => { state.loading.fetch = true; })
      .addCase(fetchVolunteers.fulfilled, (state, action) => {
        state.loading.fetch = false;
        state.volunteers = action.payload;
      })
      .addCase(fetchVolunteers.rejected, (state, action) => {
        state.loading.fetch = false;
        state.error = action.error.message || 'Failed to fetch volunteers';
      })
      .addCase(createVolunteer.pending, state => { state.loading.create = true; })
      .addCase(createVolunteer.fulfilled, state => { state.loading.create = false; })
      .addCase(createVolunteer.rejected, (state, action) => {
        state.loading.create = false;
        state.error = action.error.message || 'Failed to create volunteer';
      })
      .addCase(updateVolunteer.pending, state => { state.loading.update = true; })
      .addCase(updateVolunteer.fulfilled, (state, action) => {
        state.loading.update = false;
        const { volunteerId, patch } = action.payload;
        const idx = state.volunteers.findIndex(v => v.id === volunteerId);
        if (idx >= 0) state.volunteers[idx] = { ...state.volunteers[idx], ...patch };
      })
      .addCase(updateVolunteer.rejected, (state, action) => {
        state.loading.update = false;
        state.error = action.error.message || 'Failed to update volunteer';
      })
      .addCase(dispatchVolunteer.pending, state => { state.loading.dispatch = true; })
      .addCase(dispatchVolunteer.fulfilled, state => { state.loading.dispatch = false; })
      .addCase(dispatchVolunteer.rejected, (state, action) => {
        state.loading.dispatch = false;
        state.error = action.error.message || 'Dispatch failed';
      })
      .addCase(submitRating.pending, state => { state.loading.rating = true; })
      .addCase(submitRating.fulfilled, state => { state.loading.rating = false; })
      .addCase(submitRating.rejected, (state, action) => {
        state.loading.rating = false;
        state.error = action.error.message || 'Rating submission failed';
      });
  },
});

export const { setVolunteers, selectVolunteer } = volunteersSlice.actions;
export default volunteersSlice.reducer;
