import { put } from '@vercel/blob';
import { requireAdmin } from '../../server/auth.js';
import { HttpError, withApi } from '../../server/http.js';

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

const MAX_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB

function sanitizeFilename(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'dish.webp';
}

export const POST = withApi(async (req) => {
  requireAdmin(req);

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new HttpError(
      503,
      'Хранилище Vercel Blob не подключено (нет BLOB_READ_WRITE_TOKEN)'
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    throw new HttpError(400, 'Ожидался multipart/form-data с файлом');
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    throw new HttpError(400, 'Файл не передан');
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    throw new HttpError(400, 'Поддерживаются только JPG, PNG, WebP и AVIF');
  }

  if (file.size <= 0 || file.size > MAX_SIZE_BYTES) {
    throw new HttpError(400, 'Размер фото должен быть до 4 МБ');
  }

  const safeName = sanitizeFilename(file.name);
  const blob = await put(`menu/${Date.now()}-${safeName}`, file, {
    access: 'public',
    contentType: file.type,
  });

  return Response.json({ url: blob.url }, { status: 201 });
});
