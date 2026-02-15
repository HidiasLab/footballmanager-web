import { create } from 'zustand';
import { api } from '../api/client';

interface User {
  id: string;
  username: string;
  email: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  
  // Actions
  login: (username: string, password: string) => Promise<boolean>;
  register: (username: string, email: string, password: string) => Promise<boolean>;
  logout: () => void;
  checkAuth: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: localStorage.getItem('fm_token'),
  isAuthenticated: false,
  isLoading: false,
  error: null,
  
  login: async (username, password) => {
    set({ isLoading: true, error: null });
    
    const response = await api.login(username, password);
    
    if (response.error) {
      set({ isLoading: false, error: response.error });
      return false;
    }
    
    if (response.data) {
      const { token, user } = response.data;
      localStorage.setItem('fm_token', token);
      api.setToken(token);
      set({ user, token, isAuthenticated: true, isLoading: false });
      return true;
    }
    
    return false;
  },
  
  register: async (username, email, password) => {
    set({ isLoading: true, error: null });
    
    const response = await api.register(username, email, password);
    
    if (response.error) {
      set({ isLoading: false, error: response.error });
      return false;
    }
    
    if (response.data) {
      const { token, user } = response.data;
      localStorage.setItem('fm_token', token);
      api.setToken(token);
      set({ user, token, isAuthenticated: true, isLoading: false });
      return true;
    }
    
    return false;
  },
  
  logout: () => {
    localStorage.removeItem('fm_token');
    api.setToken(null);
    set({ user: null, token: null, isAuthenticated: false });
  },
  
  checkAuth: async () => {
    const token = localStorage.getItem('fm_token');
    
    if (!token) {
      set({ isAuthenticated: false });
      return;
    }
    
    api.setToken(token);
    
    const response = await api.getCurrentUser();
    
    if (response.error) {
      localStorage.removeItem('fm_token');
      api.setToken(null);
      set({ user: null, token: null, isAuthenticated: false });
    } else if (response.data) {
      set({ user: response.data.user, token, isAuthenticated: true });
    }
  },
  
  clearError: () => set({ error: null }),
}));

// Initialize auth state
const token = localStorage.getItem('fm_token');
if (token) {
  api.setToken(token);
  useAuthStore.getState().checkAuth();
}
