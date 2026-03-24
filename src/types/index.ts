export type GameMode = 'menu' | 'typingRace' | 'infinite' | 'wordFall' | 'bossBattle';

export interface Word {
  id: string;
  text: string;
  x?: number;
  y?: number;
  speed?: number;
}

export interface GameRecord {
  mode: Exclude<GameMode, 'menu'>;
  score: number;
  wpm: number;
  accuracy: number;
  date: string;
}

export interface UserSettings {
  language: 'ko' | 'en';
  theme: 'dark' | 'light';
  soundEnabled: boolean;
}

export interface GameResult {
  score: number;
  wpm: number;
  accuracy: number;
  duration: number;
  combo?: number;
}

export interface Boss {
  id: string;
  name: string;
  maxHp: number;
  attackInterval: number;
  rageThreshold: number;
  emoji: string;
  wordLifetime: number; // 단어가 화면에서 사라지기까지의 시간(ms)
}
