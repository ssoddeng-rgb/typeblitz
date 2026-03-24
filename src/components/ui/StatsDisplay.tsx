import styles from './StatsDisplay.module.css';

interface StatsDisplayProps {
  wpm: number;
  accuracy: number;
  combo?: number;
  score?: number;
  elapsed?: number;
}

export function StatsDisplay({ wpm, accuracy, combo, score, elapsed }: StatsDisplayProps) {
  return (
    <div className={styles.container}>
      <div className={styles.stat}>
        <span className={styles.value}>{wpm}</span>
        <span className={styles.label}>WPM</span>
      </div>
      <div className={styles.stat}>
        <span className={styles.value}>{accuracy}%</span>
        <span className={styles.label}>정확도</span>
      </div>
      {combo !== undefined && (
        <div className={`${styles.stat} ${combo >= 10 ? styles.hot : ''}`}>
          <span className={styles.value}>{combo}x</span>
          <span className={styles.label}>콤보</span>
        </div>
      )}
      {score !== undefined && (
        <div className={styles.stat}>
          <span className={styles.value}>{score.toLocaleString()}</span>
          <span className={styles.label}>점수</span>
        </div>
      )}
      {elapsed !== undefined && (
        <div className={styles.stat}>
          <span className={styles.value}>{elapsed}s</span>
          <span className={styles.label}>시간</span>
        </div>
      )}
    </div>
  );
}
