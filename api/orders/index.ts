import { authenticate } from '../../server/auth.js';
import { notifyAdminsNewOrder } from '../../server/bot.js';
import { sql } from '../../server/db.js';
import { HttpError, parseJsonBody, withApi } from '../../server/http.js';
import { computeOptions } from '../../server/pricing.js';

interface CreateOrderBody {
  items?: Array<{
    itemId?: unknown;
    qty?: unknown;
    sizeId?: unknown;
    sauceIds?: unknown;
  }>;
  deliveryType?: unknown;
  address?: unknown;
  phone?: unknown;
  comment?: unknown;
}

const VALID_STATUSES = new Set([
  'new',
  'accepted',
  'cooking',
  'delivering',
  'done',
  'cancelled',
]);

export const GET = withApi(async (req) => {
  const user = authenticate(req);
  const url = new URL(req.url);
  const scope = url.searchParams.get('scope');
  const status = url.searchParams.get('status');

  let orders;
  if (scope === 'all') {
    if (!user.isAdmin) {
      throw new HttpError(403, 'Доступ только для оператора');
    }
    if (status === 'active') {
      orders = await sql`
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
        where status not in ('done', 'cancelled')
        order by created_at desc
        limit 100
      `;
    } else if (status && VALID_STATUSES.has(status)) {
      orders = await sql`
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
        where status = ${status}
        order by created_at desc
        limit 100
      `;
    } else {
      orders = await sql`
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
        order by created_at desc
        limit 50
      `;
    }
  } else {
    orders = await sql`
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
      where tg_user_id = ${user.id}
      order by created_at desc
      limit 50
    `;
  }

  if (orders.length === 0) {
    return Response.json({ orders: [] });
  }

  const orderIds = orders.map((o) => Number(o.id));
  const items = await sql`
    select
      order_id as "orderId",
      item_id as "itemId",
      name,
      options_text as "optionsText",
      price,
      qty
    from order_items
    where order_id = any(${orderIds}::int[])
    order by id asc
  `;

  const itemsByOrder = new Map<number, typeof items>();
  for (const it of items) {
    const oid = Number(it.orderId);
    const list = itemsByOrder.get(oid) ?? [];
    list.push(it);
    itemsByOrder.set(oid, list);
  }

  const result = orders.map((o) => ({
    ...o,
    tgUserId: Number(o.tgUserId),
    items: itemsByOrder.get(Number(o.id)) ?? [],
  }));

  return Response.json({ orders: result });
});

