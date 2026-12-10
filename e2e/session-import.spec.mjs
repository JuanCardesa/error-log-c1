import { expect, test } from '@playwright/test';
import { getMessages } from '../src/lib/i18n';
import { parseImportedBatch } from '../src/lib/import/errors';
import { createDb } from '../src/lib/db/client';
import { countSessions, getSession, listErrors } from '../src/lib/db/repo';
import { E2E_DB } from './globalSetup';

const session = { date: '2026-09-15', kind: 'DRILL', paper: null, part: null, source: 'LIBRO', sourceRef: 'Importación sobre e2e', itemsTotal: 8, itemsCorrect: 6, timed: false };
const row = { prompt: 'They called ___ the meeting.', myAnswer: 'of', correctAnswer: 'off', category: 'PHRASAL_VERB', ruleNote: 'Call off significa cancelar una actividad.' };
function withDb(read) { const db = createDb(E2E_DB); try { return read(db); } finally { db.$client.close(); } }

const workspace = (page) => page.getByRole('region', { name: 'Revisar importación' });
const headerEditor = (page) => page.getByRole('region', { name: 'Datos de la sesión nueva' });

async function preview(page, envelope) {
  await page.goto('/registrar');
  await page.getByLabel('Pegar correcciones').fill(typeof envelope === 'string' ? envelope : JSON.stringify(envelope));
  await page.getByRole('button', { name: 'Revisar importación' }).click();
}

async function pickCategory(page, text) {
  const category = workspace(page).getByRole('combobox', { name: 'Categoría' });
  await category.click();
  await category.fill(text);
  await page.keyboard.press('Enter');
}

/**
 * Una tanda tal como la genera un capturador externo: cabecera de sesión sin duración y
 * un error cuya solución, categoría y regla quedan por completar en la revisión.
 */
const capturedBatch = {
  session: { date: '2026-09-15', kind: 'DRILL', paper: null, part: null, source: 'LIBRO', sourceRef: 'Libro · págs. 6-7 · actividades 1-2', itemsTotal: 4, itemsCorrect: 3, timed: false },
  errors: [{ itemRef: '3', prompt: 'She paid me a ___ on my essay.', myAnswer: 'visit', correctAnswer: '', category: '', ruleNote: '', subcategory: '' }],
};

test('una tanda con cabecera y campos pendientes: vista previa editable y sesión atómica', async ({ page }) => {
  const json = JSON.stringify(capturedBatch);
  const parsed = parseImportedBatch(json, getMessages('es'));
  expect(parsed.session).toMatchObject({ itemsTotal: 4, itemsCorrect: 3, sourceRef: 'Libro · págs. 6-7 · actividades 1-2' });
  expect(parsed.errors).toHaveLength(1);
  expect(parsed.session).not.toHaveProperty('durationMin');

  const before = withDb(countSessions);
  await preview(page, json);
  await expect(workspace(page)).toBeVisible();
  // La cabecera propuesta se resume y se edita a demanda.
  await expect(workspace(page)).toContainText('Libro · págs. 6-7 · actividades 1-2');
  await workspace(page).getByRole('button', { name: 'Editar sesión' }).click();
  await expect(headerEditor(page).getByRole('combobox', { name: 'Formato de examen' })).toHaveValue('');
  await expect(headerEditor(page).getByLabel('Ítems intentados')).toHaveValue('4');
  await headerEditor(page).getByLabel('Tipo').selectOption('CLASE');
  await headerEditor(page).getByText('Tiempo y duración').click();
  await headerEditor(page).getByLabel('Duración (min)').fill('17');
  await headerEditor(page).getByLabel('Cronometrada').check();

  const correct = workspace(page).getByRole('textbox', { name: 'Corrección', exact: true });
  await expect(correct).toHaveValue('');
  await correct.fill('compliment');
  await pickCategory(page, 'Coloca');
  await workspace(page).getByRole('textbox', { name: 'Regla', exact: true }).fill('Pay a compliment se usa para hacer un cumplido.');
  await workspace(page).getByRole('button', { name: /^Crear sesión y guardar 1 error/ }).click();
  await expect(page).toHaveURL(/registrar\?s=\d+/);
  // El cierre dice lo guardado, lo que deja en Anki y lo siguiente.
  const done = page.getByRole('status').filter({ hasText: 'Sesión creada con 1 error' });
  await expect(done).toContainText('Esta sesión tiene 1 tarjeta pendiente de crear en Anki.');
  await expect(done.getByRole('link', { name: 'Ir a Anki' })).toHaveAttribute('href', '/anki');
  await expect(done.getByRole('link', { name: 'Pegar otra tanda' })).toBeVisible();
  const id = Number(new URL(page.url()).searchParams.get('s'));
  expect(withDb(countSessions)).toBe(before + 1);
  expect(withDb((db) => getSession(db, id))).toMatchObject({ kind: 'CLASE', durationMin: 17, timed: true, itemsTotal: 4, itemsCorrect: 3, paper: null, part: null, status: 'OPEN' });
  expect(withDb((db) => listErrors(db, id))).toHaveLength(1);
});

