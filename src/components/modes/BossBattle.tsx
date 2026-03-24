import { useState, useEffect, useCallback, useRef } from 'react';
import { useGameStore } from '../../store/gameStore';
import { useGameTimer } from '../../hooks/useGameTimer';
import { useKeyboardExit } from '../../hooks/useKeyboardExit';
import { WordInput } from '../ui/WordInput';
import { ProgressBar } from '../ui/ProgressBar';
import { StatsDisplay } from '../ui/StatsDisplay';
import { ResultScreen } from '../ui/ResultScreen';
import { calculateWPM } from '../../utils/wpmCalculator';
import { wordsKo } from '../../data/words-ko';
import { wordsEn } from '../../data/words-en';
import { useSoundSystem } from '../../hooks/useSoundSystem';
import type { Boss, GameResult } from '../../types';
import styles from './BossBattle.module.css';

type ItemType = 'potion' | 'thunder' | 'shield' | 'time';

interface ActiveWord {
  id: string;
  text: string;
  expiresAt: number;
  lifetime: number;
  isCritical?: boolean;
  isItem?: boolean;
  itemType?: ItemType;
}

const BOSSES: Boss[] = [
  { id: 'slime',  name: '슬라임 왕',   maxHp: 80,  attackInterval: 4500, rageThreshold: 40,  emoji: '🟢', wordLifetime: 8000 },
  { id: 'dragon', name: '화염 드래곤', maxHp: 150, attackInterval: 3200, rageThreshold: 75,  emoji: '🐉', wordLifetime: 6500 },
  { id: 'demon',  name: '암흑 마왕',   maxHp: 220, attackInterval: 2500, rageThreshold: 110, emoji: '😈', wordLifetime: 5000 },
];

const PLAYER_MAX_HP = 20;
const BOSS_TIME_LIMIT = 90;

const ITEMS: Record<ItemType, { word: string; emoji: string; cooldown: number }> = {
  potion:  { word: '포션', emoji: '⚗️',  cooldown: 20000 },
  thunder: { word: '번개', emoji: '⚡',  cooldown: 25000 },
  shield:  { word: '방패', emoji: '🛡️', cooldown: 30000 },
  time:    { word: '시간', emoji: '⏳',  cooldown: 40000 },
};

function getComboMultiplier(c: number): number {
  if (c >= 7) return 2.0;
  if (c >= 4) return 1.5;
  if (c >= 2) return 1.2;
  return 1.0;
}

function spawnWords(
  count: number,
  idRef: { current: number },
  lifetime: number,
  isRage: boolean,
  lastItemSpawn: Record<string, number>,
  wordPool: string[],
): ActiveWord[] {
  const expiresAt = Date.now() + lifetime;
  const words: ActiveWord[] = [...wordPool]
    .sort(() => Math.random() - 0.5)
    .slice(0, count)
    .map((text, i) => ({
      id: String(++idRef.current),
      text,
      expiresAt,
      lifetime,
      isCritical: i === 0 && Math.random() < (isRage ? 0.2 : 0.1),
    }));

  // 15% 확률로 아이템 단어 1개 추가
  if (Math.random() < 0.15) {
    const now = Date.now();
    const available = (Object.entries(ITEMS) as [ItemType, (typeof ITEMS)[ItemType]][]).filter(
      ([key]) => now - (lastItemSpawn[key] ?? 0) > ITEMS[key].cooldown,
    );
    if (available.length > 0) {
      const [key, item] = available[Math.floor(Math.random() * available.length)]!;
      lastItemSpawn[key] = now;
      words.push({
        id: String(++idRef.current),
        text: item.word,
        expiresAt: Date.now() + 6000,
        lifetime: 6000,
        isItem: true,
        itemType: key,
      });
    }
  }

  return words;
}

