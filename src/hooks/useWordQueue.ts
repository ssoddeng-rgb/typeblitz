import { useState, useCallback, useEffect } from 'react';
import { wordsKo } from '../data/words-ko';
import { wordsEn } from '../data/words-en';

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function useWordQueue(language: 'ko' | 'en' = 'ko') {
  const sourceWords = language === 'ko' ? wordsKo : wordsEn;

  const [queue, setQueue] = useState<string[]>(() => shuffle(sourceWords));
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setQueue(shuffle(sourceWords));
    setIndex(0);
  }, [language]); // eslint-disable-line react-hooks/exhaustive-deps

  const currentWord = queue[index % queue.length] ?? '';

  const next = useCallback(() => {
    setIndex((i) => {
      const next = i + 1;
      // 마지막 단어 근처에서 큐 리셔플
      if (next >= queue.length - 5) {
        setQueue(shuffle(sourceWords));
        return 0;
      }
      return next;
    });
  }, [queue.length, sourceWords]);

  const reset = useCallback(() => {
    setQueue(shuffle(sourceWords));
    setIndex(0);
  }, [sourceWords]);

  return { currentWord, next, reset };
}
