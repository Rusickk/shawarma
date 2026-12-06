import { requireAdmin } from '../../../server/auth.js';
import { sql } from '../../../server/db.js';
import { HttpError, parseJsonBody, withApi } from '../../../server/http.js';

export const POST = withApi(async (req) => {
  requireAdmin(req);
  const body = await parseJsonBody<{ name?: unknown; sort?: unknown }>(req);

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 60) {
    throw new HttpError(400, 'Укажите название категории (1–60 символов)');
  }

  const sort = body.sort === undefined ? 0 : Number(body.sort);
  if (!Number.isInteger(sort)) {
    throw new HttpError(400, 'Поле sort должно быть целым числом');
  }

  try {
    const [category] = await sql`
      insert into categories (name, sort, is_hidden)
      values (${name}, ${sort}, false)
      returning id, name, sort, is_hidden as "isHidden"
    `;
    return Response.json({ category }, { status: 201 });
  } catch (err: unknown) {
    if (typeof err === 'object' && err !== null && 'code' in err && (err as { code?: string }).code === '23505') {
      throw new HttpError(409, 'Категория с таким названием уже существует');
    }
    throw err;
  }
});
