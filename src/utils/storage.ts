import type { GameRecord, UserSettings } from '../types';

const RECORDS_KEY = 'typing_game_records';
const SETTINGS_KEY = 'typing_game_settings';

export function saveRecord(record: GameRecord): void {
  const records = loadRecords();
  records.push(record);
  // 모드별 최대 10개만 보관
  const filtered = records.slice(-50);
  localStorage.setItem(RECORDS_KEY, JSON.stringify(filtered));
}

export function loadRecords(): GameRecord[] {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    return raw ? (JSON.parse(raw) as GameRecord[]) : [];
  } catch {
    return [];
  }
}

export function getBestRecord(mode: GameRecord['mode']): GameRecord | null {
  const records = loadRecords().filter((r) => r.mode === mode);
  if (records.length === 0) return null;
  return records.reduce((best, r) => (r.score > best.score ? r : best));
}

const defaultSettings: UserSettings = {
  language: 'ko',
  theme: 'dark',
  soundEnabled: false,
};

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...defaultSettings, ...(JSON.parse(raw) as Partial<UserSettings>) } : defaultSettings;
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(settings: Partial<UserSettings>): void {
  const current = loadSettings();
  localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...current, ...settings }));
}
