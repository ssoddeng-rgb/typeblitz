# 보스 배틀 90초 제한 + 재미 요소 설계 플랜

## 요구사항 요약

1. **보스 전투당 90초 내 결론** — 라운드(보스)가 진행될수록 전투가 너무 오래 걸리는 문제 해결
2. **추가 재미 요소** — 단순 타이핑 → 전략적 재미 요소 추가

---

## 근본 원인 분석

| 보스 | HP | dmg/단어 | 최소단어수 | 공격간격 | 이론최소(완벽) | 실제평균 |
|------|-----|----------|-----------|---------|-------------|--------|
| 슬라임 | 150 | 10 | 15 | 4500ms | ~48s | ~80s |
| 드래곤 | 280 | 10 | 28 | 3200ms | ~64s | ~110s |
| 마왕   | 450 | 10 | 45 | 2500ms | ~85s | ~150s |

- 데미지 공식: 분노 전 10, 분노 후 15 — **단어 길이/타이밍 무관한 고정값**
- 보스 내 난이도 점진 증가 없음 (내부 스케일링 부재)
- 90초 강제 종료 메커니즘 없음

---

## 수용 기준 (테스트 가능)

- [ ] 각 보스 전투는 최대 90초 내 승패 결정
- [ ] 90초 도달 시 게임오버(실패)가 즉시 트리거됨
- [ ] 잔여 시간 30초 이하 시 타이머 UI가 빨간색으로 강조 표시됨
- [ ] 콤보 3+이면 데미지 수치가 시각적으로 증가해 보임
- [ ] 치명타 단어는 다른 스타일(★)로 구분되어 렌더링됨
- [ ] HP 20% 이하에서 "약점 단어" 1개가 등장하고 타이핑 시 30 데미지

---

## 구현 계획

### Part 1 — 90초 타이머 강제 종료 (핵심)

**파일**: `src/components/modes/BossBattle.tsx`

#### 1-A. 보스별 타이머 상태 추가
```tsx
const BOSS_TIME_LIMIT = 90; // 초

const [bossTimeLeft, setBossTimeLeft] = useState(BOSS_TIME_LIMIT);
const bossTimeLeftRef = useRef(BOSS_TIME_LIMIT);
```

#### 1-B. 보스 전환 시 타이머 리셋
보스 인덱스 변경될 때마다 `bossTimeLeft`를 90으로 리셋.
```tsx
useEffect(() => {
  setBossTimeLeft(BOSS_TIME_LIMIT);
  bossTimeLeftRef.current = BOSS_TIME_LIMIT;
}, [bossIndex]);
```

#### 1-C. 1초 카운트다운 interval 추가
```tsx
useEffect(() => {
  if (!running || finished) return;
  const id = setInterval(() => {
    const next = bossTimeLeftRef.current - 1;
    bossTimeLeftRef.current = next;
    setBossTimeLeft(next);
    if (next <= 0) endGame(false); // 시간 초과 → 패배
  }, 1000);
  return () => clearInterval(id);
}, [running, finished, bossIndex, endGame]);
```

#### 1-D. UI: 타이머 표시
`StatsDisplay` 혹은 헤더 영역에 타이머 추가:
```tsx
<div className={bossTimeLeft <= 30 ? styles.timerDanger : styles.timerNormal}>
  ⏱ {bossTimeLeft}s
</div>
```
- 30초 이하: 빨간색 + 맥박 애니메이션 (`@keyframes pulse`)
- 10초 이하: 더 빠른 맥박 + 화면 테두리 빨간색 flash

---

### Part 2 — HP/데미지 리밸런싱 (90초 맞춤)

90초 내 클리어 가능하도록 보스 스탯 조정:

| 보스 | maxHp (현재→변경) | rageThreshold | attackInterval | wordLifetime |
|------|-----------------|---------------|----------------|--------------|
| 슬라임 | 150 → **80** | 40 | 4500ms | 8000ms |
| 드래곤 | 280 → **150** | 75 | 3200ms | 6500ms |
| 마왕   | 450 → **220** | 110 | 2500ms | 5000ms |

