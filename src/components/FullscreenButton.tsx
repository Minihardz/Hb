import React, { useCallback, useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';

interface FullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
  msFullscreenElement?: Element | null;
  msExitFullscreen?: () => Promise<void> | void;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => Promise<void> | void;
}

function readFullscreenActive(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDocument;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement || doc.msFullscreenElement);
}

export function useFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => readFullscreenActive());

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleChange = () => setIsFullscreen(readFullscreenActive());
    document.addEventListener('fullscreenchange', handleChange);
    document.addEventListener('webkitfullscreenchange', handleChange as EventListener);
    document.addEventListener('MSFullscreenChange', handleChange as EventListener);
    return () => {
      document.removeEventListener('fullscreenchange', handleChange);
      document.removeEventListener('webkitfullscreenchange', handleChange as EventListener);
      document.removeEventListener('MSFullscreenChange', handleChange as EventListener);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (typeof document === 'undefined') return;
    const doc = document as FullscreenDocument;
    const root = document.documentElement as FullscreenElement;

    try {
      if (readFullscreenActive()) {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        } else if (doc.msExitFullscreen) {
          await doc.msExitFullscreen();
        }
      } else {
        if (root.requestFullscreen) {
          await root.requestFullscreen();
        } else if (root.webkitRequestFullscreen) {
          await root.webkitRequestFullscreen();
        } else if (root.msRequestFullscreen) {
          await root.msRequestFullscreen();
        }
      }
    } catch {
      // Ignore browser gesture/sandbox rejection gracefully
    } finally {
      setIsFullscreen(readFullscreenActive());
    }
  }, []);

  return { isFullscreen, toggleFullscreen };
}

interface FullscreenButtonProps {
  variant?: 'lacquer' | 'tile' | 'hud';
  className?: string;
  testId?: string;
}

export const FullscreenButton: React.FC<FullscreenButtonProps> = ({
  variant = 'lacquer',
  className = '',
  testId = 'fullscreen-toggle-btn',
}) => {
  const { isFullscreen, toggleFullscreen } = useFullscreen();
  const label = isFullscreen ? 'ออกเต็มจอ' : 'เต็มจอ';

  if (variant === 'hud') {
    return (
      <button
        type="button"
        data-testid={testId}
        onClick={() => void toggleFullscreen()}
        title={isFullscreen ? 'ออกจากโหมดเต็มจอ (ESC)' : 'ขยายเต็มหน้าจอ'}
        aria-label={label}
        aria-pressed={isFullscreen}
        className={`wox-btn min-h-[32px] min-w-[32px] flex items-center justify-center transition-colors cursor-pointer ${
          isFullscreen
            ? '!border-[#72e2dc] !bg-[#153942] !text-[#b8fff9]'
            : 'text-[#e2bc6b]'
        } ${className}`}
      >
        {isFullscreen ? (
          <Minimize2 className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Maximize2 className="w-3.5 h-3.5 shrink-0" />
        )}
      </button>
    );
  }

  if (variant === 'tile') {
    return (
      <button
        type="button"
        data-testid={testId}
        onClick={() => void toggleFullscreen()}
        title={isFullscreen ? 'ออกจากโหมดเต็มจอ (ESC)' : 'ขยายเต็มหน้าจอ'}
        aria-label={label}
        aria-pressed={isFullscreen}
        className={`xian-btn min-h-[44px] px-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${className}`}
      >
        {isFullscreen ? (
          <Minimize2 className="w-3.5 h-3.5 text-[#e2bc6b] shrink-0" />
        ) : (
          <Maximize2 className="w-3.5 h-3.5 text-[#e2bc6b] shrink-0" />
        )}
        <span>{label}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      data-testid={testId}
      onClick={() => void toggleFullscreen()}
      title={isFullscreen ? 'ออกจากโหมดเต็มจอ (ESC)' : 'ขยายเต็มหน้าจอ'}
      aria-label={label}
      aria-pressed={isFullscreen}
      className={`xian-chip min-h-[34px] px-2.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${className}`}
    >
      {isFullscreen ? (
        <Minimize2 className="w-3.5 h-3.5 text-[#e2bc6b] shrink-0" />
      ) : (
        <Maximize2 className="w-3.5 h-3.5 text-[#e2bc6b] shrink-0" />
      )}
      <span>{label}</span>
    </button>
  );
};
