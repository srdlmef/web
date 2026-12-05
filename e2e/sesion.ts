import { encode } from 'next-auth/jwt';
import { ENV } from './entorno';

export async function cookieAdmin() {
  const name = 'authjs.session-token' as const;
  const value = await encode({ token: { email: ENV.ADMIN_EMAILS }, secret: ENV.AUTH_SECRET, salt: name });
  return { name, value };
}
