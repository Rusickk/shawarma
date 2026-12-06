import { authenticate } from '../server/auth.js';
import { sql } from '../server/db.js';
import { withApi } from '../server/http.js';

export const GET = withApi(async (req) => {
  const user = authenticate(req);
  const url = new URL(req.url);
  const includeHidden = url.searchParams.get('all') === '1' && user.isAdmin;

  const categories = includeHidden
    ? await sql`
        select id, name, sort, is_hidden as "isHidden"
        from categories
        order by sort asc, id asc
      `
    : await sql`
        select id, name, sort, is_hidden as "isHidden"
        from categories
        where is_hidden = false
        order by sort asc, id asc
      `;

  const items = includeHidden
    ? await sql`
        select
          i.id,
          i.slug,
          i.category_id as "categoryId",
          c.name as "categoryName",
          i.name,
          i.description,
          i.photo_url as "photoUrl",
          i.price,
          i.is_available as "isAvailable",
          i.is_hidden as "isHidden",
          i.sort
        from menu_items i
        join categories c on c.id = i.category_id
        order by c.sort asc, i.sort asc, i.id asc
      `
    : await sql`
        select
          i.id,
          i.slug,
          i.category_id as "categoryId",
          c.name as "categoryName",
          i.name,
          i.description,
          i.photo_url as "photoUrl",
          i.price,
          i.is_available as "isAvailable",
          i.is_hidden as "isHidden",
          i.sort
        from menu_items i
        join categories c on c.id = i.category_id
        where i.is_hidden = false and c.is_hidden = false
        order by c.sort asc, i.sort asc, i.id asc
      `;

  return Response.json({ categories, items });
});