test('una tanda sin ítems ni aciertos abre la revisión y los pide antes de crear la sesión', async ({ page }) => {
  // Así llega si la IA solo ha visto recortes de los ítems fallados.
  const before = withDb(countSessions);
  await preview(page, { session: { ...session, sourceRef: 'Tanda sin recuentos e2e', itemsTotal: null, itemsCorrect: null }, errors: [row] });
  await expect(workspace(page)).toBeVisible();
  await expect(headerEditor(page)).toBeVisible();
  await expect(headerEditor(page).getByLabel('Ítems intentados')).toHaveValue('');

  await workspace(page).getByRole('button', { name: /^Crear sesión y guardar 1 error/ }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Completa los ítems y aciertos de la sesión antes de guardar.' })).toBeVisible();
  expect(withDb(countSessions)).toBe(before);

  await headerEditor(page).getByLabel('Ítems intentados').fill('12');
  await headerEditor(page).getByLabel('Aciertos', { exact: true }).fill('9');
  await workspace(page).getByRole('button', { name: /^Crear sesión y guardar 1 error/ }).click();
  await expect(page).toHaveURL(/registrar\?s=\d+/);
  const id = Number(new URL(page.url()).searchParams.get('s'));
  expect(withDb((db) => getSession(db, id))).toMatchObject({ sourceRef: 'Tanda sin recuentos e2e', itemsTotal: 12, itemsCorrect: 9 });
});

test('un error inválido no crea sesión; conserva la revisión y permite corregirla', async ({ page }) => {
  const before = withDb(countSessions);
  await preview(page, { session, errors: [row, { ...row, itemRef: '2', ruleNote: row.correctAnswer.repeat(8), correctAnswer: row.correctAnswer.repeat(8) }] });
  await workspace(page).getByRole('button', { name: /^Crear sesión y guardar 2 errores/ }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'No se ha creado ninguna sesión' })).toBeVisible();
  expect(withDb(countSessions)).toBe(before);
  // La fila rechazada queda elegida para corregirla.
  await expect(workspace(page).getByRole('heading', { name: 'Error 2 de 2' })).toBeVisible();
  await workspace(page).getByRole('textbox', { name: 'Regla', exact: true }).fill('La partícula off indica la cancelación de la actividad.');
  await workspace(page).getByRole('button', { name: /^Crear sesión y guardar 2 errores/ }).click();
  await expect(page).toHaveURL(/registrar\?s=\d+/);
  expect(withDb(countSessions)).toBe(before + 1);
});

test('ofrece añadir a una abierta sin reemplazar su cabecera ni sumar los recuentos', async ({ page }) => {
  await preview(page, { session, errors: [] });
  await workspace(page).getByRole('button', { name: /^Crear sesión sin errores/ }).click();
  await expect(page).toHaveURL(/registrar\?s=\d+/);
  const id = Number(new URL(page.url()).searchParams.get('s'));
  const header = withDb((db) => getSession(db, id));
  const before = withDb(countSessions);
  await preview(page, { session: { ...session, itemsTotal: 99, itemsCorrect: 98, sourceRef: 'No sustituir' }, errors: [row] });
  await workspace(page).getByRole('button', { name: 'Cambiar destino' }).click();
  await workspace(page).getByLabel('Destino de la tanda').selectOption(String(id));
  await expect(workspace(page).getByText('no sustituye ni suma los recuentos', { exact: false })).toBeVisible();
  await expect(workspace(page)).toContainText('no cambian');
  await workspace(page).getByRole('button', { name: /^Guardar 1 error en esta sesión/ }).click();
  await expect(page).toHaveURL(new RegExp(`registrar\\?s=${id}`));
  await expect(page.getByRole('status').filter({ hasText: '1 error guardado.' })).toBeVisible();
  expect(withDb(countSessions)).toBe(before);
  expect(withDb((db) => getSession(db, id))).toEqual(header);
  expect(withDb((db) => listErrors(db, id))).toHaveLength(1);
});

test('explica un sobre manipulado sin preparar una vista previa falsa', async ({ page }) => {
  await preview(page, { session: { ...session, status: 'CLOSED' }, errors: [row] });
  await expect(page.getByRole('alert').filter({ hasText: 'Hay un dato que no vale en la tanda' })).toContainText('Sesión campos no permitidos (status)');
  await expect(workspace(page)).toHaveCount(0);
});

