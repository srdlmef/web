import { expect, test } from '@playwright/test';
import { fmtLargo } from '../src/lib/fechas';
import { cookieAdmin } from './sesion';
import { CASA, dia, sembrar } from './sembrar';

test.beforeAll(sembrar);

test('cerrar días en el panel los deja como no disponibles en la web', async ({ page, context, baseURL }) => {
  const { name, value } = await cookieAdmin();
  await context.addCookies([{ name, value, url: baseURL! }]);
  await page.goto('/panel/casas');
  await page.getByRole('link', { name: 'Disponibilidad' }).click();
  await expect(page.getByRole('heading', { name: `Disponibilidad · ${CASA}` })).toBeVisible();

  await page.getByRole('button', { name: 'Mes siguiente' }).click();
  await page.getByRole('button', { name: `${fmtLargo(dia(15))}: disponible` }).click();
  await expect(page.getByRole('button', { name: `${fmtLargo(dia(15))}: no disponible` })).toHaveAttribute('aria-pressed', 'false');

  await page.getByLabel('Acción').selectOption('cerrar');
  await page.getByLabel('Qué días').selectOption('todos');
  await page.getByLabel('Desde').fill(dia(22));
  await page.getByLabel('Hasta').fill(dia(23));
  await page.getByRole('button', { name: 'Aplicar' }).click();
  await expect(page.getByText('3 cambios sin guardar')).toBeVisible();
  page.once('dialog', (d) => d.dismiss());
  await page.getByRole('link', { name: '‹ Casas' }).click();
  await expect(page).toHaveURL(/\/disponibilidad$/);
  await expect(page.getByText('3 cambios sin guardar')).toBeVisible();
  await page.screenshot({ path: 'test-results/disponibilidad-movil.png', fullPage: true });
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByText('Sin cambios')).toBeVisible();

  await page.goto(`/casas/casa-e2e/solicitar`);
  await page.getByRole('button', { name: 'Mes siguiente' }).click();
  for (const n of [15, 22, 23]) await expect(page.getByRole('button', { name: `${fmtLargo(dia(n))}: no disponible` })).toBeDisabled();
  await expect(page.getByRole('button', { name: `${fmtLargo(dia(16))}: libre` })).toBeEnabled();
});
