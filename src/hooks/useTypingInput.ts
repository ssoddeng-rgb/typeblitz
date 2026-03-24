import { useState, useCallback, useRef } from 'react';
import { calculateAccuracy } from '../utils/accuracy';

interface UseTypingInputOptions {
  onCorrect?: (word: string) => void;
  onError?: () => void;
}

export function useTypingInput(targetWord: string, options: UseTypingInputOptions = {}) {
  const [inputValue, setInputValue] = useState('');
  const [hasError, setHasError] = useState(false);
  const totalCharsRef = useRef(0);
  const correctCharsRef = useRef(0);

  const handleChange = useCallback(
    (value: string) => {
      const char = value.slice(-1);
      totalCharsRef.current += 1;

      if (targetWord.startsWith(value)) {
        correctCharsRef.current += char.length;
        setHasError(false);
      } else {
        setHasError(true);
        options.onError?.();
      }

      if (value === targetWord) {
        correctCharsRef.current += 0;
        options.onCorrect?.(value);
        setInputValue('');
        setHasError(false);
        return;
      }

      setInputValue(value);
    },
    [targetWord, options],
  );

  const reset = useCallback(() => {
    setInputValue('');
    setHasError(false);
    totalCharsRef.current = 0;
    correctCharsRef.current = 0;
  }, []);

  const accuracy = calculateAccuracy(correctCharsRef.current, totalCharsRef.current);

  return { inputValue, hasError, accuracy, handleChange, reset, totalChars: totalCharsRef.current, correctChars: correctCharsRef.current };
}
