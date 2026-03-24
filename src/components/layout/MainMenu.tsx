import { useMemo, useState, useEffect } from 'react';
import { useGameStore } from '../../store/gameStore';
import { getBestRecord } from '../../utils/storage';
import type { GameMode } from '../../types';
import styles from './MainMenu.module.css';

interface ModeCard {
  mode: Exclude<GameMode, 'menu'>;
  title: string;
  description: string;
  emoji: string;
  color: string;
}

const MODES: ModeCard[] = [
  {
    mode: 'typingRace',
    title: '타이핑 레이스',
    description: '문장을 빠르고 정확하게 완성하세요',
    emoji: '🏁',
    color: '#7c3aed',
  },
  {
    mode: 'infinite',
    title: '무한 모드',
    description: '콤보를 이어가며 점수를 올리세요',
    emoji: '♾️',
    color: '#06d6a0',
  },
  {
    mode: 'wordFall',
    title: '단어 낙하',
    description: '떨어지는 단어를 놓치지 마세요',
    emoji: '🌧️',
    color: '#3b82f6',
  },
  {
    mode: 'bossBattle',
    title: '보스 배틀',
    description: '강력한 보스에게 타자로 맞서세요',
    emoji: '⚔️',
    color: '#ef4444',
  },
];

export function MainMenu() {
  const setMode = useGameStore((s) => s.setMode);
  const language = useGameStore((s) => s.language);
  const setLanguage = useGameStore((s) => s.setLanguage);
  const [focusedIndex, setFocusedIndex] = useState<number>(0);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedIndex((prev) => (prev + 1) % MODES.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIndex((prev) => (prev + MODES.length - 1) % MODES.length);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setMode(MODES[focusedIndex].mode);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [focusedIndex, setMode]);

  const bestRecords = useMemo(() => {
    return MODES.reduce(
      (acc, m) => {
        acc[m.mode] = getBestRecord(m.mode);
        return acc;
      },
      {} as Record<string, ReturnType<typeof getBestRecord>>,
    );
  }, []);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>⌨️ TypeBlitz</h1>
        <p className={styles.subtitle}>모드를 선택하여 시작하세요</p>
        <button
          className={styles.langBtn}
          onClick={() => setLanguage(language === 'ko' ? 'en' : 'ko')}
        >
          {language === 'ko' ? '🇰🇷 한국어' : '🇺🇸 English'}
        </button>
      </div>
      <div className={styles.grid}>
        {MODES.map((m, i) => {
          const best = bestRecords[m.mode];
          const isFocused = focusedIndex === i;
          return (
            <button
              key={m.mode}
              className={`${styles.card}${isFocused ? ` ${styles.focused}` : ''}`}
              style={{ '--accent': m.color } as React.CSSProperties}
              aria-selected={isFocused}
              onClick={() => setMode(m.mode)}
              onMouseEnter={() => setFocusedIndex(i)}
            >
              <span className={styles.emoji}>{m.emoji}</span>
              <h2 className={styles.modeName}>{m.title}</h2>
              <p className={styles.modeDesc}>{m.description}</p>
              {best && (
                <div className={styles.bestRecord}>
                  <span>최고: {best.score.toLocaleString()}점 / {best.wpm} WPM</span>
                </div>
              )}
            </button>
          );
        })}
      </div>
      <p className={styles.hint}>↑↓←→ 이동&nbsp;&nbsp;|&nbsp;&nbsp;ENTER 선택</p>
    </div>
  );
}
