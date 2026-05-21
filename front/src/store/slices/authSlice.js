import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { login as loginApi, forgotPassword as forgotPasswordApi } from '../../api/services/authService';

// Decode JWT payload to extract role and sub
const decodeToken = (token) => {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return {
      email:    payload.sub  || '',
      role: (payload.role || 'GESTIONNAIRE')
        .replace('ROLE_', ''),    };
    } 
  catch {
    return { email: '', role: 'GESTIONNAIRE' };
  }
};

// Vérifie que le token JWT n'est pas expiré
const isTokenValid = (token) => {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.exp && payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
};

// Rehydrate from localStorage on startup — uniquement si le token est valide
const token = localStorage.getItem('token');
const tokenValid = token ? isTokenValid(token) : false;

if (token && !tokenValid) {
  localStorage.removeItem('token');
  localStorage.removeItem('role');
  localStorage.removeItem('email');
}

const decoded = tokenValid ? decodeToken(token) : null;

const initialState = {
  user:            tokenValid ? { token, ...decoded } : null,
  isAuthenticated: tokenValid,
  loading:         false,
  error:           null,
  forgotPassword: {
    loading: false,
    error:   null,
    success: false,
  },
};

// Login thunk — backend accepts { email, password, role }
export const loginThunk = createAsyncThunk(
  'auth/login',
  async ({ email, password, role }, { rejectWithValue }) => {
    try {
      const response = await loginApi({
        email,
        password,
        role: role.toUpperCase(),
      });
      const token   = response.data.token;
      const decoded = decodeToken(token);

      localStorage.setItem('token', token);
      localStorage.setItem('role',  decoded.role);
      localStorage.setItem('email', decoded.email);

      return { token, ...decoded };
    } catch (error) {
      return rejectWithValue(
        error.response?.data || 'Email ou mot de passe incorrect'
      );
    }
  }
);

// Forgot password thunk
export const forgotPasswordThunk = createAsyncThunk(
  'auth/forgotPassword',
  async ({ email }, { rejectWithValue }) => {
    try {
      const response = await forgotPasswordApi({ email });
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data || 'Erreur lors de l\'envoi'
      );
    }
  }
);

// Logout thunk
export const logoutThunk = createAsyncThunk('auth/logout', async () => {
  localStorage.removeItem('token');
  localStorage.removeItem('role');
  localStorage.removeItem('email');
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => { state.error = null; },
    clearForgotPassword: (state) => {
      state.forgotPassword = { loading: false, error: null, success: false };
    },
  },
  extraReducers: (builder) => {
    builder
      // login
      .addCase(loginThunk.pending,   (state) => { state.loading = true; state.error = null; })
      .addCase(loginThunk.fulfilled, (state, action) => {
        state.loading         = false;
        state.user            = action.payload;
        state.isAuthenticated = true;
      })
      .addCase(loginThunk.rejected,  (state, action) => {
        state.loading = false;
        state.error   = action.payload;
      })
      // logout
      .addCase(logoutThunk.fulfilled, (state) => {
        state.user            = null;
        state.isAuthenticated = false;
      })
      // forgot password
      .addCase(forgotPasswordThunk.pending, (state) => {
        state.forgotPassword.loading = true;
        state.forgotPassword.error   = null;
        state.forgotPassword.success = false;
      })
      .addCase(forgotPasswordThunk.fulfilled, (state) => {
        state.forgotPassword.loading = false;
        state.forgotPassword.success = true;
      })
      .addCase(forgotPasswordThunk.rejected, (state, action) => {
        state.forgotPassword.loading = false;
        state.forgotPassword.error   = action.payload;
      });
  },
});

export const { clearError, clearForgotPassword } = authSlice.actions;

export const selectUser            = (state) => state.auth.user;
export const selectIsAuthenticated = (state) => state.auth.isAuthenticated;
export const selectAuth            = (state) => state.auth;
export const selectForgotPassword  = (state) => state.auth.forgotPassword;

export default authSlice.reducer;