**검증 계산 (마왕 기준, 분노 포함):**
- 노말: 110HP ÷ 10 = 11단어 × 2500ms = 27.5s
- 분노: 110HP ÷ 15 = 7.3파 × 1625ms = 11.9s
- 합계: ~39.5s (완벽 플레이) → 실제 평균 ~65s → 90초 내 충분히 달성 가능

---

### Part 3 — 재미 요소 (Fun Mechanics)

#### 3-A. 콤보 데미지 배율
연속으로 단어를 성공하면 데미지 증가:

```tsx
const [combo, setCombo] = useState(0);
const comboRef = useRef(0);

const getComboMultiplier = (combo: number) => {
  if (combo >= 7) return 2.0;
  if (combo >= 4) return 1.5;
  if (combo >= 2) return 1.2;
  return 1.0;
};
```

- 단어 성공: `comboRef.current += 1`
- 단어 만료: `comboRef.current = 0` (콤보 초기화)
- 데미지 계산: `Math.round(baseDmg * getComboMultiplier(combo))`
- UI: 콤보 카운터 표시 (0이면 숨김), 색상 변화 (노란→주황→빨강)

```tsx
// 플로팅 데미지 표시 개선
const displayDmg = Math.round((phase === 'rage' ? 15 : 10) * getComboMultiplier(comboRef.current));
```

#### 3-B. 치명타 단어 (★ Critical Word)
매 공격 웨이브마다 10% 확률로 단어 1개를 치명타로 지정:

```tsx
interface ActiveWord {
  id: string;
  text: string;
  expiresAt: number;
  lifetime: number;
  isCritical?: boolean; // NEW
}
```

- 치명타 단어 데미지: baseDmg × 3 (콤보 별개로 계산)
- UI: `★ 단어` 형태로 표시, 금색/빛나는 스타일
- CSS: `styles.criticalWord` — 금색 테두리, glow 애니메이션

```tsx
// spawnWords 수정
.map((text, i) => ({
  id: String(++idRef.current),
  text,
  expiresAt,
  lifetime,
  isCritical: i === 0 && Math.random() < 0.10, // 첫 단어만 10% 확률
}))
```

#### 3-C. 약점 단어 (Weak Point)
보스 HP 20% 이하 시 약점 단어 1개 등장:

```tsx
const weakPointActive = bossHp <= boss.maxHp * 0.2 && bossHp > 0;
```

- HP 20% 이하가 되는 순간 고정 단어 `"약점"` 또는 보스별 특수 단어 하나 추가
- 타이핑 성공 시: `30` 고정 데미지 + `"WEAK POINT!"` 팝업
- 보스별 약점 단어:
  ```tsx
  const BOSS_WEAK_WORDS: Record<string, string> = {
    slime: '소금',
    dragon: '얼음',
    demon: '성수',
  };
  ```
- 약점 단어는 HP 20% 이하 구간에서 1회만 등장 (이미 active words에 있으면 재등장 안 함)

#### 3-D. 시간 압박 보상 (Time Bonus)
90초 중 남은 시간에 비례한 보너스 점수:

```tsx
// endGame 수정
const timeBonus = victory ? Math.floor(bossTimeLeftRef.current * 20) : 0;
const s = scoreRef.current + (victory ? 500 : 0) + timeBonus;
```

- 빨리 끝낼수록 최대 1800점 추가 (90초 × 20)
- ResultScreen에 타임보너스 별도 표시 권장

---

## 파일별 변경 범위

| 파일 | 변경 내용 |
|------|---------|
| `BossBattle.tsx` | 타이머 state/effect 추가, 콤보 로직, 치명타/약점 단어, 스탯 리밸런싱 |
| `BossBattle.module.css` | timerDanger, timerNormal, criticalWord, weakPointWord 스타일 추가 |
| `types/index.ts` | Boss 타입에 변경 없음 (weakWord 필드 선택적 추가 고려) |

---

## 리스크 및 완화

