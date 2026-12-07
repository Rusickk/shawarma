function getAppBaseUrl(): string {
  if (process.env.APP_URL) {
    return process.env.APP_URL.replace(/\/+$/, '');
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return 'https://shawarma-self.vercel.app';
}

function getStatusContent(
  status: string,
  deliveryType: string,
  orderId: number
): { banner: string | null; caption: string } {
  switch (status) {
    case 'accepted':
      return {
        banner: 'accepted.png',
        caption: `Заказ <b>№${orderId}</b> принят! Оператор передал его на кухню — скоро начнём готовить.`,
      };
    case 'cooking':
      return {
        banner: 'cooking.png',
        caption: `Заказ <b>№${orderId}</b> уже на гриле 🔥 Готовим свежую и горячую — сообщим, как только будет готово.`,
      };
    case 'delivering':
      return deliveryType === 'pickup'
        ? {
            banner: 'pickup.png',
            caption: `Заказ <b>№${orderId}</b> горячий и ждёт тебя на выдаче 🛍 Приятного аппетита!`,
          }
        : {
            banner: 'delivering.png',
            caption: `Курьер уже забрал заказ <b>№${orderId}</b> и едет к тебе 🛵 Держи телефон рядом!`,
          };
    case 'done':
      return {
        banner: 'done.png',
        caption: `Заказ <b>№${orderId}</b> выполнен ✅ Спасибо, что выбрал нас! Будем рады видеть тебя снова.`,
      };
    case 'cancelled':
      return {
        banner: 'cancelled.png',
        caption: `Заказ <b>№${orderId}</b> был отменён. Если передумаешь — мы всегда на связи в меню!`,
      };
    default:
      return {
        banner: null,
        caption: `Заказ <b>№${orderId}</b>: статус обновлён.`,
      };
  }
}

export async function notifyOrderStatus(params: {
  tgUserId: number;
  orderId: number;
  status: string;
  deliveryType: string;
}): Promise<string | null> {
  const token = process.env.BOT_TOKEN;
  if (!token) {
    return 'BOT_TOKEN не задан на сервере';
  }

  const baseUrl = getAppBaseUrl();
  const { banner, caption } = getStatusContent(
    params.status,
    params.deliveryType,
    params.orderId
  );

  const replyMarkup = {
    inline_keyboard: [
      [
        {
          text: `Открыть заказ №${params.orderId}`,
          web_app: { url: `${baseUrl}/orders/${params.orderId}` },
        },
      ],
    ],
  };

  try {
    if (banner) {
      const photoRes = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          chat_id: params.tgUserId,
          photo: `${baseUrl}/banners/${banner}`,
          caption,
          parse_mode: 'HTML',
          reply_markup: replyMarkup,
        }),
        signal: AbortSignal.timeout(5000),
      });

      if (photoRes.ok) {
        return null;
      }

      const photoErr = (await photoRes.json().catch(() => null)) as { description?: string } | null;
      // Fallback to text message if Telegram couldn't fetch the banner
      if (photoRes.status === 400 && photoErr?.description?.toLowerCase().includes('photo')) {
        const textRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            chat_id: params.tgUserId,
            text: caption,
            parse_mode: 'HTML',
            reply_markup: replyMarkup,
          }),
          signal: AbortSignal.timeout(5000),
        });
        if (textRes.ok) return null;
        const textErr = (await textRes.json().catch(() => null)) as { description?: string } | null;
        return textErr?.description || `Telegram API HTTP ${textRes.status}`;
      }

      return photoErr?.description || `Telegram API HTTP ${photoRes.status}`;
    }

    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        chat_id: params.tgUserId,
        text: caption,
        parse_mode: 'HTML',
        reply_markup: replyMarkup,
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { description?: string } | null;
      return body?.description || `Telegram API HTTP ${res.status}`;
    }
    return null;
  } catch (err) {
    return err instanceof Error ? err.message : 'Ошибка отправки уведомления';
  }
}

