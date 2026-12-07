import { authenticate } from '../../server/auth.js';
import { notifyAdminsOrderCancelled, notifyOrderStatus } from '../../server/bot.js';
import { sql } from '../../server/db.js';
import { HttpError, parseJsonBody, parsePositiveIntId, withApi } from '../../server/http.js';

const VALID_STATUSES = new Set([
  'new',
  'accepted',
  'cooking',
  'delivering',
  'done',
  'cancelled',
]);

async function loadOrderWithItems(orderId: number) {
  const [order] = await sql`
    select
      id,
      tg_user_id as "tgUserId",
      customer_name as "customerName",
      phone,
      delivery_type as "deliveryType",
      address,
      comment,
      status,
      total,
      notify_error as "notifyError",
      created_at as "createdAt",
      updated_at as "updatedAt"
    from orders
    where id = ${orderId}
  `;

  if (!order) return null;

  const items = await sql`
    select
      order_id as "orderId",
      item_id as "itemId",
      name,
      options_text as "optionsText",
      price,
      qty
    from order_items
    where order_id = ${orderId}
    order by id asc
  `;

  return {
    ...order,
    tgUserId: Number(order.tgUserId),
    customerName: String(order.customerName ?? ''),
    phone: String(order.phone ?? ''),
    total: Number(order.total ?? 0),
    status: String(order.status),
    deliveryType: String(order.deliveryType),
    items,
  };
}

export const GET = withApi(async (req) => {
  const user = authenticate(req);
  const orderId = parsePositiveIntId(req);

  const order = await loadOrderWithItems(orderId);
  if (!order) {
    throw new HttpError(404, 'Заказ не найден');
  }

  if (!user.isAdmin && order.tgUserId !== user.id) {
    throw new HttpError(404, 'Заказ не найден');
  }

  return Response.json({ order });
});

export const PATCH = withApi(async (req) => {
  const user = authenticate(req);
  const orderId = parsePositiveIntId(req);
  const body = await parseJsonBody<{ status?: unknown }>(req);

  const nextStatus = typeof body.status === 'string' ? body.status : '';
  if (!VALID_STATUSES.has(nextStatus)) {
    throw new HttpError(400, 'Недопустимый статус заказа');
  }

  const existing = await loadOrderWithItems(orderId);
  if (!existing) {
    throw new HttpError(404, 'Заказ не найден');
  }

  if (!user.isAdmin) {
    if (existing.tgUserId !== user.id) {
      throw new HttpError(404, 'Заказ не найден');
    }
    if (nextStatus !== 'cancelled') {
      throw new HttpError(403, 'Клиент может только отменить заказ');
    }
    if (existing.status !== 'new') {
      throw new HttpError(409, 'Отменить можно только новый заказ');
    }
  } else {
    if (existing.status === 'done' || existing.status === 'cancelled') {
      throw new HttpError(409, 'Закрытый заказ нельзя изменить');
    }
  }

  await sql`
    update orders
    set status = ${nextStatus}, updated_at = now()
    where id = ${orderId}
  `;

  let notifyError: string | null = null;
  if (user.isAdmin) {
    notifyError = await notifyOrderStatus({
      tgUserId: existing.tgUserId,
      orderId,
      status: nextStatus,
      deliveryType: String(existing.deliveryType),
    });

    await sql`
      update orders
      set notify_error = ${notifyError}
      where id = ${orderId}
    `;
  } else if (nextStatus === 'cancelled') {
    await notifyAdminsOrderCancelled({
      orderId,
      customerName: String(existing.customerName),
      phone: String(existing.phone),
      total: Number(existing.total),
    });
  }

  const updated = await loadOrderWithItems(orderId);
  return Response.json({ order: updated });
});
