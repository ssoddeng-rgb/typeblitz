import { useRef, useCallback, useEffect } from 'react';

export type BossTheme = 'slime' | 'dragon' | 'demon';

export function useSoundSystem() {
  const ctxRef = useRef<AudioContext | null>(null);
  const bgIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const getCtx = useCallback((): AudioContext => {
    if (!ctxRef.current) {
      ctxRef.current = new AudioContext();
    }
    if (ctxRef.current.state === 'suspended') ctxRef.current.resume();
    return ctxRef.current;
  }, []);

  /** 단일 톤 재생 헬퍼 */
  const tone = useCallback(
    (
      freq: number,
      endFreq: number,
      duration: number,
      volume: number,
      type: OscillatorType = 'square',
      startOffset = 0,
    ) => {
      const ac = getCtx();
      const t = ac.currentTime + startOffset;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + duration);
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
      osc.start(t);
      osc.stop(t + duration + 0.01);
    },
    [getCtx],
  );

  /** 단어 타격 성공 */
  const playHit = useCallback(
    (isCritical = false) => {
      if (isCritical) {
        tone(900, 350, 0.1, 0.22, 'square');
        tone(1300, 650, 0.07, 0.14, 'square', 0.02);
      } else {
        tone(700, 300, 0.09, 0.18, 'square');
      }
    },
    [tone],
  );

  /** 플레이어 데미지 수신 */
  const playDamage = useCallback(() => {
    tone(180, 65, 0.3, 0.38, 'sawtooth');
    tone(90, 50, 0.25, 0.15, 'triangle', 0.05);
  }, [tone]);

  /** 분노 모드 진입 */
  const playRageEnter = useCallback(() => {
    [0, 0.07, 0.16, 0.28].forEach((offset, i) => {
      tone([260, 370, 520, 740][i], [210, 310, 430, 620][i], 0.28, 0.22, 'sawtooth', offset);
    });
  }, [tone]);

  /** 단어 만료 (데미지 원인) */
  const playWordExpire = useCallback(() => {
    tone(160, 75, 0.22, 0.28, 'sawtooth');
  }, [tone]);

  /** 보스 처치 */
  const playBossDefeated = useCallback(() => {
    [523, 659, 784, 1047, 1319].forEach((f, i) => {
      tone(f, f, 0.35, 0.22, 'square', i * 0.1);
    });
  }, [tone]);

  /** 전체 승리 (마지막 보스 처치) */
  const playVictory = useCallback(() => {
    [523, 659, 784, 1047, 784, 1047, 1319, 1047].forEach((f, i) => {
      tone(f, f, 0.38, 0.26, 'square', i * 0.11);
    });
  }, [tone]);

  const stopBgMusic = useCallback(() => {
    if (bgIntervalRef.current !== null) {
      clearInterval(bgIntervalRef.current);
      bgIntervalRef.current = null;
    }
  }, []);

  /** 보스별 배경음 */
  const playBgMusic = useCallback(
    (theme: BossTheme) => {
      stopBgMusic();

      const themes: Record<BossTheme, { notes: number[]; bpm: number; wave: OscillatorType; vol: number }> = {
        slime:  { notes: [261, 329, 392, 523, 392, 329, 261, 196], bpm: 148, wave: 'square',   vol: 0.045 },
        dragon: { notes: [220, 247, 294, 220, 185, 220, 247, 330], bpm: 108, wave: 'sawtooth', vol: 0.035 },
        demon:  { notes: [146, 165, 196, 146, 123, 146, 110, 130], bpm: 72,  wave: 'triangle', vol: 0.06  },
      };

      const { notes, bpm, wave, vol } = themes[theme];
      const beatMs = (60 / bpm) * 1000;
      let idx = 0;

      const schedule = () => {
        tone(notes[idx % notes.length], notes[idx % notes.length], (beatMs / 1000) * 0.72, vol, wave);
        idx++;
      };

      schedule();
      bgIntervalRef.current = setInterval(schedule, beatMs);
    },
    [stopBgMusic, tone],
  );

  useEffect(() => () => stopBgMusic(), [stopBgMusic]);

  return { playHit, playDamage, playRageEnter, playWordExpire, playBossDefeated, playVictory, playBgMusic, stopBgMusic };
}
