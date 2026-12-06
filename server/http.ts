export class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function withApi(handler: (req: Request) => Promise<Response>) {
  return async (req: Request): Promise<Response> => {
    try {
      return await handler(req);
    } catch (err) {
      if (err instanceof HttpError) {
        return Response.json({ error: err.message }, { status: err.status });
      }
      console.error('[API Error]', err);
      return Response.json({ error: 'Что-то пошло не так' }, { status: 500 });
    }
  };
}

export async function parseJsonBody<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, 'Некорректный JSON в теле запроса');
  }
}

export function parsePositiveIntId(req: Request, paramName = 'id'): number {
  const url = new URL(req.url);
  const raw = url.searchParams.get(paramName) ?? url.pathname.split('/').pop();
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, 'Некорректный идентификатор');
  }
  return id;
}
