import { useGameStore } from './store/gameStore';
import { MainMenu } from './components/layout/MainMenu';
import { TypingRace } from './components/modes/TypingRace';
import { InfiniteMode } from './components/modes/InfiniteMode';
import { WordFall } from './components/modes/WordFall';
import { BossBattle } from './components/modes/BossBattle';

export default function App() {
  const mode = useGameStore((s) => s.mode);

  return (
    <>
      {mode === 'menu' && <MainMenu />}
      {mode === 'typingRace' && <TypingRace />}
      {mode === 'infinite' && <InfiniteMode />}
      {mode === 'wordFall' && <WordFall />}
      {mode === 'bossBattle' && <BossBattle />}
    </>
  );
}