export const POST = withApi(async (req) => {
  const user = authenticate(req);
  const body = await parseJsonBody<CreateOrderBody>(req);

  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 30) {
    throw new HttpError(400, 'Корзина должна содержать от 1 до 30 позиций');
  }

  const deliveryType = body.deliveryType === 'delivery' ? 'delivery' : body.deliveryType === 'pickup' ? 'pickup' : null;
  if (!deliveryType) {
    throw new HttpError(400, 'Выберите способ получения: доставка или самовывоз');
  }

  const address = typeof body.address === 'string' ? body.address.trim() : '';
  if (deliveryType === 'delivery' && address.length < 5) {
    throw new HttpError(400, 'Укажите адрес доставки (от 5 символов)');
  }
  if (address.length > 300) {
    throw new HttpError(400, 'Адрес не должен превышать 300 символов');
  }

  const rawPhone = typeof body.phone === 'string' ? body.phone : '';
  const phone = rawPhone.replace(/[^\d+]/g, '');
  if (!/^\+?\d{10,15}$/.test(phone)) {
    throw new HttpError(400, 'Укажите корректный номер телефона (10–15 цифр)');
  }

  const comment = typeof body.comment === 'string' ? body.comment.trim() : '';
  if (comment.length > 500) {
    throw new HttpError(400, 'Комментарий не должен превышать 500 символов');
  }

  const [limits] = await sql`
    select
      count(*) filter (where status not in ('done', 'cancelled'))::int as "activeCount",
      count(*) filter (where created_at > now() - interval '15 seconds')::int as "recentCount"
    from orders
    where tg_user_id = ${user.id}
  `;
  if (Number(limits?.recentCount ?? 0) > 0) {
    throw new HttpError(429, 'Слишком частые заказы — подождите 15 секунд');
  }
  if (Number(limits?.activeCount ?? 0) >= 5) {
    throw new HttpError(429, 'У вас уже есть 5 активных заказов. Дождитесь их выполнения');
  }

  const parsedItems = body.items.map((it) => {
    const itemId = Number(it.itemId);
    const qty = Number(it.qty);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      throw new HttpError(400, 'Некорректный ID блюда');
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
      throw new HttpError(400, 'Количество должно быть от 1 до 50');
    }
    const sizeId = typeof it.sizeId === 'string' ? it.sizeId : 'std';
    const sauceIds = Array.isArray(it.sauceIds)
      ? it.sauceIds.filter((s): s is string => typeof s === 'string')
      : [];
    return { itemId, qty, sizeId, sauceIds };
  });

  const uniqueIds = Array.from(new Set(parsedItems.map((i) => i.itemId)));
  const dbItems = await sql`
    select
      i.id,
      i.slug,
      i.name,
      i.price,
      i.is_available as "isAvailable",
      i.is_hidden as "isHidden",
      c.name as "categoryName",
      c.is_hidden as "categoryHidden"
    from menu_items i
    join categories c on c.id = i.category_id
    where i.id = any(${uniqueIds}::int[])
  `;

  const byId = new Map(dbItems.map((row) => [Number(row.id), row]));
  const unavailableNames: string[] = [];

  const itemIds: number[] = [];
  const names: string[] = [];
  const optionsTexts: string[] = [];
  const prices: number[] = [];
  const qtys: number[] = [];
  let total = 0;

  for (const entry of parsedItems) {
    const dbItem = byId.get(entry.itemId);
    if (!dbItem || dbItem.isHidden || dbItem.categoryHidden) {
      throw new HttpError(409, 'Одно из блюд в корзине больше не доступно');
    }
    if (!dbItem.isAvailable) {
      unavailableNames.push(String(dbItem.name));
      continue;
    }

    const { extraPrice, optionsText } = computeOptions({
      categoryName: String(dbItem.categoryName),
      slug: dbItem.slug ? String(dbItem.slug) : null,
      sizeId: entry.sizeId,
      sauceIds: entry.sauceIds,
    });

    const unitPrice = Number(dbItem.price) + extraPrice;
    total += unitPrice * entry.qty;

    itemIds.push(entry.itemId);
    names.push(String(dbItem.name));
    optionsTexts.push(optionsText);
    prices.push(unitPrice);
    qtys.push(entry.qty);
  }

  if (unavailableNames.length > 0) {
    throw new HttpError(
      409,
      `Закончились позиции: ${Array.from(new Set(unavailableNames)).join(', ')}`
    );
  }

  const finalAddress = deliveryType === 'delivery' ? address : '';

  const [created] = await sql`
    with new_order as (
      insert into orders (
        tg_user_id,
        customer_name,
        phone,
        delivery_type,
        address,
        comment,
        status,
        total
      )
      values (
        ${user.id},
        ${user.firstName},
        ${phone},
        ${deliveryType},
        ${finalAddress},
        ${comment},
        'new',
        ${total}
      )
      returning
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
    ),
    inserted_items as (
      insert into order_items (order_id, item_id, name, options_text, price, qty)
      select
        (select id from new_order),
        u.item_id,
        u.name,
        u.options_text,
        u.price,
        u.qty
      from unnest(
        ${itemIds}::int[],
        ${names}::text[],
        ${optionsTexts}::text[],
        ${prices}::int[],
        ${qtys}::int[]
      ) as u(item_id, name, options_text, price, qty)
      returning order_id as "orderId", item_id as "itemId", name, options_text as "optionsText", price, qty
    )
    select
      o.*,
      (select coalesce(json_agg(i), '[]'::json) from inserted_items i) as items
    from new_order o
  `;

  await notifyAdminsNewOrder({
    orderId: Number(created.id),
    customerName: user.firstName,
    phone,
    deliveryType,
    address: finalAddress,
    comment,
    total,
    items: names.map((name, idx) => ({
      name,
      optionsText: optionsTexts[idx] ?? '',
      qty: qtys[idx] ?? 1,
    })),
  });

  return Response.json(
    {
      order: {
        ...created,
        tgUserId: Number(created.tgUserId),
      },
    },
    { status: 201 }
  );
});
