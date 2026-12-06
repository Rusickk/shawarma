/// <reference types="@types/telegram-web-app" />

export type ThemeMode = 'light' | 'dark';

export interface AppUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  allows_write_to_pm?: boolean;
}

const MOCK_USER: AppUser = {
  id: 123456789,
  first_name: 'Руслан',
  username: 'ruslan_mock',
  allows_write_to_pm: true,
};

export type TgWebApp = NonNullable<Window['Telegram']>['WebApp'];

export function getTg(): TgWebApp | null {
  return window.Telegram?.WebApp ?? null;
}

export function isTelegramEnv(): boolean {
  const tg = getTg();
  return Boolean(tg && tg.initData && tg.initData.length > 0);
}

export function getInitialTheme(): ThemeMode {
  const params = new URLSearchParams(window.location.search);
  const queryTheme = params.get('theme');
  if (queryTheme === 'light' || queryTheme === 'dark') {
    return queryTheme;
  }
  const tg = getTg();
  if (isTelegramEnv() && (tg?.colorScheme === 'light' || tg?.colorScheme === 'dark')) {
    return tg.colorScheme;
  }
  const saved = localStorage.getItem('app_theme');
  if (saved === 'light' || saved === 'dark') {
    return saved;
  }
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export function applyTheme(theme: ThemeMode): void {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('app_theme', theme);
}

export function initTelegramApp(): void {
  const tg = getTg();
  applyTheme(getInitialTheme());

  if (tg) {
    tg.ready();
    tg.expand();

    if (isTelegramEnv()) {
      try {
        tg.setHeaderColor('secondary_bg_color');
        tg.setBackgroundColor('secondary_bg_color');
      } catch {
        // ignore unsupported
      }

      const isMobile = tg.platform === 'ios' || tg.platform === 'android';
      if (isMobile && tg.isVersionAtLeast('8.0') && typeof tg.requestFullscreen === 'function') {
        try {
          tg.requestFullscreen();
        } catch {
          // ignore unsupported
        }
      }

      const syncTgTheme = () => {
        if (tg.colorScheme === 'light' || tg.colorScheme === 'dark') {
          applyTheme(tg.colorScheme);
        }
      };
      tg.onEvent('themeChanged', syncTgTheme);
    }
  }
}

export const devMock: { user: { id: number; first_name: string } | null } = {
  user: null,
};

export function authHeader(): string | null {
  const tg = getTg();
  if (isTelegramEnv() && tg?.initData) {
    return `tma ${tg.initData}`;
  }
  if (import.meta.env.DEV && devMock.user) {
    return `mock ${encodeURIComponent(JSON.stringify(devMock.user))}`;
  }
  return null;
}

export function getInitData(): string {
  const tg = getTg();
  if (tg?.initData) {
    return tg.initData;
  }
  return '';
}

export function getTelegramUser(): AppUser {
  const tg = getTg();
  if (isTelegramEnv() && tg?.initDataUnsafe?.user) {
    return tg.initDataUnsafe.user;
  }
  return MOCK_USER;
}

export function hapticImpact(style: 'light' | 'medium' | 'heavy' = 'light'): void {
  try {
    getTg()?.HapticFeedback?.impactOccurred(style);
  } catch {
    // ignore outside Telegram
  }
}

export function hapticSuccess(): void {
  try {
    getTg()?.HapticFeedback?.notificationOccurred('success');
  } catch {
    // ignore outside Telegram
  }
}

export function hapticWarning(): void {
  try {
    getTg()?.HapticFeedback?.notificationOccurred('warning');
  } catch {
    // ignore outside Telegram
  }
}

export function hapticSelection(): void {
  try {
    getTg()?.HapticFeedback?.selectionChanged();
  } catch {
    // ignore outside Telegram
  }
}

export function showAppAlert(message: string): void {
  const tg = getTg();
  if (isTelegramEnv() && tg?.showAlert) {
    tg.showAlert(message);
  } else {
    window.alert(message);
  }
}

export function showAppConfirm(message: string): Promise<boolean> {
  return new Promise((resolve) => {
    const tg = getTg();
    if (isTelegramEnv() && tg?.showConfirm) {
      try {
        tg.showConfirm(message, (ok: boolean) => resolve(Boolean(ok)));
        return;
      } catch {
        // fallback below
      }
    }
    resolve(window.confirm(message));
  });
}

export function canRequestContact(): boolean {
  const tg = getTg();
  return Boolean(isTelegramEnv() && tg && tg.isVersionAtLeast('6.9'));
}

export function requestTgContact(onPhone: (phone: string) => void): void {
  const tg = getTg();
  if (!canRequestContact() || !tg) return;
  try {
    tg.requestContact((shared: boolean, res?: unknown) => {
      const phone = (res as { status?: string; responseUnsafe?: { contact?: { phone_number?: string } } })
        ?.responseUnsafe?.contact?.phone_number;
      if (shared && phone) {
        onPhone(phone);
      }
    });
  } catch {
    // ignore unsupported
  }
}

export function requestTgWriteAccess(): Promise<void> {
  return new Promise((resolve) => {
    const tg = getTg();
    if (
      !isTelegramEnv() ||
      !tg ||
      !tg.isVersionAtLeast('6.9') ||
      tg.initDataUnsafe?.user?.allows_write_to_pm
    ) {
      resolve();
      return;
    }
    try {
      tg.requestWriteAccess(() => resolve());
    } catch {
      resolve();
    }
  });
}
