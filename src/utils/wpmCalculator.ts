/**
 * WPM = (정확히 타이핑한 글자 수 / 5) / 경과 시간(분)
 * 표준 단어 길이 5글자 기준
 */
export function calculateWPM(correctChars: number, elapsedSeconds: number): number {
  if (elapsedSeconds <= 0) return 0;
  const minutes = elapsedSeconds / 60;
  return Math.round(correctChars / 5 / minutes);
}
