import { parse, validate } from '@tma.js/init-data-node';
import { HttpError } from './http.js';

export interface AuthUser {
  id: number;
  firstName: string;
  isAdmin: boolean;
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

function getAdminIds(): Set<number> {
  const raw = process.env.ADMIN_IDS ?? '';
  const ids = raw
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n > 0);
  return new Set(ids);
}

export function mockAuthAllowed(req: Request): boolean {
  const vercelEnv = process.env.VERCEL_ENV ?? 'development';
  const hostname = new URL(req.url).hostname;
  return (
    process.env.ALLOW_MOCK_AUTH === '1' &&
    vercelEnv === 'development' &&
    LOCAL_HOSTS.has(hostname)
  );
}

export function authenticate(req: Request): AuthUser {
  const header = req.headers.get('authorization')?.trim();
  if (!header) {
    throw new HttpError(401, 'Нет авторизации');
  }

  const spaceIdx = header.indexOf(' ');
  if (spaceIdx === -1) {
    throw new HttpError(401, 'Неверный формат заголовка авторизации');
  }

  const scheme = header.slice(0, spaceIdx).toLowerCase();
  const payload = header.slice(spaceIdx + 1).trim();
  const adminIds = getAdminIds();

  if (scheme === 'tma') {
    const botToken = process.env.BOT_TOKEN;
    if (!botToken) {
      console.error('BOT_TOKEN is not configured');
      throw new HttpError(500, 'Сервер не настроен');
    }

    try {
      validate(payload, botToken, { expiresIn: 86400 });
    } catch {
      throw new HttpError(401, 'Сессия устарела — закройте и откройте приложение заново');
    }

    const parsed = parse(payload);
    const tgUser = parsed.user;
    if (!tgUser?.id) {
      throw new HttpError(401, 'Не удалось определить пользователя Telegram');
    }

    return {
      id: tgUser.id,
      firstName: tgUser.first_name || 'Клиент',
      isAdmin: adminIds.has(tgUser.id),
    };
  }

  if (scheme === 'mock' && mockAuthAllowed(req)) {
    try {
      const decoded = payload.startsWith('%7B') ? decodeURIComponent(payload) : payload;
      const mockUser = JSON.parse(decoded) as { id?: unknown; first_name?: unknown };
      const id = Number(mockUser.id);
      if (!Number.isInteger(id) || id <= 0) {
        throw new Error('Invalid mock user id');
      }
      const firstName =
        typeof mockUser.first_name === 'string' && mockUser.first_name.trim()
          ? mockUser.first_name.trim()
          : 'Тест';
      return {
        id,
        firstName,
        isAdmin: adminIds.has(id),
      };
    } catch {
      throw new HttpError(401, 'Некорректные данные мок-авторизации');
    }
  }

  throw new HttpError(401, 'Нет авторизации');
}

export function requireAdmin(req: Request): AuthUser {
  const user = authenticate(req);
  if (!user.isAdmin) {
    throw new HttpError(403, 'Доступ только для оператора');
  }
  return user;
}
