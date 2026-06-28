import { create } from "zustand";
import { api } from "@/lib/api";

interface User {
  id: number;
  email: string;
  full_name: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
  setToken: (token: string) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName: string) => Promise<void>;
  logout: () => void;
  loadUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: localStorage.getItem("mughi_token"),
  loading: true,

  setToken: (token) => {
    localStorage.setItem("mughi_token", token);
    set({ token });
  },

  login: async (email, password) => {
    const { access_token } = await api.login(email, password);
    localStorage.setItem("mughi_token", access_token);
    set({ token: access_token });
    const user = await api.me();
    set({ user });
  },

  register: async (email, password, fullName) => {
    const { access_token } = await api.register(email, password, fullName);
    localStorage.setItem("mughi_token", access_token);
    set({ token: access_token });
    const user = await api.me();
    set({ user });
  },

  logout: () => {
    localStorage.removeItem("mughi_token");
    set({ user: null, token: null });
  },

  loadUser: async () => {
    const token = localStorage.getItem("mughi_token");
    if (!token) {
      set({ loading: false, user: null, token: null });
      return;
    }
    try {
      const user = await api.me();
      set({ user, token, loading: false });
    } catch {
      localStorage.removeItem("mughi_token");
      set({ user: null, token: null, loading: false });
    }
  },
}));
