import { create } from 'zustand';
import { CityState } from '../types';

interface CityStore {
  cityState: CityState | null;
  setCityState: (state: CityState) => void;
  fetchCityState: () => Promise<void>;
}

export const useCityStore = create<CityStore>((set) => ({
  cityState: null,
  setCityState: (state) => set({ cityState: state }),
  fetchCityState: async () => {
    try {
      const response = await fetch('/api/city/state');
      if (response.ok) {
        const data = await response.json();
        set({ cityState: data });
      }
    } catch (err) {
      console.error('Failed to fetch city state', err);
    }
  },
}));
