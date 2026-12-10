import { requireAdmin } from '../../../server/auth.js';
import { sql } from '../../../server/db.js';
import { HttpError, parseJsonBody, parsePositiveIntId, withApi } from '../../../server/http.js';

interface UpdateItemBody {
  categoryId?: unknown;
  name?: unknown;
  description?: unknown;
  photoUrl?: unknown;
  price?: unknown;
  isAvailable?: unknown;
  isHidden?: unknown;
  sort?: unknown;
}

function validatePhotoUrl(raw: unknown): string {
  if (raw === undefined || raw === null || raw === '') return '';
  if (typeof raw !== 'string') {
    throw new HttpError(400, 'Некорректная ссылка на фото');
  }
  const trimmed = raw.trim();
  if (trimmed === '') return '';
  if (!/^(https:\/\/|\/images\/)/i.test(trimmed)) {
    throw new HttpError(400, 'Ссылка на фото должна начинаться с https:// или /images/');
  }
  return trimmed;
}

export const PATCH = withApi(async (req) => {
  requireAdmin(req);
  const id = parsePositiveIntId(req);
  const body = await parseJsonBody<UpdateItemBody>(req);

  const [existing] = await sql`
    select
      id,
      slug,
      category_id as "categoryId",
      name,
      description,
      photo_url as "photoUrl",
      price,
      is_available as "isAvailable",
      is_hidden as "isHidden",
      sort
    from menu_items
    where id = ${id}
  `;

  if (!existing) {
    throw new HttpError(404, 'Блюдо не найдено');
  }

  const categoryId =
    body.categoryId === undefined ? Number(existing.categoryId) : Number(body.categoryId);
  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    throw new HttpError(400, 'Некорректная категория');
  }

  const name =
    body.name === undefined
      ? String(existing.name)
      : typeof body.name === 'string'
        ? body.name.trim()
        : '';
  if (!name || name.length > 100) {
    throw new HttpError(400, 'Укажите название блюда (1–100 символов)');
  }

  const price = body.price === undefined ? Number(existing.price) : Number(body.price);
  if (!Number.isInteger(price) || price < 0) {
    throw new HttpError(400, 'Цена должна быть целым неотрицательным числом');
  }

  const description =
    body.description === undefined
      ? String(existing.description)
      : typeof body.description === 'string'
        ? body.description.trim()
        : '';

  const photoUrl =
    body.photoUrl === undefined ? String(existing.photoUrl) : validatePhotoUrl(body.photoUrl);

  const isAvailable =
    body.isAvailable === undefined ? Boolean(existing.isAvailable) : Boolean(body.isAvailable);

  const isHidden =
    body.isHidden === undefined ? Boolean(existing.isHidden) : Boolean(body.isHidden);

  const sort = body.sort === undefined ? Number(existing.sort) : Number(body.sort);
  if (!Number.isInteger(sort)) {
    throw new HttpError(400, 'Поле sort должно быть целым числом');
  }

  const [cat] = await sql`select id, name from categories where id = ${categoryId}`;
  if (!cat) {
    throw new HttpError(400, 'Указанная категория не найдена');
  }

  const [item] = await sql`
    update menu_items
    set
      category_id = ${categoryId},
      name = ${name},
      description = ${description},
      photo_url = ${photoUrl},
      price = ${price},
      is_available = ${isAvailable},
      is_hidden = ${isHidden},
      sort = ${sort}
    where id = ${id}
    returning
      id,
      slug,
      category_id as "categoryId",
      name,
      description,
      photo_url as "photoUrl",
      price,
      is_available as "isAvailable",
      is_hidden as "isHidden",
      sort
  `;

  return Response.json({
    item: {
      ...item,
      categoryName: String(cat.name),
    },
  });
});
