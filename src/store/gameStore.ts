import { create } from 'zustand';
import type { GameMode, GameRecord } from '../types';
import { saveRecord, getBestRecord } from '../utils/storage';

interface GameStore {
  mode: GameMode;
  setMode: (mode: GameMode) => void;
  language: 'ko' | 'en';
  setLanguage: (language: 'ko' | 'en') => void;
  saveGameRecord: (record: Omit<GameRecord, 'date'>) => void;
  getBest: (mode: GameRecord['mode']) => GameRecord | null;
}

export const useGameStore = create<GameStore>()((set) => ({
  mode: 'menu',
  setMode: (mode) => set({ mode }),
  language: 'ko',
  setLanguage: (language) => set({ language }),
  saveGameRecord: (record) => {
    saveRecord({ ...record, date: new Date().toISOString() });
  },
  getBest: (mode) => getBestRecord(mode),
}));
