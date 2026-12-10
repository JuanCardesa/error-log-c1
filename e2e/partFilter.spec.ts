import { expect, test } from '@playwright/test';

import { createDb } from '../src/lib/db/client';
import { createError, createSession } from '../src/lib/db/repo';
import { E2E_DB } from './globalSetup';

/**
 * Filtro por part en Errores y Sesiones. La part va siempre con su paper: RUOE Part 3
 * (word formation) no se mezcla con Listening Part 3. Vive en la URL: sirve de marcador y
 * sobrevive a recargar y a atrás/adelante.
 */

const TAG = 'zqpartfilter';

test.beforeAll(() => {
  const db = createDb(E2E_DB);
  try {
    const base = { date: '2026-09-10', kind: 'DRILL', source: 'TRAINER', itemsTotal: 8, itemsCorrect: 7, durationMin: null, timed: false, status: 'CLOSED' } as const;
    const error = { itemRef: '1', myAnswer: 'x', cause: 'DESCONOCIMIENTO', category: 'WORD_FORMATION', subcategory: null, confidence: 'DUDABA', lateInSession: false, ruleNote: 'Regla de prueba para el filtro por part' } as const;
    const ruoe3 = createSession(db, { ...base, paper: 'RUOE', part: 3, sourceRef: `${TAG} · RUOE Part 3` });
    const listening3 = createSession(db, { ...base, paper: 'LISTENING', part: 3, sourceRef: `${TAG} · Listening Part 3` });
    createError(db, { ...error, sessionId: ruoe3.id, prompt: `${TAG} word formation ___`, correctAnswer: 'wordformationanswer' });
    createError(db, { ...error, sessionId: listening3.id, prompt: `${TAG} listening ___`, correctAnswer: 'listeninganswer' });
  } finally { db.$client.close(); }
});

test('Errores filtra por paper y part desde la URL y el menú, y lo conserva al recargar y volver', async ({ page }) => {
  await page.goto(`/errores?q=${TAG}&practica=RUOE&parte=3`);
  const results = page.getByRole('button', { name: /^Ver error/ });
  await expect(results).toHaveCount(1);
  await expect(results.first()).toContainText('wordformationanswer');
  await expect(page.getByRole('button', { name: 'Part: RUOE · Part 3' })).toBeVisible();

  await page.reload();
  await expect(results).toHaveCount(1);
  await expect(results.first()).toContainText('wordformationanswer');

  await page.getByRole('button', { name: 'Part: RUOE · Part 3' }).click();
  await page.getByRole('menuitem', { name: 'Listening · Part 3' }).click();
  await expect(page).toHaveURL(/practica=LISTENING&parte=3/);
  await expect(results).toHaveCount(1);
  await expect(results.first()).toContainText('listeninganswer');

  await page.goBack();
  await expect(page).toHaveURL(/practica=RUOE&parte=3/);
  await expect(results.first()).toContainText('wordformationanswer');
  await page.goForward();
  await expect(results.first()).toContainText('listeninganswer');

  await page.getByRole('link', { name: 'Quitar filtro Listening · Part 3' }).click();
  await expect(page).not.toHaveURL(/practica=/);
  await expect(results).toHaveCount(2);

  // Un valor inválido se ignora sin romper la página: queda el paper, sin part.
  await page.goto(`/errores?q=${TAG}&practica=RUOE&parte=99`);
  await expect(results).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Part: RUOE · todas las parts' })).toBeVisible();
  await page.goto(`/errores?q=${TAG}&practica=libre`);
  await expect(results).toHaveCount(0);
});

test('Sesiones combina el paper con la part', async ({ page }) => {
  await page.goto(`/registrar?q=${TAG}&practica=RUOE&parte=3`);
  const table = page.getByRole('table', { name: 'Sesiones' });
  await expect(table.getByRole('link', { name: `${TAG} · RUOE Part 3` })).toBeVisible();
  await expect(table.getByRole('link', { name: `${TAG} · Listening Part 3` })).toHaveCount(0);

  // Quitar la part conserva el paper elegido en Práctica.
  await page.getByRole('link', { name: 'Quitar filtro RUOE · Part 3' }).click();
  await expect(page).toHaveURL(/practica=RUOE/);
  await expect(page).not.toHaveURL(/parte=/);

  await page.goto(`/registrar?q=${TAG}`);
  await page.getByRole('button', { name: 'Part', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Listening · Part 3' }).click();
  await expect(page).toHaveURL(/practica=LISTENING&parte=3/);
  await expect(table.getByRole('link', { name: `${TAG} · Listening Part 3` })).toBeVisible();
  await expect(table.getByRole('link', { name: `${TAG} · RUOE Part 3` })).toHaveCount(0);
});
