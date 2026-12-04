export const PUERTO = 3100;
export const ENV = {
  DATABASE_URL: 'postgres://sr:sr@localhost:5433/sr_test',
  MAIL_TRANSPORT: 'fake',
  ADMIN_EMAILS: 'srdlmef@gmail.com',
  AUTH_SECRET: 'e2e-secret',
  AUTH_TRUST_HOST: 'true',
  APP_URL: `http://localhost:${PUERTO}`,
};
