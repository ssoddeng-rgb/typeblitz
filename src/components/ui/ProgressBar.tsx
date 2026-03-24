import styles from './ProgressBar.module.css';

interface ProgressBarProps {
  value: number;
  max: number;
  label?: string;
  variant?: 'hp' | 'timer' | 'boss';
}

function getColor(ratio: number, variant: string): string {
  if (variant === 'boss') return 'var(--accent-danger)';
  if (variant === 'timer') return 'var(--accent-primary)';
  if (ratio > 0.6) return 'var(--accent-secondary)';
  if (ratio > 0.3) return 'var(--accent-warning)';
  return 'var(--accent-danger)';
}

export function ProgressBar({ value, max, label, variant = 'hp' }: ProgressBarProps) {
  const ratio = Math.max(0, Math.min(1, value / max));
  const color = getColor(ratio, variant);

  return (
    <div className={styles.container}>
      {label && <span className={styles.label}>{label}</span>}
      <div className={styles.track}>
        <div
          className={styles.fill}
          style={{ width: `${ratio * 100}%`, background: color }}
        />
      </div>
      <span className={styles.value}>{value} / {max}</span>
    </div>
  );
}
