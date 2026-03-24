# 타자 게임 설계 계획

## 프로젝트 개요
**목표**: 타자 속도 연습 + 캐주얼 게임 재미를 결합한 웹 기반 타자 게임
**플랫폼**: 웹 브라우저
**기술 스택**: React + TypeScript, LocalStorage
**저장소**: `/Users/sso/VibeCoding/typing_game`

---

## 요구사항 요약

| 항목 | 내용 |
|------|------|
| 플랫폼 | 웹 (브라우저) |
| 스택 | React + TypeScript + CSS Modules (or Tailwind) |
| 게임 모드 | 단어 낙하, 타이핑 레이스, 무한 모드, 보스 배틀 |
| 데이터 | LocalStorage (점수, 설정, 최고기록) |
| 백엔드 | 없음 (완전 클라이언트 사이드) |

---

## 수용 기준 (Acceptance Criteria)

- [ ] 4가지 게임 모드 모두 독립적으로 플레이 가능
- [ ] WPM(Words Per Minute) 및 정확도(%) 실시간 표시
- [ ] LocalStorage에 최고 점수 및 통계 저장/불러오기
- [ ] 모바일/데스크탑 반응형 레이아웃
- [ ] 키보드 입력 지연 < 16ms (1 프레임 이내)
- [ ] 단어 낙하 모드: 생명 시스템(3~5 하트), 레벨 증가에 따라 낙하 속도 상승
- [ ] 타이핑 레이스: 정해진 텍스트 완성 후 WPM/정확도 결과 화면 표시
- [ ] 무한 모드: 점수 연속 콤보 시스템, 오타 시 콤보 초기화
- [ ] 보스 배틀: 보스 HP바 표시, 단어 맞출 때마다 데미지, 보스의 공격 패턴 최소 2가지

---

## 아키텍처 설계

### 디렉토리 구조
```
typing_game/
├── public/
│   └── index.html
├── src/
│   ├── main.tsx                 # 진입점
│   ├── App.tsx                  # 라우팅 / 모드 선택
│   ├── components/
│   │   ├── ui/
│   │   │   ├── WordInput.tsx    # 공통 입력 컴포넌트
│   │   │   ├── ProgressBar.tsx  # HP/타이머 바
│   │   │   ├── StatsDisplay.tsx # WPM, 정확도 표시
│   │   │   └── ResultScreen.tsx # 게임 종료 결과
│   │   ├── modes/
│   │   │   ├── WordFall.tsx     # 단어 낙하 모드
│   │   │   ├── TypingRace.tsx   # 타이핑 레이스
│   │   │   ├── InfiniteMode.tsx # 무한 모드
│   │   │   └── BossBattle.tsx   # 보스 배틀
│   │   └── layout/
│   │       ├── MainMenu.tsx     # 메인 메뉴
│   │       └── Header.tsx
│   ├── hooks/
│   │   ├── useTypingInput.ts    # 입력 처리 공통 훅
│   │   ├── useGameTimer.ts      # 타이머 훅
│   │   ├── useWordQueue.ts      # 단어 큐 관리
│   │   └── useLocalStorage.ts   # LocalStorage 훅
│   ├── store/
│   │   └── gameStore.ts         # Zustand 또는 Context 전역 상태
│   ├── data/
│   │   ├── words-ko.ts          # 한국어 단어 목록
│   │   ├── words-en.ts          # 영어 단어 목록
│   │   └── sentences.ts         # 타이핑 레이스용 문장
│   ├── utils/
│   │   ├── wpmCalculator.ts     # WPM 계산 로직
│   │   ├── accuracy.ts          # 정확도 계산
│   │   └── storage.ts           # LocalStorage 헬퍼
│   └── types/
│       └── index.ts             # 공통 타입 정의
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 게임 모드 상세 설계

### 1. 단어 낙하 (Word Fall)
- 단어가 화면 상단에서 무작위로 생성되어 하단으로 낙하
- 정확히 타이핑 → 단어 소멸 + 점수
- 단어가 바닥에 닿으면 생명(하트) -1
- 레벨이 오를수록 낙하 속도 증가 + 동시 단어 수 증가
- 생명 소진 시 게임 종료
- **상태**: `words: Word[]`, `lives: number`, `level: number`, `score: number`

### 2. 타이핑 레이스 (Typing Race)
- 화면에 문장 또는 짧은 텍스트 표시
- 처음부터 끝까지 타이핑, 완료 시 결과 출력
- 오타 시 빨간 하이라이트, 백스페이스로 수정
- WPM, 정확도, 소요 시간 결과 화면
- **상태**: `text: string`, `typed: string`, `startTime: number | null`, `errors: number`

### 3. 무한 모드 (Infinite Mode)
- 단어가 계속 출제되며, 맞출수록 점수 + 콤보 증가
- 콤보 보너스 배율: 콤보 5→ x1.5, 10→ x2, 20→ x3
- 오타 또는 잘못된 단어 입력 시 콤보 초기화
- 종료 조건 없음 (수동 종료 또는 시간 설정 가능)
- **상태**: `score: number`, `combo: number`, `currentWord: string`

### 4. 보스 배틀 (Boss Battle)
- 보스 HP 바 표시, 단어 맞출 때마다 데미지
- 보스 공격 패턴 2가지:
  - **연사 공격**: 빠른 단어 여러 개 동시 출제
  - **긴 단어 공격**: 긴 단어 또는 문장으로 집중력 요구
- 보스 HP 0 → 클리어, 플레이어 HP 0 → 게임 오버
- 보스마다 테마/이름 다름 (최소 3 보스)
- **상태**: `bossHp: number`, `playerHp: number`, `phase: 'normal' | 'rage'`

---

## 공통 시스템

### WPM 계산
```
WPM = (정확히 타이핑한 글자 수 / 5) / (경과 시간(분))
```

### 정확도
```
정확도 = (맞은 키 입력 수 / 전체 키 입력 수) * 100
```

### LocalStorage 스키마
```ts
interface GameRecord {
  mode: 'wordFall' | 'typingRace' | 'infinite' | 'bossBattle';
  score: number;
  wpm: number;
  accuracy: number;
  date: string;
}

