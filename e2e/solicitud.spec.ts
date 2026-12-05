import { expect, test } from '@playwright/test';
import { fmtLargo } from '../src/lib/fechas';
import { cookieAdmin } from './sesion';
import { CASA, CENTRO, dia, sembrar } from './sembrar';

const EMAIL = 'laura.e2e@example.com';

test.beforeAll(sembrar);

test('solicitar una casa, verla pendiente y aceptarla en el panel', async ({ page, context, baseURL }) => {
  await page.goto('/');
  await expect(page.locator('.ev', { hasText: 'Convivencia' })).toContainText(CASA);

  await page.getByRole('link', { name: 'Casas', exact: true }).first().click();
  await expect(page).toHaveURL(/\/casas$/);
  await page.getByRole('main').getByRole('link', { name: new RegExp(CASA) }).first().click();
  await page.getByRole('link', { name: 'Solicitar fechas' }).click();

  await page.getByRole('button', { name: 'Mes siguiente' }).click();
  await expect(page.getByRole('button', { name: `${fmtLargo(dia(10))}: ocupado` })).toBeDisabled();
  await page.getByRole('button', { name: `${fmtLargo(dia(20))}: libre` }).click();
  await page.getByRole('button', { name: `${fmtLargo(dia(21))}: libre` }).click();

  await page.getByLabel('Nombre del centro').selectOption({ label: CENTRO });
  await page.locator('.opcion', { hasText: /^Otro$/ }).click();
  await page.getByLabel('¿Qué actividad?').fill('Taller de oración');
  await page.getByLabel('Nombre y apellidos').fill('Laura Prueba');
  await page.getByLabel('Correo').fill(EMAIL);
  await page.getByRole('button', { name: 'Enviar solicitud' }).click();

  await expect(page).toHaveURL(/\/solicitud-enviada/);
  await expect(page.getByRole('heading', { name: 'Solicitud enviada' })).toBeVisible();
  await expect(page.locator('strong', { hasText: CASA })).toBeVisible();

  await page.goto('/');
  const fila = page.locator('.ev', { hasText: 'Pendiente' });
  await expect(fila).toHaveCount(1);
  await expect(fila).toContainText(CASA);
  await expect(page.locator('body')).not.toContainText(EMAIL);

  const { name, value } = await cookieAdmin();
  await context.addCookies([{ name, value, url: baseURL! }]);
  await page.goto('/panel');
  await expect(page.getByRole('heading', { name: '1 solicitud pendiente' })).toBeVisible();
  await page.getByRole('button', { name: 'Aceptar' }).click();
  await expect(page.getByText('No hay solicitudes pendientes')).toBeVisible();

  await page.goto('/');
  await expect(page.locator('.ev', { hasText: 'Pendiente' })).toHaveCount(0);
  await expect(page.locator('.ev', { hasText: 'Taller de oración' })).toContainText(CASA);
});
