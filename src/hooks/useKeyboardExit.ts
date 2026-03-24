import { useEffect } from 'react';

/**
 * ESC 키를 누르면 onExit 콜백을 호출하는 훅.
 * enabled가 false이면 이벤트를 무시합니다.
 */
export function useKeyboardExit(onExit: () => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onExit();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onExit, enabled]);
}
