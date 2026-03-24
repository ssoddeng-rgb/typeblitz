import { useEffect, useRef } from 'react';
import styles from './WordInput.module.css';

interface WordInputProps {
  value: string;
  onChange: (value: string) => void;
  hasError: boolean;
  disabled?: boolean;
  placeholder?: string;
}

export function WordInput({ value, onChange, hasError, disabled, placeholder = '여기에 입력...' }: WordInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!disabled) {
      inputRef.current?.focus();
    }
  }, [disabled]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      onChange('');
    } else if (e.key === 'Escape' && value.length > 0) {
      e.stopPropagation();
      onChange('');
    }
  };

  return (
    <input
      ref={inputRef}
      className={`${styles.input} ${hasError ? styles.error : ''}`}
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={handleKeyDown}
      disabled={disabled}
      placeholder={placeholder}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
    />
  );
}
