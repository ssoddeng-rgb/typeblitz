import { useState, useCallback, useRef } from 'react';
import { useGameStore } from '../../store/gameStore';
import { useGameTimer } from '../../hooks/useGameTimer';
import { useKeyboardExit } from '../../hooks/useKeyboardExit';
import { StatsDisplay } from '../ui/StatsDisplay';
import { ResultScreen } from '../ui/ResultScreen';
import { calculateWPM } from '../../utils/wpmCalculator';
import { calculateAccuracy } from '../../utils/accuracy';
import { sentencesKo, sentencesEn } from '../../data/sentences';
import type { GameResult } from '../../types';
import styles from './TypingRace.module.css';

function getRandomSentence(language: 'ko' | 'en'): string {
  const pool = language === 'ko' ? sentencesKo : sentencesEn;
  return pool[Math.floor(Math.random() * pool.length)] ?? pool[0]!;
}

export function TypingRace() {
  const setMode = useGameStore((s) => s.setMode);
  const saveRecord = useGameStore((s) => s.saveGameRecord);
  const language = useGameStore((s) => s.language);
  const setLanguage = useGameStore((s) => s.setLanguage);

  const [sentence, setSentence] = useState(() => getRandomSentence(language));
  const [typed, setTyped] = useState('');
  const [finished, setFinished] = useState(false);
  const [result, setResult] = useState<GameResult | null>(null);
  const totalKeyPressRef = useRef(0);
  const correctKeyPressRef = useRef(0);
  const { elapsed, running, start, stop, getElapsed } = useGameTimer();

  const handleInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      if (finished) return;

      if (!running && value.length === 1) start();

      totalKeyPressRef.current += 1;
      const expected = sentence[value.length - 1];
      if (expected && value[value.length - 1] === expected) {
        correctKeyPressRef.current += 1;
      }

      setTyped(value);

      if (value === sentence) {
        stop();
        setFinished(true);
        const duration = getElapsed();
        const wpm = calculateWPM(sentence.length, Math.max(duration, 1));
        const accuracy = calculateAccuracy(correctKeyPressRef.current, totalKeyPressRef.current);
        const score = Math.round(wpm * accuracy);
        const res: GameResult = { score, wpm, accuracy, duration: Math.round(duration) };
        setResult(res);
        saveRecord({ mode: 'typingRace', score, wpm, accuracy });
      }
    },
    [finished, running, start, stop, sentence, getElapsed, saveRecord],
  );

  const restart = useCallback((lang?: 'ko' | 'en') => {
    setSentence(getRandomSentence(lang ?? language));
    setTyped('');
    setFinished(false);
    setResult(null);
    totalKeyPressRef.current = 0;
    correctKeyPressRef.current = 0;
  }, [language]);

  const handleLanguageToggle = useCallback(() => {
    const next = language === 'ko' ? 'en' : 'ko';
    setLanguage(next);
    restart(next);
  }, [language, setLanguage, restart]);

  useKeyboardExit(() => setMode('menu'), !finished);

  const wpm = running ? calculateWPM(typed.length, Math.max(elapsed, 1)) : 0;
  const accuracy = calculateAccuracy(correctKeyPressRef.current, totalKeyPressRef.current);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <button className={styles.backBtn} onClick={() => setMode('menu')}>← 메뉴</button>
        <h2 className={styles.title}>🏁 타이핑 레이스</h2>
        <button className={styles.langBtn} onClick={handleLanguageToggle}>
          {language === 'ko' ? '🇰🇷 한국어' : '🇺🇸 English'}
        </button>
      </div>

      <StatsDisplay wpm={wpm} accuracy={accuracy} elapsed={elapsed} />

      <div className={styles.textDisplay}>
        {sentence.split('').map((char, i) => {
          let cls = styles.charPending;
          if (i < typed.length) {
            cls = typed[i] === char ? styles.charCorrect : styles.charError;
          } else if (i === typed.length) {
            cls = styles.charCurrent;
          }
          return (
            <span key={i} className={cls}>
              {char}
            </span>
          );
        })}
      </div>

      <input
        className={styles.hiddenInput}
        value={typed}
        onChange={handleInput}
        disabled={finished}
        autoFocus
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
      />

      <p className={styles.hint}>위의 문장을 그대로 입력하세요</p>
      <p className={styles.hint}>ESC: 메뉴</p>

      {result && (
        <ResultScreen result={result} onRestart={restart} onMenu={() => setMode('menu')} />
      )}
    </div>
  );
}