test('un bloque con solo errores abre la revisión y pide completar la sesión nueva', async ({ page }) => {
  const before = withDb(countSessions);
  await preview(page, { errors: [row] });
  await expect(workspace(page)).toBeVisible();
  await expect(workspace(page)).toContainText('Destino: sesión nueva');
  // Sin cabecera, faltan ítems y aciertos: el editor de la sesión se abre solo.
  await expect(headerEditor(page)).toBeVisible();
  await expect(headerEditor(page).getByRole('combobox', { name: 'Formato de examen' })).toHaveValue('');
  await headerEditor(page).getByLabel('Ítems intentados').fill('6');
  await headerEditor(page).getByLabel('Aciertos', { exact: true }).fill('5');
  await headerEditor(page).getByLabel('Referencia').fill('Solo errores, sesión completada');
  await workspace(page).getByRole('button', { name: /^Crear sesión y guardar 1 error/ }).click();
  await expect(page).toHaveURL(/registrar\?s=\d+/);
  expect(withDb(countSessions)).toBe(before + 1);
  const id = Number(new URL(page.url()).searchParams.get('s'));
  expect(withDb((db) => getSession(db, id))).toMatchObject({ paper: null, part: null, itemsTotal: 6, itemsCorrect: 5, sourceRef: 'Solo errores, sesión completada' });
});

test('una respuesta perdida después del commit permite reintentar sin duplicar sesión', async ({ page }) => {
  const before = withDb(countSessions);
  await preview(page, { session, errors: [row] });
  await page.route('**/registrar**', async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    await route.fetch();
    await route.abort('connectionreset');
  });
  await workspace(page).getByRole('button', { name: /^Crear sesión y guardar 1 error/ }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'No pudimos confirmar el guardado' })).toBeVisible();
  expect(withDb(countSessions)).toBe(before + 1);
  await page.unroute('**/registrar**');
  await workspace(page).getByRole('button', { name: 'Reintentar' }).click();
  await expect(page).toHaveURL(/registrar\?s=\d+/);
  expect(withDb(countSessions)).toBe(before + 1);
  const id = Number(new URL(page.url()).searchParams.get('s'));
  expect(withDb((db) => listErrors(db, id))).toHaveLength(1);
});

test('confirma una tanda sin errores y no repite el aviso al recargar', async ({ page }) => {
  await preview(page, { session, errors: [] });
  await expect(workspace(page)).toContainText('Esta tanda no contiene errores. La sesión contará igualmente');
  await workspace(page).getByRole('button', { name: /^Crear sesión sin errores/ }).click();
  const notice = page.getByRole('status').filter({ hasText: 'Sesión creada con 0 errores' });
  await expect(notice).toBeVisible();
  await expect(page).toHaveURL(/registrar\?s=\d+$/);
  await page.reload();
  await expect(notice).toHaveCount(0);
  await expect(page.getByText('Sesión sin errores: 6 de 8 aciertos.', { exact: false })).toBeVisible();
});

test('avisa, sin bloquear, de un test con varias parts en una sola sesión', async ({ page }) => {
  const mixed = {
    session: { ...session, kind: 'PARCIAL', sourceRef: 'Test mezclado e2e', itemsTotal: 20, itemsCorrect: 18 },
    errors: [
      { ...row, itemRef: '3', subcategory: 'Part 1 · call off' },
      { ...row, itemRef: '20', prompt: 'It was a ___ decision. (DECIDE)', correctAnswer: 'decisive', category: 'WORD_FORMATION', subcategory: 'part 3 · -ive' },
    ],
  };
  await preview(page, mixed);
  const warning = workspace(page).getByRole('status').filter({ hasText: 'Una sesión, una part' });
  await expect(warning).toContainText('Esta sesión de tipo Parcial no tiene part.');
  await expect(warning).toContainText('hay errores marcados como Part 1 y Part 3');
  await expect(warning).toContainText('Divide este test en una sesión por part.');
  await expect(workspace(page).getByRole('button', { name: /^Crear sesión/ })).toHaveAttribute('aria-disabled', 'false');

  // La tanda de un capturador (DRILL sin paper ni part ni prefijos) no avisa.
  await page.goto('/registrar');
  await page.evaluate(() => { window.localStorage.clear(); });
  await preview(page, { session, errors: [row] });
  await expect(workspace(page)).toBeVisible();
  await expect(workspace(page).getByText('Una sesión, una part')).toHaveCount(0);
});
