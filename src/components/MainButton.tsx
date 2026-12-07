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
    mb.show();
    return () => {
      mb.offClick(handler);
      mb.hideProgress();
      mb.hide();
    };
  }, [inTg]);

  useEffect(() => {
    const tg = getTg();
    if (!inTg || !tg) return;
    const mb = tg.MainButton;
    const isActive = !disabled && !loading;

    mb.setParams({
      text: nativeText,
      is_visible: true,
      is_active: isActive,
    });

    if (tg.platform !== 'android') return;

    // Telegram Android MainButton отстаёт на 1 событие web_app_setup_main_button,
    // а telegram-web-app.js отбрасывает повторный вызов с тем же текстом.
    // Невидимый \u200B через 60 мс гарантирует второе событие и мгновенный рендер.
    const timer = window.setTimeout(() => {
      mb.setParams({
        text: `${nativeText}\u200B`,
        is_visible: true,
        is_active: isActive,
      });
    }, 60);

    return () => window.clearTimeout(timer);
  }, [inTg, nativeText, disabled, loading]);

  useEffect(() => {
    const tg = getTg();
    if (!inTg || !tg) return;
    if (loading) {
      tg.MainButton.showProgress();
    } else {
      tg.MainButton.hideProgress();
    }
  }, [inTg, loading]);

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
