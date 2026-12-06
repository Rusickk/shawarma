import { requireAdmin } from '../../../server/auth.js';
import { sql } from '../../../server/db.js';
import { HttpError, parseJsonBody, parsePositiveIntId, withApi } from '../../../server/http.js';

export const PATCH = withApi(async (req) => {
  requireAdmin(req);
  const id = parsePositiveIntId(req);
  const body = await parseJsonBody<{ name?: unknown; sort?: unknown; isHidden?: unknown }>(req);

  const [existing] = await sql`
    select id, name, sort, is_hidden as "isHidden"
    from categories
    where id = ${id}
  `;
  if (!existing) {
    throw new HttpError(404, 'Категория не найдена');
  }

  const name = body.name === undefined ? String(existing.name) : typeof body.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 60) {
    throw new HttpError(400, 'Укажите корректное название категории');
  }

  const sort = body.sort === undefined ? Number(existing.sort) : Number(body.sort);
  if (!Number.isInteger(sort)) {
    throw new HttpError(400, 'Поле sort должно быть целым числом');
  }

  const isHidden =
    body.isHidden === undefined ? Boolean(existing.isHidden) : Boolean(body.isHidden);

  try {
    const [category] = await sql`
      update categories
      set name = ${name}, sort = ${sort}, is_hidden = ${isHidden}
      where id = ${id}
      returning id, name, sort, is_hidden as "isHidden"
    `;
    return Response.json({ category });
  } catch (err: unknown) {
    if (typeof err === 'object' && err !== null && 'code' in err && (err as { code?: string }).code === '23505') {
      throw new HttpError(409, 'Категория с таким названием уже существует');
    }
    throw err;
  }
});
