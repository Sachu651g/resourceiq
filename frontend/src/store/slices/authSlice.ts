import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { signInWithEmailAndPassword, signOut, User } from 'firebase/auth';
import { auth } from '../../config/firebase';

interface AuthState {
  user: { uid: string; email: string | null; displayName: string | null } | null;
  role: 'coordinator' | 'volunteer' | null;
  loading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  role: null,
  loading: false,
  error: null,
};

export const signIn = createAsyncThunk(
  'auth/signIn',
  async ({ email, password }: { email: string; password: string }, { rejectWithValue }) => {
    try {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      const token = await credential.user.getIdTokenResult();
      const role = (token.claims['role'] as 'coordinator' | 'volunteer') || 'volunteer';
      return {
        user: {
          uid: credential.user.uid,
          email: credential.user.email,
          displayName: credential.user.displayName,
        },
        role,
      };
    } catch (err: any) {
      return rejectWithValue(err.message || 'Sign in failed');
    }
  }
);

export const signOutUser = createAsyncThunk('auth/signOut', async () => {
  await signOut(auth);
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser(state, action: PayloadAction<{ uid: string; email: string | null; displayName: string | null; role: 'coordinator' | 'volunteer' }>) {
      state.user = {
        uid: action.payload.uid,
        email: action.payload.email,
        displayName: action.payload.displayName,
      };
      state.role = action.payload.role;
      state.error = null;
    },
    clearUser(state) {
      state.user = null;
      state.role = null;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(signIn.pending, state => { state.loading = true; state.error = null; })
      .addCase(signIn.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.role = action.payload.role;
      })
      .addCase(signIn.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(signOutUser.fulfilled, state => {
        state.user = null;
        state.role = null;
      });
  },
});

export const { setUser, clearUser } = authSlice.actions;
export default authSlice.reducer;
