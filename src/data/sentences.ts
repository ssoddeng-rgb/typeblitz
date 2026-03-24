export const sentencesKo: string[] = [
  '빠른 갈색 여우가 게으른 개를 뛰어넘었다',
  '타자 연습을 꾸준히 하면 실력이 늘어납니다',
  '오늘도 즐거운 하루 보내세요',
  '컴퓨터는 현대 생활에 없어서는 안 될 도구입니다',
  '독서는 마음의 양식이라고 할 수 있습니다',
  '작은 노력이 모여 큰 성과를 이룹니다',
  '하늘은 스스로 돕는 자를 돕는다는 말이 있습니다',
  '세상에서 가장 중요한 것은 사람과 사람 사이의 신뢰입니다',
  '매일 조금씩 발전하는 것이 성공의 비결입니다',
  '가장 중요한 것은 포기하지 않는 마음입니다',
];

export const sentencesEn: string[] = [
  'The quick brown fox jumps over the lazy dog',
  'Practice makes perfect when you type every day',
  'A journey of a thousand miles begins with a single step',
  'To be or not to be that is the question',
  'All that glitters is not gold in this world',
  'Coding is not just about writing code but solving problems',
  'The best way to predict the future is to create it',
  'Success is not final failure is not fatal it is the courage to continue',
  'In the middle of every difficulty lies opportunity',
  'Believe you can and you are halfway there',
];

/** @deprecated use sentencesKo or sentencesEn */
export const sentences: string[] = [...sentencesKo, ...sentencesEn];
