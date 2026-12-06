import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { getTg, isTelegramEnv } from '../lib/telegram';

export function useBackButton(fallbackTo?: string) {
  const navigate = useNavigate();
  const inTg = isTelegramEnv();

  useEffect(() => {
    const tg = getTg();
    if (!inTg || !tg) return;
    const handleBack = () => {
      if (fallbackTo) {
        navigate(fallbackTo);
      } else {
        navigate(-1);
      }
    };
    tg.BackButton.show();
    tg.BackButton.onClick(handleBack);
    return () => {
      tg.BackButton.offClick(handleBack);
      tg.BackButton.hide();
    };
  }, [inTg, navigate, fallbackTo]);

  return {
    showBrowserBack: !inTg,
    goBack: () => (fallbackTo ? navigate(fallbackTo) : navigate(-1)),
  };
}
