import { sendWelcomeMessage } from '../server/bot.js';

interface TelegramUpdate {
  message?: {
    text?: string;
    chat?: { id?: number };
  };
}

export async function POST(req: Request): Promise<Response> {
  const expectedSecret = process.env.BOT_WEBHOOK_SECRET;
  if (expectedSecret) {
    const headerSecret = req.headers.get('x-telegram-bot-api-secret-token');
    if (headerSecret !== expectedSecret) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }
  }

  let update: TelegramUpdate;
  try {
    update = (await req.json()) as TelegramUpdate;
  } catch {
    return Response.json({ ok: true });
  }

  const text = update.message?.text?.trim() ?? '';
  const chatId = update.message?.chat?.id;

  if (chatId && text.startsWith('/start')) {
    await sendWelcomeMessage(chatId);
  }

  return Response.json({ ok: true });
}
