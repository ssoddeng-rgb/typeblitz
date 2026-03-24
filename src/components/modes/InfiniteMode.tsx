import { useState, useCallback, useRef } from 'react';
import { useGameStore } from '../../store/gameStore';
import { useGameTimer } from '../../hooks/useGameTimer';
import { useKeyboardExit } from '../../hooks/useKeyboardExit';
import { useWordQueue } from '../../hooks/useWordQueue';
import { WordInput } from '../ui/WordInput';
import { StatsDisplay } from '../ui/StatsDisplay';
import { ResultScreen } from '../ui/ResultScreen';
import { calculateWPM } from '../../utils/wpmCalculator';
import type { GameResult } from '../../types';
import styles from './InfiniteMode.module.css';

function getComboMultiplier(combo: number): number {
  if (combo >= 20) return 3;
  if (combo >= 10) return 2;
  if (combo >= 5) return 1.5;
  return 1;
}

export function InfiniteMode() {
  const setMode = useGameStore((s) => s.setMode);
  const saveRecord = useGameStore((s) => s.saveGameRecord);
  const language = useGameStore((s) => s.language);
  const setLanguage = useGameStore((s) => s.setLanguage);
  const { currentWord, next } = useWordQueue(language);
  const { elapsed, running, start, stop, getElapsed } = useGameTimer();

  const [inputValue, setInputValue] = useState('');
  const [hasError, setHasError] = useState(false);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [finished, setFinished] = useState(false);
  const [result, setResult] = useState<GameResult | null>(null);
  const correctCharsRef = useRef(0);
  const totalKeysRef = useRef(0);
  const correctKeysRef = useRef(0);

  const handleChange = useCallback(
    (value: string) => {
      if (!running) start();
      totalKeysRef.current += 1;

      if (currentWord.startsWith(value)) {
        correctKeysRef.current += 1;
        setHasError(false);
      } else {
        setHasError(true);
        setCombo(0);
      }

      if (value === currentWord) {
        const newCombo = combo + 1;
        const multiplier = getComboMultiplier(newCombo);
        const points = Math.round(currentWord.length * 10 * multiplier);
        correctCharsRef.current += currentWord.length;
        setScore((s) => s + points);
        setCombo(newCombo);
        setMaxCombo((m) => Math.max(m, newCombo));
        setInputValue('');
        setHasError(false);
        next();
        return;
      }

      setInputValue(value);
    },
    [running, start, currentWord, combo, next],
  );

  const endGame = useCallback(() => {
    stop();
    setFinished(true);
    const duration = getElapsed();
    const wpm = calculateWPM(correctCharsRef.current, Math.max(duration, 1));
    const accuracy = totalKeysRef.current > 0
      ? Math.round((correctKeysRef.current / totalKeysRef.current) * 100)
      : 100;
    const res: GameResult = { score, wpm, accuracy, duration: Math.round(duration), combo: maxCombo };
    setResult(res);
    saveRecord({ mode: 'infinite', score, wpm, accuracy });
  }, [stop, getElapsed, score, maxCombo, saveRecord]);

  const restart = useCallback(() => {
    setInputValue('');
    setHasError(false);
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setFinished(false);
    setResult(null);
    correctCharsRef.current = 0;
    totalKeysRef.current = 0;
    correctKeysRef.current = 0;
  }, []);

  useKeyboardExit(() => { if (running) endGame(); else setMode('menu'); });

  const wpm = running ? calculateWPM(correctCharsRef.current, Math.max(elapsed, 1)) : 0;
  const accuracy = totalKeysRef.current > 0
    ? Math.round((correctKeysRef.current / totalKeysRef.current) * 100)
    : 100;
  const multiplier = getComboMultiplier(combo);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <button className={styles.backBtn} onClick={() => setMode('menu')}>← 메뉴</button>
        <h2 className={styles.title}>♾️ 무한 모드</h2>
        <button className={styles.langBtn} onClick={() => setLanguage(language === 'ko' ? 'en' : 'ko')}>
          {language === 'ko' ? '🇰🇷 한국어' : '🇺🇸 English'}
        </button>
        <button className={styles.endBtn} onClick={endGame} disabled={!running}>종료</button>
      </div>

      <StatsDisplay wpm={wpm} accuracy={accuracy} combo={combo} score={score} elapsed={elapsed} />

      {combo >= 5 && (
        <div className={styles.multiplier}>
          🔥 x{multiplier} 콤보 보너스!
        </div>
      )}

      <div className={styles.wordDisplay}>
        <span className={styles.currentWord}>{currentWord}</span>
      </div>

      <WordInput
        value={inputValue}
        onChange={handleChange}
        hasError={hasError}
        disabled={finished}
        placeholder="단어를 입력하세요..."
      />

      <p className={styles.hint}>ESC: 메뉴</p>

      {result && (
        <ResultScreen result={result} onRestart={restart} onMenu={() => setMode('menu')} />
      )}
    </div>
  );
}