| 리스크 | 완화 방법 |
|--------|---------|
| 90초가 너무 빡빡할 수 있음 | 완벽 플레이 기준 65초 여유 설계, 난이도 테스트 후 상수만 조정 |
| 콤보가 너무 강하면 밸런스 붕괴 | 최대 2x 캡, 만료 단어 즉시 리셋으로 패널티 유지 |
| 치명타 10% 확률이 낮게 느껴질 수 있음 | rage 모드에서는 20%로 상향 가능 |
| 약점 단어가 겹칠 수 있음 | activeWords에 이미 존재하면 스킵 처리 |

---

## 검증 단계

1. 슬라임: 평균 타이핑 속도(40 WPM)로 90초 내 클리어 확인
2. 마왕: 콤보 없이 90초 내 클리어 가능한지 확인 (HP 220 기준)
3. 타이머 UI: 30초 이하 빨간 표시, 10초 이하 더 빠른 맥박 확인
4. 콤보 만료: 단어 expire 시 콤보 0 리셋 확인
5. 치명타: 10% 확률 분포 확인 (10판 중 1판 정도 등장)
6. 약점 단어: HP 20% 이하 구간에서 정확히 1회 등장 확인

---

---

## Part 4 — 아이템 시스템 (특수 단어 드롭)

### 설계 원칙
- 아이템 단어는 일반 공격 단어 사이에 낮은 확률로 등장
- 타이핑 성공 → 효과 즉시 발동 + 보스 데미지 없음 (아이템 전용)
- 만료돼도 HP 패널티 없음 (일반 단어와 구분)
- 시각적으로 확실히 구분 (아이콘 + 다른 테두리 색)

### 아이템 4종

| 아이템 | 단어 | 효과 | 쿨타임 |
|------|------|------|------|
| ⚗️ 포션 | `포션` | HP +5 회복 (최대 초과 불가) | 20초 |
| ⚡ 번개 | `번개` | 보스에게 즉시 30 데미지 | 25초 |
| 🛡️ 방패 | `방패` | 다음 단어 만료 2회 HP 피해 무효 | 30초 |
| ⏳ 모래시계 | `시간` | 보스 타이머 +15초 추가 | 40초 |

### 데이터 구조

```tsx
interface ItemWord extends ActiveWord {
  isItem: true;
  itemType: 'potion' | 'thunder' | 'shield' | 'time';
}

// 아이템별 상수
const ITEMS = {
  potion:  { word: '포션',   emoji: '⚗️',  effect: 'heal',   value: 5,  cooldown: 20000 },
  thunder: { word: '번개',   emoji: '⚡',  effect: 'damage', value: 30, cooldown: 25000 },
  shield:  { word: '방패',   emoji: '🛡️', effect: 'shield', value: 2,  cooldown: 30000 },
  time:    { word: '시간',   emoji: '⏳',  effect: 'time',   value: 15, cooldown: 40000 },
} as const;
```

### 스폰 로직

```tsx
const lastItemSpawnRef = useRef<Record<string, number>>({});
const [shieldCharges, setShieldCharges] = useState(0);
const shieldChargesRef = useRef(0);

// 보스 공격 interval에서 15% 확률로 아이템 단어 추가 스폰
const trySpawnItem = (): ItemWord | null => {
  if (Math.random() > 0.15) return null;
  const now = Date.now();
  const available = Object.entries(ITEMS).filter(
    ([key]) => (now - (lastItemSpawnRef.current[key] ?? 0)) > ITEMS[key as ItemKey].cooldown
  );
  if (available.length === 0) return null;
  const [key, item] = available[Math.floor(Math.random() * available.length)]!;
  lastItemSpawnRef.current[key] = now;
  return {
    id: String(++wordIdRef.current),
    text: item.word,
    expiresAt: Date.now() + 6000, // 아이템은 6초 유지
    lifetime: 6000,
    isItem: true,
    itemType: key as ItemKey,
  };
};
```

### 아이템 발동 로직 (handleChange 내)

