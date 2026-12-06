const STATUS_TEXT: Record<string, (deliveryType: string) => string> = {
  new: () => 'новый',
  accepted: () => 'принят',
  cooking: () => 'готовится',
  delivering: (dt) => (dt === 'pickup' ? 'готов к выдаче' : 'в пути'),
  done: (dt) => (dt === 'pickup' ? 'выдан' : 'доставлен'),
  cancelled: () => 'отменён',
};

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

  const labelFn = STATUS_TEXT[params.status];
  const statusLabel = labelFn ? labelFn(params.deliveryType) : params.status;
  const text = `Заказ №${params.orderId}: ${statusLabel}`;

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        chat_id: params.tgUserId,
        text,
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
