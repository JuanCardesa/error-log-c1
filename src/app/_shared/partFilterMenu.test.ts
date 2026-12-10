import { describe, expect, it } from 'vitest';

import { type PracticeFilter, practiceFilterParams } from '@/lib/domain/practiceFilter';
import { getMessages } from '@/lib/i18n';
import { listHref, parseListParams } from '../registrar/listParams';
import { partFilterMenu } from './partFilterMenu';

const es = getMessages('es');
const practices = [{ paper: 'LISTENING', part: 3 }, { paper: 'RUOE', part: 4 }, { paper: 'RUOE', part: 3 }] as const;
const href = (filter: PracticeFilter): string => {
  const { practica, parte } = practiceFilterParams(filter);
  return `?practica=${practica}&parte=${parte}`;
};

describe('menú Part de Errores (sin menú de paper)', () => {
  it('ofrece cada part con su paper delante, cada paper entero y «Sin part»', () => {
    const menu = partFilterMenu({ filter: { kind: 'ALL' }, practices, withPaperMenu: false, href, t: es });
    expect(menu.options.map((option) => option.label)).toEqual([
      'Todas las parts',
      'RUOE · todas las parts', 'RUOE · Part 3', 'RUOE · Part 4',
      'Listening · todas las parts', 'Listening · Part 3',
      'Sin part',
    ]);
    expect(menu.text).toBe('Part');
    expect(menu.clear).toBeUndefined();
    expect(menu.options.find((option) => option.current)?.key).toBe('all');
  });

  it('marca la elegida y la quita del todo', () => {
    const menu = partFilterMenu({ filter: { kind: 'PAPER', paper: 'RUOE', part: 3 }, practices, withPaperMenu: false, href, t: es });
    expect(menu.text).toBe('Part: RUOE · Part 3');
    expect(menu.options.filter((option) => option.current).map((option) => option.key)).toEqual(['RUOE-3']);
    expect(menu.options.find((option) => option.key === 'RUOE-3')?.href).toBe('?practica=RUOE&parte=3');
    expect(menu.clear).toEqual({ href: '?practica=&parte=', label: 'Quitar filtro RUOE · Part 3' });
  });

  it('muestra un marcador a una part sin sesiones y «Sin part»', () => {
    const empty = partFilterMenu({ filter: { kind: 'PAPER', paper: 'SPEAKING', part: 2 }, practices: [], withPaperMenu: false, href, t: es });
    expect(empty.options.map((option) => option.label)).toContain('Speaking · Part 2');
    const none = partFilterMenu({ filter: { kind: 'NONE' }, practices, withPaperMenu: false, href, t: es });
    expect(none.text).toBe('Part: Sin part');
    expect(none.options.find((option) => option.current)?.href).toBe('?practica=libre&parte=');
    const paper = partFilterMenu({ filter: { kind: 'PAPER', paper: 'RUOE', part: null }, practices, withPaperMenu: false, href, t: es });
    expect(paper.text).toBe('Part: RUOE · todas las parts');
  });
});

describe('menú Part de Sesiones (con menú de paper)', () => {
  it('con un paper elegido solo ofrece sus parts y quitar la part conserva el paper', () => {
    const menu = partFilterMenu({ filter: { kind: 'PAPER', paper: 'RUOE', part: 4 }, practices, withPaperMenu: true, href, t: es });
    expect(menu.options.map((option) => option.label)).toEqual(['Todas las parts', 'RUOE · Part 3', 'RUOE · Part 4', 'Sin part']);
    expect(menu.options[0]?.href).toBe('?practica=RUOE&parte=');
    expect(menu.clear?.href).toBe('?practica=RUOE&parte=');
  });

  it('solo con el paper no se marca como filtro propio', () => {
    const menu = partFilterMenu({ filter: { kind: 'PAPER', paper: 'RUOE', part: null }, practices, withPaperMenu: true, href, t: es });
    expect(menu.text).toBe('Part');
    expect(menu.options[0]?.current).toBe(true);
  });

  it('sin paper ofrece todas las parts con su paper, sin las entradas de paper entero', () => {
    const menu = partFilterMenu({ filter: { kind: 'ALL' }, practices, withPaperMenu: true, href, t: es });
    expect(menu.options.map((option) => option.label)).toEqual(['Todas las parts', 'RUOE · Part 3', 'RUOE · Part 4', 'Listening · Part 3', 'Sin part']);
  });
});

describe('URL del historial de sesiones', () => {
  it('lee la part solo con su paper y la conserva al navegar', () => {
    const params = parseListParams({ practica: 'RUOE', parte: '4', q: 'test' });
    expect(params).toMatchObject({ practica: 'RUOE', parte: '4' });
    expect(listHref(params, { p: 2 })).toBe('/registrar?q=test&practica=RUOE&parte=4&p=2');
    // Cambiar de paper desde su menú quita la part; quitar el paper, también.
    expect(listHref(params, { practica: 'LISTENING', parte: '' })).toBe('/registrar?q=test&practica=LISTENING');
    expect(listHref(params, { practica: '' })).toBe('/registrar?q=test');
  });

  it('ignora valores inválidos o ausentes', () => {
    expect(parseListParams({ parte: '3' })).toMatchObject({ practica: '', parte: '' });
    expect(parseListParams({ practica: 'RUOE', parte: '12' })).toMatchObject({ practica: 'RUOE', parte: '' });
    expect(parseListParams({ practica: 'libre', parte: '1' })).toMatchObject({ practica: 'libre', parte: '' });
    expect(parseListParams({ practica: ['RUOE', 'LISTENING'], parte: '1' })).toMatchObject({ practica: '', parte: '' });
    expect(parseListParams({})).toMatchObject({ practica: '', parte: '' });
  });
});