```tsx
// matched 단어가 아이템인 경우
if ((matched as ItemWord).isItem) {
  const itemType = (matched as ItemWord).itemType;
  applyItem(itemType);
  syncWords(activeWordsRef.current.filter((w) => w.id !== matched.id));
  setInputValue('');
  return;
}

const applyItem = (type: ItemKey) => {
  switch (type) {
    case 'potion':
      const newHp = Math.min(PLAYER_MAX_HP, playerHpRef.current + 5);
      playerHpRef.current = newHp;
      setPlayerHp(newHp);
      break;
    case 'thunder':
      const newBossHp = Math.max(0, bossHpRef.current - 30);
      bossHpRef.current = newBossHp;
      setBossHp(newBossHp);
      break;
    case 'shield':
      shieldChargesRef.current += 2;
      setShieldCharges((c) => c + 2);
      break;
    case 'time':
      bossTimeLeftRef.current += 15;
      setBossTimeLeft((t) => t + 15);
      break;
  }
  // 아이템 획득 효과음 + 플로팅 텍스트
  showItemPopup(type);
};
```

### 방패 연동 (만료 처리)

```tsx
// 단어 만료 effect에서 방패 체크
if (shieldChargesRef.current > 0) {
  shieldChargesRef.current = Math.max(0, shieldChargesRef.current - expired.length);
  setShieldCharges(shieldChargesRef.current);
  // HP 피해 없음
} else {
  const newHp = Math.max(0, playerHpRef.current - expired.length);
  playerHpRef.current = newHp;
  setPlayerHp(newHp);
}
```

### UI 표시

- 아이템 단어: `styles.itemWord` — 파란색/보라색 테두리, `⚗️ 포션` 형태로 이모지 앞에 표시
- 방패 활성 시: HP 바 옆 🛡️×N 표시
- 아이템 획득 시: 중앙 팝업 텍스트 ("⚡ 번개! -30 데미지!", "⚗️ HP +5!")
- 아이템 단어 만료: 조용히 사라짐 (효과음 없음, HP 피해 없음)

### CSS 추가 (BossBattle.module.css)

```css
.itemWord {
  border: 2px solid #a78bfa;
  background: rgba(167, 139, 250, 0.1);
  color: #c4b5fd;
  animation: itemGlow 1s ease-in-out infinite alternate;
}

@keyframes itemGlow {
  from { box-shadow: 0 0 4px #a78bfa; }
  to   { box-shadow: 0 0 12px #a78bfa, 0 0 20px #7c3aed; }
}

.itemPopup {
  position: absolute;
  top: 40%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 1.4rem;
  font-weight: bold;
  color: #a78bfa;
  animation: itemPopupAnim 1.2s ease-out forwards;
  pointer-events: none;
  z-index: 10;
}
```

### 수용 기준 추가

- [ ] 아이템 단어는 보라색 glow 테두리로 일반 단어와 시각적으로 구분
- [ ] 아이템 타이핑 성공 시 효과 즉시 발동, 보스 HP는 감소하지 않음
- [ ] 아이템 만료 시 HP 피해 없음 (일반 단어와 다름)
- [ ] 방패 2회 충전 시 다음 단어 만료 2회 HP 피해 무효
- [ ] 모래시계 사용 시 타이머 +15초 즉시 반영
- [ ] 같은 아이템 종류의 쿨타임 중 재스폰 없음

---

## ADR

**Decision**: 90초 하드 타임아웃 + HP 리밸런싱 + 콤보/치명타/약점 시스템

**Drivers**:
1. 라운드가 길수록 지루함 증가 (현재 마왕 실제 150초+)
2. 단순 타이핑 → 전략 요소 (언제 어떤 단어 우선 처리할지)
3. 시간 압박으로 긴장감 유지

**Alternatives considered**:
- HP만 낮추기 → 너무 쉬워짐, 긴장감 없음
- 시간 지날수록 자동 데미지 증가 → 복잡한 로직, 예측 불가
- 무한 재시도 허용 → 현재 구조와 동일, 개선 없음

**Why chosen**: 타임아웃은 명확한 종료 조건 제공. HP 리밸런싱은 최소 코드 변경으로 최대 효과. 콤보/치명타는 기존 damage flow 확장으로 구현 단순.

**Consequences**:
- 상수(BOSS_TIME_LIMIT, maxHp)만 수정하면 추후 밸런스 조정 용이
- 치명타/약점 단어는 ActiveWord 타입 확장 필요

**Follow-ups**:
- 보스별 배경음 타이머 종료 시 효과음 추가
- ResultScreen에 timeBonus 항목 표시
