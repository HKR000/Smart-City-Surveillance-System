import { create } from 'zustand';

interface UIState {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  role: string;
  setRole: (role: string) => void;
  token: string | null;
  setToken: (token: string | null) => void;
  username: string | null;
  setUsername: (username: string | null) => void;
  clearAuth: () => void;
}

const STORAGE_KEY_TOKEN = "metropolis_auth_token";
const STORAGE_KEY_ROLE = "metropolis_auth_role";
const STORAGE_KEY_USER = "metropolis_auth_user";

const getInitialToken = (): string | null => {
  return localStorage.getItem(STORAGE_KEY_TOKEN);
};

const getInitialRole = (): string => {
  return localStorage.getItem(STORAGE_KEY_ROLE) || "";
};

const getInitialUser = (): string | null => {
  return localStorage.getItem(STORAGE_KEY_USER);
};

export const useUIStore = create<UIState>((set) => ({
  activeTab: 'map',
  setActiveTab: (tab) => set({ activeTab: tab }),

  role: getInitialRole(),
  setRole: (role) => {
    localStorage.setItem(STORAGE_KEY_ROLE, role);
    set({ role });
  },

  token: getInitialToken(),
  setToken: (token) => {
    if (token) {
      localStorage.setItem(STORAGE_KEY_TOKEN, token);
    } else {
      localStorage.removeItem(STORAGE_KEY_TOKEN);
    }
    set({ token });
  },

  username: getInitialUser(),
  setUsername: (username) => {
    if (username) {
      localStorage.setItem(STORAGE_KEY_USER, username);
    } else {
      localStorage.removeItem(STORAGE_KEY_USER);
    }
    set({ username });
  },

  clearAuth: () => {
    localStorage.removeItem(STORAGE_KEY_TOKEN);
    localStorage.removeItem(STORAGE_KEY_ROLE);
    localStorage.removeItem(STORAGE_KEY_USER);
    set({ token: null, username: null, role: 'citizen' });
  },
}));
