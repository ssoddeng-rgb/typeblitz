/**
 * 정확도 = (맞은 키 입력 수 / 전체 키 입력 수) * 100
 */
export function calculateAccuracy(correctChars: number, totalChars: number): number {
  if (totalChars <= 0) return 100;
  return Math.round((correctChars / totalChars) * 100);
}