export function BossBattle() {
  const setMode = useGameStore((s) => s.setMode);
  const saveRecord = useGameStore((s) => s.saveGameRecord);
  const language = useGameStore((s) => s.language);
  const setLanguage = useGameStore((s) => s.setLanguage);
  const wordPool = language === 'ko' ? wordsKo : wordsEn;
  const { elapsed, running, start, stop, getElapsed } = useGameTimer();
  const { playHit, playDamage, playRageEnter, playWordExpire, playBossDefeated, playVictory, playBgMusic, stopBgMusic } = useSoundSystem();

  useEffect(() => { start(); }, [start]);

  const [bossIndex, setBossIndex] = useState(0);
  const boss = BOSSES[bossIndex] ?? BOSSES[0]!;

  const [bossHp, setBossHp] = useState(boss.maxHp);
  const [playerHp, setPlayerHp] = useState(PLAYER_MAX_HP);
  const [activeWords, setActiveWords] = useState<ActiveWord[]>([]);
  const activeWordsRef = useRef<ActiveWord[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [hasError, setHasError] = useState(false);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState<'normal' | 'rage'>('normal');
  const [finished, setFinished] = useState(false);
  const [result, setResult] = useState<GameResult | null>(null);

  const [hitCount, setHitCount] = useState(0);
  const [floatingDamages, setFloatingDamages] = useState<{ id: number; value: number; left: number; isCrit: boolean }[]>([]);

  // 90초 보스 타이머
  const [bossTimeLeft, setBossTimeLeft] = useState(BOSS_TIME_LIMIT);
  const bossTimeLeftRef = useRef(BOSS_TIME_LIMIT);

  // 콤보
  const [combo, setCombo] = useState(0);
  const comboRef = useRef(0);

  // 방패
  const [shieldCharges, setShieldCharges] = useState(0);
  const shieldChargesRef = useRef(0);

  // 아이템 팝업
  const [itemPopup, setItemPopup] = useState<{ id: number; text: string } | null>(null);
  const itemPopupIdRef = useRef(0);

  const correctCharsRef = useRef(0);
  const totalKeysRef = useRef(0);
  const correctKeysRef = useRef(0);
  const bossHpRef = useRef(boss.maxHp);
  const playerHpRef = useRef(PLAYER_MAX_HP);
  const scoreRef = useRef(0);
  const wordIdRef = useRef(0);
  const floatIdRef = useRef(0);
  const musicStartedRef = useRef(false);
  const lastItemSpawnRef = useRef<Record<string, number>>({});

  const syncWords = useCallback((words: ActiveWord[]) => {
    activeWordsRef.current = words;
    setActiveWords(words);
  }, []);

  const showItemPopup = useCallback((text: string) => {
    const id = ++itemPopupIdRef.current;
    setItemPopup({ id, text });
    setTimeout(() => setItemPopup((p) => (p?.id === id ? null : p)), 1400);
  }, []);

  const endGame = useCallback(
    (victory: boolean) => {
      stopBgMusic();
      if (victory) playVictory(); else playDamage();
      stop();
      setFinished(true);
      const duration = getElapsed();
      const wpm = calculateWPM(correctCharsRef.current, Math.max(duration, 1));
      const accuracy =
        totalKeysRef.current > 0
          ? Math.round((correctKeysRef.current / totalKeysRef.current) * 100)
          : 100;
      const timeBonus = victory ? Math.floor(bossTimeLeftRef.current * 20) : 0;
      const s = scoreRef.current + (victory ? 500 : 0) + timeBonus;
      const res: GameResult = { score: s, wpm, accuracy, duration: Math.round(duration) };
      setResult(res);
      saveRecord({ mode: 'bossBattle', score: s, wpm, accuracy });
    },
    [stop, getElapsed, saveRecord, stopBgMusic, playVictory, playDamage],
  );

  // 보스 전환 시 타이머 리셋
  useEffect(() => {
    bossTimeLeftRef.current = BOSS_TIME_LIMIT;
    setBossTimeLeft(BOSS_TIME_LIMIT);
  }, [bossIndex]);

  // 90초 카운트다운
  useEffect(() => {
    if (!running || finished) return;
    const id = setInterval(() => {
      const next = bossTimeLeftRef.current - 1;
      bossTimeLeftRef.current = next;
      setBossTimeLeft(next);
      if (next <= 0) endGame(false);
    }, 1000);
    return () => clearInterval(id);
  }, [running, finished, bossIndex, endGame]);

  // 보스 공격
  useEffect(() => {
    if (!running || finished) return;
    const interval = phase === 'rage'
      ? Math.floor(boss.attackInterval * 0.65)
      : boss.attackInterval;
    const lifetime = phase === 'rage'
      ? Math.floor(boss.wordLifetime * 0.7)
      : boss.wordLifetime;

    const id = setInterval(() => {
      if (phase === 'rage' && activeWordsRef.current.filter((w) => !w.isItem).length > 0) return;

      const count = phase === 'rage' ? 3 : 1;
      const newWords = spawnWords(count, wordIdRef, lifetime, phase === 'rage', lastItemSpawnRef.current, wordPool);
      const merged = [...activeWordsRef.current, ...newWords].slice(-8);
      syncWords(merged);
    }, interval);

    return () => clearInterval(id);
  }, [running, finished, boss.attackInterval, boss.wordLifetime, phase, syncWords, wordPool]);

  // 만료된 단어: HP 감소 (아이템 제외, 방패 적용)
  useEffect(() => {
    if (!running || finished) return;
    const id = setInterval(() => {
      const now = Date.now();
      const current = activeWordsRef.current;
      const expired = current.filter((w) => w.expiresAt <= now);
      if (expired.length === 0) return;

      syncWords(current.filter((w) => w.expiresAt > now));

      const expiredAttack = expired.filter((w) => !w.isItem);
      if (expiredAttack.length === 0) return;

      // 콤보 리셋
      comboRef.current = 0;
      setCombo(0);

      // 방패 처리
      if (shieldChargesRef.current > 0) {
        const consumed = Math.min(shieldChargesRef.current, expiredAttack.length);
        shieldChargesRef.current -= consumed;
        setShieldCharges(shieldChargesRef.current);
        const unblocked = expiredAttack.length - consumed;
        if (unblocked > 0) {
          const newHp = Math.max(0, playerHpRef.current - unblocked);
          playerHpRef.current = newHp;
          setPlayerHp(newHp);
          playWordExpire();
        }
      } else {
        const newHp = Math.max(0, playerHpRef.current - expiredAttack.length);
        playerHpRef.current = newHp;
        setPlayerHp(newHp);
        playWordExpire();
      }
    }, 300);
    return () => clearInterval(id);
  }, [running, finished, syncWords, playWordExpire]);

  // 플레이어 사망 체크
  useEffect(() => {
    if (playerHp <= 0 && running) endGame(false);
  }, [playerHp, running, endGame]);

  // 분노 모드 진입
  useEffect(() => {
    if (bossHp <= boss.rageThreshold && phase === 'normal') {
      setPhase('rage');
      playRageEnter();
    }
  }, [bossHp, boss.rageThreshold, phase, playRageEnter]);

  // 보스 변경 시 배경음 전환
  useEffect(() => {
    if (musicStartedRef.current) {
      playBgMusic(BOSSES[bossIndex]!.id as 'slime' | 'dragon' | 'demon');
    }
  }, [bossIndex, playBgMusic]);

  const advanceBoss = useCallback(
    (currentIndex: number) => {
      if (currentIndex < BOSSES.length - 1) {
        playBossDefeated();
        const next = currentIndex + 1;
        setBossIndex(next);
        const nextBoss = BOSSES[next]!;
        bossHpRef.current = nextBoss.maxHp;
        setBossHp(nextBoss.maxHp);
        syncWords([]);
        setPhase('normal');
        comboRef.current = 0;
        setCombo(0);
      } else {
        endGame(true);
      }
    },
    [playBossDefeated, syncWords, endGame],
  );

  const applyItem = useCallback(
    (type: ItemType, currentBossIndex: number) => {
      const item = ITEMS[type];
      switch (type) {
        case 'potion': {
          const newHp = Math.min(PLAYER_MAX_HP, playerHpRef.current + 5);
          playerHpRef.current = newHp;
          setPlayerHp(newHp);
          showItemPopup(`${item.emoji} HP +5`);
          break;
        }
        case 'thunder': {
          const newBossHp = Math.max(0, bossHpRef.current - 30);
          bossHpRef.current = newBossHp;
          setBossHp(newBossHp);
          showItemPopup(`${item.emoji} -30 데미지!`);
          if (newBossHp <= 0) advanceBoss(currentBossIndex);
          break;
        }
        case 'shield': {
          shieldChargesRef.current += 2;
          setShieldCharges((c) => c + 2);
          showItemPopup(`${item.emoji} 방패 ×2`);
          break;
        }
        case 'time': {
          const next = Math.min(bossTimeLeftRef.current + 15, BOSS_TIME_LIMIT);
          bossTimeLeftRef.current = next;
          setBossTimeLeft(next);
          showItemPopup(`${item.emoji} +15초`);
          break;
        }
      }
    },
    [showItemPopup, advanceBoss],
  );

  const handleChange = useCallback(
    (value: string) => {
      if (!musicStartedRef.current) {
        musicStartedRef.current = true;
        playBgMusic(BOSSES[bossIndex]!.id as 'slime' | 'dragon' | 'demon');
      }

      totalKeysRef.current += 1;

      const matched = activeWordsRef.current.find((w) => w.text === value);
      if (matched) {
        correctCharsRef.current += matched.text.length;
        correctKeysRef.current += matched.text.length;

        // 아이템 단어
        if (matched.isItem && matched.itemType) {
          applyItem(matched.itemType, bossIndex);
          syncWords(activeWordsRef.current.filter((w) => w.id !== matched.id));
          setInputValue('');
          setHasError(false);
          return;
        }

        // 콤보 증가
        const newCombo = comboRef.current + 1;
        comboRef.current = newCombo;
        setCombo(newCombo);

        // 데미지 계산 (치명타 우선, 콤보 배율 적용)
        const baseDmg = phase === 'rage' ? 15 : 10;
        const isCrit = matched.isCritical ?? false;
        const damage = isCrit
          ? baseDmg * 3
          : Math.round(baseDmg * getComboMultiplier(newCombo));

        playHit(phase === 'rage');
        setHitCount((c) => c + 1);
        const fid = ++floatIdRef.current;
        const left = 15 + Math.random() * 55;
        setFloatingDamages((prev) => [...prev, { id: fid, value: damage, left, isCrit }]);
        setTimeout(() => setFloatingDamages((prev) => prev.filter((d) => d.id !== fid)), 700);

        const newBossHp = Math.max(0, bossHpRef.current - damage);
        bossHpRef.current = newBossHp;
        setBossHp(newBossHp);
        scoreRef.current += matched.text.length * 10;
        setScore(scoreRef.current);
        syncWords(activeWordsRef.current.filter((w) => w.id !== matched.id));
        setInputValue('');
        setHasError(false);

        if (newBossHp <= 0) advanceBoss(bossIndex);
        return;
      }

      if (activeWordsRef.current.some((w) => w.text.startsWith(value))) {
        correctKeysRef.current += 1;
        setHasError(false);
      } else {
        setHasError(true);
      }
      setInputValue(value);
    },
    [phase, bossIndex, advanceBoss, applyItem, syncWords, playHit, playBgMusic],
  );

  const restart = useCallback(() => {
    const firstBoss = BOSSES[0]!;
    setBossIndex(0);
    bossHpRef.current = firstBoss.maxHp;
    playerHpRef.current = PLAYER_MAX_HP;
    scoreRef.current = 0;
    bossTimeLeftRef.current = BOSS_TIME_LIMIT;
    comboRef.current = 0;
    shieldChargesRef.current = 0;
    setBossHp(firstBoss.maxHp);
    setPlayerHp(PLAYER_MAX_HP);
    setBossTimeLeft(BOSS_TIME_LIMIT);
    setCombo(0);
    setShieldCharges(0);
    syncWords([]);
    setInputValue('');
    setHasError(false);
    setScore(0);
    setPhase('normal');
    setFinished(false);
    setResult(null);
    correctCharsRef.current = 0;
    totalKeysRef.current = 0;
    correctKeysRef.current = 0;
    wordIdRef.current = 0;
    musicStartedRef.current = false;
    lastItemSpawnRef.current = {};
    start();
  }, [syncWords, start]);

  useKeyboardExit(() => setMode('menu'), !finished);

  const wpm = running ? calculateWPM(correctCharsRef.current, Math.max(elapsed, 1)) : 0;
  const accuracy =
    totalKeysRef.current > 0
      ? Math.round((correctKeysRef.current / totalKeysRef.current) * 100)
      : 100;

  const timerClass = bossTimeLeft <= 10
    ? styles.timerCritical
    : bossTimeLeft <= 30
    ? styles.timerDanger
    : styles.timerNormal;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <button className={styles.backBtn} onClick={() => setMode('menu')}>
          ← 메뉴
        </button>
        <h2 className={styles.title}>⚔️ 보스 배틀</h2>
        <button className={styles.langBtn} onClick={() => setLanguage(language === 'ko' ? 'en' : 'ko')}>
          {language === 'ko' ? '🇰🇷 한국어' : '🇺🇸 English'}
        </button>
        {phase === 'rage' && <span className={styles.rageLabel}>🔥 분노 모드!</span>}
        <div className={timerClass}>⏱ {bossTimeLeft}s</div>
      </div>

      {hitCount > 0 && <div key={hitCount} className={styles.screenFlash} />}

      <div className={styles.bossArea}>
        {floatingDamages.map((d) => (
          <span
            key={d.id}
            className={`${styles.floatingDamage} ${d.isCrit ? styles.floatingDamageCrit : phase === 'rage' ? styles.floatingDamageCritical : ''}`}
            style={{ left: `${d.left}%` }}
          >
            -{d.value}
          </span>
        ))}
        {itemPopup && (
          <div key={itemPopup.id} className={styles.itemPopup}>
            {itemPopup.text}
          </div>
        )}
        <div className={`${styles.bossCard} ${phase === 'rage' ? styles.rage : ''}`}>
          {hitCount > 0 && <div key={hitCount} className={styles.hitOverlay} />}
          <span className={styles.bossEmoji}>{boss.emoji}</span>
          <div className={styles.bossName}>{boss.name}</div>
          <ProgressBar value={bossHp} max={boss.maxHp} label="BOSS" variant="boss" />
        </div>
      </div>

      <div className={styles.playerHp}>
        <ProgressBar
          value={playerHp}
          max={PLAYER_MAX_HP}
          label={shieldCharges > 0 ? `HP 🛡️×${shieldCharges}` : 'HP'}
          variant="hp"
        />
      </div>

      <StatsDisplay wpm={wpm} accuracy={accuracy} score={score} elapsed={elapsed} />

      {combo >= 2 && (
        <div className={combo >= 7 ? styles.comboMax : combo >= 4 ? styles.comboHigh : styles.combo}>
          {combo} COMBO ×{getComboMultiplier(combo).toFixed(1)}
        </div>
      )}

      <div className={styles.wordsArea}>
        {activeWords.length === 0 && running && <p className={styles.hint}>보스가 공격을 준비 중...</p>}
        {activeWords.map((w) => (
          <div
            key={w.id}
            className={`${styles.attackWord} ${w.isCritical ? styles.criticalWord : ''} ${w.isItem ? styles.itemWord : ''}`}
          >
            {w.isItem && <span className={styles.itemEmoji}>{ITEMS[w.itemType!].emoji}</span>}
            {w.text}
            <div
              className={styles.wordTimer}
              style={{ animationDuration: `${w.lifetime}ms` }}
            />
          </div>
        ))}
      </div>

      <WordInput
        value={inputValue}
        onChange={handleChange}
        hasError={hasError}
        disabled={finished}
        placeholder="공격 단어를 입력하세요..."
      />

      <p className={styles.hint}>ESC: 메뉴</p>

      {result && <ResultScreen result={result} onRestart={restart} onMenu={() => setMode('menu')} />}
    </div>
  );
}