export async function sendWelcomeMessage(chatId: number): Promise<void> {
  const token = process.env.BOT_TOKEN;
  if (!token) return;

  const baseUrl = getAppBaseUrl();
  const caption =
    'Добро пожаловать! 🌯\nВыбирай сочную шаверму и напитки в пару кликов, а я буду присылать статус прямо сюда.';

  const replyMarkup = {
    inline_keyboard: [
      [
        {
          text: 'Открыть меню',
          web_app: { url: baseUrl },
        },
      ],
    ],
  };

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        photo: `${baseUrl}/banners/start.png?v=2`,
        caption,
        parse_mode: 'HTML',
        reply_markup: replyMarkup,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      console.error('[Welcome sendPhoto failed]', res.status, errBody);
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: caption,
          parse_mode: 'HTML',
          reply_markup: replyMarkup,
        }),
        signal: AbortSignal.timeout(5000),
      });
    }
  } catch (err) {
    console.error('[Welcome sendPhoto error]', err);
  }
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function getAdminIds(): number[] {
  const rawAdmins = process.env.ADMIN_IDS ?? '';
  if (!rawAdmins) return [];
  return rawAdmins
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n > 0);
}

export async function notifyAdminsNewOrder(params: {
  orderId: number;
  customerName: string;
  phone: string;
  deliveryType: string;
  address: string;
  comment: string;
  total: number;
  items: Array<{ name: string; optionsText: string; qty: number }>;
}): Promise<void> {
  const token = process.env.BOT_TOKEN;
  const adminIds = getAdminIds();
  if (!token || adminIds.length === 0) return;

  const baseUrl = getAppBaseUrl();
  const itemsText = params.items
    .map(
      (i) =>
        `• ${escapeHtml(i.name)}${i.optionsText ? ` (${escapeHtml(i.optionsText)})` : ''} ×${i.qty}`
    )
    .join('\n');

  const deliveryLine =
    params.deliveryType === 'pickup'
      ? '🛍 Самовывоз'
      : `🛵 Доставка: ${escapeHtml(params.address)}`;

  const lines = [
    `🔔 <b>Новый заказ №${params.orderId}</b>`,
    '',
    itemsText,
    '',
    `💰 Итого: <b>${params.total} руб. ПМР</b>`,
    `👤 ${escapeHtml(params.customerName)} · ${escapeHtml(params.phone)}`,
    deliveryLine,
  ];
  if (params.comment) {
    lines.push(`💬 ${escapeHtml(params.comment)}`);
  }

  const replyMarkup = {
    inline_keyboard: [
      [
        {
          text: 'Открыть панель оператора',
          web_app: { url: `${baseUrl}/admin` },
        },
      ],
    ],
  };

  await Promise.allSettled(
    adminIds.map((chatId) =>
      fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: lines.join('\n'),
          parse_mode: 'HTML',
          reply_markup: replyMarkup,
        }),
        signal: AbortSignal.timeout(4000),
      })
    )
  );
}

export async function notifyAdminsOrderCancelled(params: {
  orderId: number;
  customerName: string;
  phone: string;
  total: number;
}): Promise<void> {
  const token = process.env.BOT_TOKEN;
  const adminIds = getAdminIds();
  if (!token || adminIds.length === 0) return;

  const baseUrl = getAppBaseUrl();
  const text = [
    `❌ <b>Заказ №${params.orderId} отменён клиентом</b>`,
    '',
    `👤 ${escapeHtml(params.customerName)} · ${escapeHtml(params.phone)}`,
    `💰 Сумма: <b>${params.total} руб. ПМР</b>`,
  ].join('\n');

  const replyMarkup = {
    inline_keyboard: [
      [
        {
          text: 'Открыть панель оператора',
          web_app: { url: `${baseUrl}/admin` },
        },
      ],
    ],
  };

  await Promise.allSettled(
    adminIds.map((chatId) =>
      fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: 'HTML',
          reply_markup: replyMarkup,
        }),
        signal: AbortSignal.timeout(4000),
      })
    )
  );
}
