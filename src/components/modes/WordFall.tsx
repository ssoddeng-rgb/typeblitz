import { useState, useEffect, useCallback, useRef } from 'react';
import { useGameStore } from '../../store/gameStore';
import { useGameTimer } from '../../hooks/useGameTimer';
import { useKeyboardExit } from '../../hooks/useKeyboardExit';
import { WordInput } from '../ui/WordInput';
import { StatsDisplay } from '../ui/StatsDisplay';
import { ResultScreen } from '../ui/ResultScreen';
import { calculateWPM } from '../../utils/wpmCalculator';
import { wordsKo } from '../../data/words-ko';
import { wordsEn } from '../../data/words-en';
import type { Word, GameResult } from '../../types';
import styles from './WordFall.module.css';

const BASE_SPEED = 0.03;
const SPEED_INCREASE = 0.004;
const SPAWN_INTERVAL_BASE = 2500;
const POINTS_PER_WORD = 100;

// 레벨업 누적 점수 임계값 (지수적 증가 — 레벨이 높을수록 더 오래 머뭄)
const LEVEL_THRESHOLDS = [0, 1500, 3500, 6500, 11000, 17000, 25000, 35000, 48000, 64000];

export function WordFall() {
  const setMode = useGameStore((s) => s.setMode);
  const saveRecord = useGameStore((s) => s.saveGameRecord);
  const language = useGameStore((s) => s.language);
  const setLanguage = useGameStore((s) => s.setLanguage);
  const { elapsed, running, start, stop, getElapsed } = useGameTimer();

  // 진입 즉시 시작
  useEffect(() => { start(); }, [start]);

  const wordIdRef = useRef(0);
  const [words, setWords] = useState<Word[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [hasError, setHasError] = useState(false);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(5);
  const [level, setLevel] = useState(1);
  const [finished, setFinished] = useState(false);
  const [result, setResult] = useState<GameResult | null>(null);
  const correctCharsRef = useRef(0);
  const totalWordsRef = useRef(0);
  const missedWordsRef = useRef(0);
  const animFrameRef = useRef<number>(0);
  const lastFrameRef = useRef<number>(0);
  const livesRef = useRef(5);
  const scoreRef = useRef(0);
  const levelRef = useRef(1);
  const finishedRef = useRef(false);

  const endGame = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    cancelAnimationFrame(animFrameRef.current);
    stop();
    setFinished(true);
    const duration = getElapsed();
    const wpm = calculateWPM(correctCharsRef.current, Math.max(duration, 1));
    const accuracy =
      totalWordsRef.current > 0
        ? Math.round(((totalWordsRef.current - missedWordsRef.current) / totalWordsRef.current) * 100)
        : 100;
    const s = scoreRef.current;
    const res: GameResult = { score: s, wpm, accuracy, duration: Math.round(duration) };
    setResult(res);
    saveRecord({ mode: 'wordFall', score: s, wpm, accuracy });
  }, [stop, getElapsed, saveRecord]);

  // Animation loop
  useEffect(() => {
    if (!running || finished) return;

    const tick = (timestamp: number) => {
      if (finishedRef.current) return;

      const delta = lastFrameRef.current ? (timestamp - lastFrameRef.current) / 16.67 : 1;
      lastFrameRef.current = timestamp;
      const speed = BASE_SPEED + (levelRef.current - 1) * SPEED_INCREASE;

      setWords((prev) => {
        const next: Word[] = [];
        for (const w of prev) {
          const newY = (w.y ?? 0) + speed * delta;
          if (newY >= 100) {
            missedWordsRef.current += 1;
            livesRef.current -= 1;
            setLives(livesRef.current);
          } else {
            next.push({ ...w, y: newY });
          }
        }
        return next;
      });

      animFrameRef.current = requestAnimationFrame(tick);
    };

    animFrameRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [running, finished]);

  // lives 상태가 0 이하로 떨어지면 게임오버
  useEffect(() => {
    if (lives <= 0 && running && !finished) {
      endGame();
    }
  }, [lives, running, finished, endGame]);

  // Spawn words
  useEffect(() => {
    if (!running || finished) return;
    const interval = Math.max(800, SPAWN_INTERVAL_BASE - (level - 1) * 200);
    const spawnWord = () => {
      if (finishedRef.current) return;
      const pool = language === 'ko' ? wordsKo : wordsEn;
      const text = pool[Math.floor(Math.random() * pool.length)] ?? pool[0]!;
      const word: Word = {
        id: String(++wordIdRef.current),
        text,
        x: Math.random() * 80 + 5,
        y: 0,
        speed: 0,
      };
      totalWordsRef.current += 1;
      setWords((prev) => [...prev, word]);
    };
    spawnWord(); // 즉시 첫 단어 생성
    const id = setInterval(spawnWord, interval);
    return () => clearInterval(id);
  }, [running, finished, level, language]);

  // 레벨업: 지수적 임계값 기준
  useEffect(() => {
    const newLevel = LEVEL_THRESHOLDS.filter((t) => score >= t).length;
    levelRef.current = newLevel;
    setLevel(newLevel);
  }, [score]);

  const handleChange = useCallback(
    (value: string) => {
      setInputValue(value);
      setHasError(false);

      const matched = words.find((w) => w.text === value);
      if (matched) {
        correctCharsRef.current += matched.text.length;
        scoreRef.current += POINTS_PER_WORD * levelRef.current;
        setScore(scoreRef.current);
        setWords((prev) => prev.filter((w) => w.id !== matched.id));
        setInputValue('');
      }
    },
    [words],
  );

  const restart = useCallback(() => {
    cancelAnimationFrame(animFrameRef.current);
    setWords([]);
    setInputValue('');
    setHasError(false);
    setScore(0);
    setLives(5);
    setLevel(1);
    setFinished(false);
    setResult(null);
    correctCharsRef.current = 0;
    totalWordsRef.current = 0;
    missedWordsRef.current = 0;
    livesRef.current = 5;
    scoreRef.current = 0;
    levelRef.current = 1;
    finishedRef.current = false;
    lastFrameRef.current = 0;
    wordIdRef.current = 0;
    start();
  }, [start]);

  useKeyboardExit(() => setMode('menu'), !finished);

  const wpm = running ? calculateWPM(correctCharsRef.current, Math.max(elapsed, 1)) : 0;
  const hearts = Array.from({ length: 5 }, (_, i) => (i < lives ? '❤️' : '🖤'));

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <button className={styles.backBtn} onClick={() => setMode('menu')}>
          ← 메뉴
        </button>
        <h2 className={styles.title}>🌧️ 단어 낙하</h2>
        <button className={styles.langBtn} onClick={() => setLanguage(language === 'ko' ? 'en' : 'ko')}>
          {language === 'ko' ? '🇰🇷 한국어' : '🇺🇸 English'}
        </button>
        <div className={styles.headerRight}>
          <span className={styles.level}>Lv.{level}</span>
          <span className={styles.hearts}>{hearts.join('')}</span>
        </div>
      </div>

      <StatsDisplay wpm={wpm} accuracy={100} score={score} elapsed={elapsed} />

      <div className={styles.arena}>
        {words.map((w) => (
          <div key={w.id} className={styles.word} style={{ left: `${w.x}%`, top: `${w.y}%` }}>
            {w.text}
          </div>
        ))}
      </div>

      <WordInput
        value={inputValue}
        onChange={handleChange}
        hasError={hasError}
        disabled={finished}
        placeholder="단어를 입력하세요..."
      />

      <p className={styles.hint}>ESC: 메뉴</p>

      {result && <ResultScreen result={result} onRestart={restart} onMenu={() => setMode('menu')} />}
    </div>
  );
}
