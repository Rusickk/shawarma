import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { getTg, isTelegramEnv } from '../lib/telegram';

interface MainButtonProps {
  nativeText: string;
  children?: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
}

export function MainButton({
  nativeText,
  children,
  onClick,
  disabled = false,
  loading = false,
}: MainButtonProps) {
  const inTg = isTelegramEnv();
  const cbRef = useRef(onClick);
  cbRef.current = onClick;

  useEffect(() => {
    const tg = getTg();
    if (!inTg || !tg) return;
    const mb = tg.MainButton;
    const handler = () => cbRef.current();
    mb.onClick(handler);
    return () => {
      mb.offClick(handler);
      mb.hideProgress();
      mb.hide();
    };
  }, [inTg]);

  useEffect(() => {
    const tg = getTg();
    if (!inTg || !tg) return;
    const accentColor =
      getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#8c4a27';
    tg.MainButton.setParams({
      text: nativeText,
      is_visible: true,
      is_active: !disabled && !loading,
      color: accentColor,
      text_color: '#fffcf8',
    });
    if (loading) {
      tg.MainButton.showProgress();
    } else {
      tg.MainButton.hideProgress();
    }
  }, [inTg, nativeText, disabled, loading]);

  if (inTg) {
    return null;
  }

  return createPortal(
    <div className="tg-btn-wrap">
      <button
        type="button"
        className="tg-btn"
        onClick={onClick}
        disabled={disabled || loading}
      >
        {loading ? 'Отправка…' : children ?? nativeText}
      </button>
    </div>,
    document.body
  );
}