interface UserSettings {
  language: 'ko' | 'en';
  theme: 'dark' | 'light';
  soundEnabled: boolean;
}
```

---

## 구현 단계

### Phase 1: 프로젝트 셋업 (1~2시간)
1. `npm create vite@latest typing_game -- --template react-ts`
2. 의존성 설치: `zustand` (상태관리), `framer-motion` (애니메이션), Tailwind CSS
3. 공통 타입 정의 (`src/types/index.ts`)
4. 단어 데이터 파일 생성 (`src/data/`)
5. `useLocalStorage`, `useGameTimer`, `useTypingInput` 훅 구현

### Phase 2: 공통 컴포넌트 (1~2시간)
1. `WordInput.tsx` — 포커스 자동 유지, 입력 이벤트 처리
2. `ProgressBar.tsx` — HP/타이머 시각화
3. `StatsDisplay.tsx` — WPM/정확도 실시간
4. `ResultScreen.tsx` — 게임 결과 + 다시하기
5. `MainMenu.tsx` — 모드 선택 화면

### Phase 3: 게임 모드 구현 (4~6시간)
1. **타이핑 레이스** (가장 단순, 먼저 구현)
2. **무한 모드** (콤보 시스템)
3. **단어 낙하** (requestAnimationFrame 기반 낙하 애니메이션)
4. **보스 배틀** (보스 HP, 공격 패턴 로직)

### Phase 4: UI/UX 폴리싱 (1~2시간)
1. 다크 테마 디자인 (게임 느낌)
2. 단어 맞출 때 파티클/이펙트 (framer-motion)
3. 사운드 효과 (Web Audio API, 선택)
4. 반응형 레이아웃

### Phase 5: 저장/통계 (1시간)
1. 게임별 최고 점수 저장
2. 통계 화면 (모드별 최고 기록, 평균 WPM)

---

## 리스크 및 대응

| 리스크 | 대응 |
|--------|------|
| 낙하 애니메이션 성능 저하 | requestAnimationFrame + CSS transform 사용, React 외부 직접 DOM 제어 |
| 입력 지연 | 입력 이벤트를 useState 대신 useRef로 관리 |
| 단어 목록 부족 | 한/영 각 500+ 단어 준비, 단어 재사용 로직 구현 |
| 보스 패턴 밸런싱 | 플레이테스트 후 숫자 조정 용이하도록 상수 파일 분리 |

---

## 검증 단계

- [ ] 각 모드 독립 실행 테스트
- [ ] WPM 계산 단위 테스트 (`wpmCalculator.ts`)
- [ ] LocalStorage 저장/불러오기 테스트
- [ ] 오타 입력 → 빨간 하이라이트 확인
- [ ] 모바일 브라우저 (Chrome/Safari) 키보드 입력 테스트
- [ ] 보스 배틀 HP 0 경계 조건 테스트

---

*계획 저장일: 2026-03-22*
