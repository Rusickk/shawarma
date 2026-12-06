import { authenticate } from '../server/auth.js';
import { withApi } from '../server/http.js';

export const GET = withApi(async (req) => {
  const user = authenticate(req);
  return Response.json({ user });
});
