import React, { useEffect } from 'react';
import { type BgmContextHint, xianxiaBgmEngine } from '../utils/bgmEngine';

interface GameBgmPlayerProps {
  enabled: boolean;
  contextHint?: BgmContextHint;
}

export const GameBgmPlayer: React.FC<GameBgmPlayerProps> = ({ enabled, contextHint }) => {
  useEffect(() => {
    xianxiaBgmEngine.setEnabled(enabled);
  }, [enabled]);

  useEffect(() => {
    if (contextHint) {
      xianxiaBgmEngine.updateAutoContext(contextHint);
    }
  }, [
    contextHint?.inLobby,
    contextHint?.locationId,
    contextHint?.canvasTheme,
    contextHint?.sceneOverride,
    contextHint?.isTraveling,
    contextHint?.lifestyleId,
    contextHint?.cultivationPath,
    contextHint?.karma,
    contextHint?.isDemonicCrisis,
    contextHint?.isBreakthroughCeremony,
  ]);

  useEffect(() => {
    const handleGesture = () => {
      xianxiaBgmEngine.resumeOnGesture();
    };
    window.addEventListener('pointerdown', handleGesture, { passive: true });
    window.addEventListener('keydown', handleGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleGesture);
      window.removeEventListener('keydown', handleGesture);
    };
  }, []);

  return null;
};

export const YouTubeBgmPlayer = GameBgmPlayer;
