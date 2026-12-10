import { requireAdmin } from '../../../server/auth.js';
import { sql } from '../../../server/db.js';
import { HttpError, parseJsonBody, withApi } from '../../../server/http.js';

interface CreateItemBody {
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

export const POST = withApi(async (req) => {
  requireAdmin(req);
  const body = await parseJsonBody<CreateItemBody>(req);

  const categoryId = Number(body.categoryId);
  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    throw new HttpError(400, 'Выберите категорию');
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 100) {
    throw new HttpError(400, 'Укажите название блюда (1–100 символов)');
  }

  const price = Number(body.price);
  if (!Number.isInteger(price) || price < 0) {
    throw new HttpError(400, 'Цена должна быть целым неотрицательным числом');
  }

  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const photoUrl = validatePhotoUrl(body.photoUrl);
  const isAvailable = body.isAvailable === undefined ? true : Boolean(body.isAvailable);
  const isHidden = body.isHidden === undefined ? false : Boolean(body.isHidden);
  const sort = body.sort === undefined ? 0 : Number(body.sort);
  if (!Number.isInteger(sort)) {
    throw new HttpError(400, 'Поле sort должно быть целым числом');
  }

  const [cat] = await sql`select id, name from categories where id = ${categoryId}`;
  if (!cat) {
    throw new HttpError(400, 'Указанная категория не найдена');
  }

  const [item] = await sql`
    insert into menu_items (
      category_id, name, description, photo_url, price, is_available, is_hidden, sort
    )
    values (
      ${categoryId}, ${name}, ${description}, ${photoUrl}, ${price}, ${isAvailable}, ${isHidden}, ${sort}
    )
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

  return Response.json(
    {
      item: {
        ...item,
        categoryName: String(cat.name),
      },
    },
    { status: 201 }
  );
});
