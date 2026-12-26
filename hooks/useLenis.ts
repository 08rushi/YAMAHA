'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';

export function useLenis() {
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let lenis: Lenis | undefined;

    function syncScrolling() {
      lenis?.destroy();
      lenis = reducedMotion.matches ? undefined : new Lenis({
        autoRaf: true,
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: 'vertical',
        gestureOrientation: 'vertical',
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 2,
      });
    }

    syncScrolling();
    reducedMotion.addEventListener('change', syncScrolling);
    return () => {
      reducedMotion.removeEventListener('change', syncScrolling);
      lenis?.destroy();
    };
  }, []);
}
