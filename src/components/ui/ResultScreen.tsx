import { useEffect, useRef } from 'react';
import type { GameResult } from '../../types';
import styles from './ResultScreen.module.css';

interface ResultScreenProps {
  result: GameResult;
  onRestart: () => void;
  onMenu: () => void;
}

export function ResultScreen({ result, onRestart, onMenu }: ResultScreenProps) {
  const restartBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    restartBtnRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'r' || e.key === '1') {
        onRestart();
      } else if (e.key === 'ArrowRight' || e.key === 'm' || e.key === '2') {
        onMenu();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onRestart, onMenu]);

  return (
    <div className={styles.overlay}>
      <div className={styles.card}>
        <h2 className={styles.title}>게임 종료</h2>
        <div className={styles.stats}>
          <div className={styles.statItem}>
            <span className={styles.statValue}>{result.score.toLocaleString()}</span>
            <span className={styles.statLabel}>점수</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statValue}>{result.wpm}</span>
            <span className={styles.statLabel}>WPM</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statValue}>{result.accuracy}%</span>
            <span className={styles.statLabel}>정확도</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statValue}>{result.duration}s</span>
            <span className={styles.statLabel}>시간</span>
          </div>
          {result.combo !== undefined && (
            <div className={styles.statItem}>
              <span className={styles.statValue}>{result.combo}x</span>
              <span className={styles.statLabel}>최고 콤보</span>
            </div>
          )}
        </div>
        <div className={styles.buttons}>
          <button ref={restartBtnRef} className={styles.btnPrimary} onClick={onRestart}>
            다시 하기
          </button>
          <button className={styles.btnSecondary} onClick={onMenu}>
            메인 메뉴
          </button>
        </div>
        <p className={styles.keyHint}>← 다시하기 | 메뉴 →</p>
      </div>
    </div>
  );
}
