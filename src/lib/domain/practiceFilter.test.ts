import { describe, expect, it } from 'vitest';

import {
  parsePart,
  parsePracticeFilter,
  practiceFilterParams,
  practiceFilterQuery,
  samePracticeFilter,
  sortPractices,
} from './practiceFilter';

describe('filtro por paper y part en la URL', () => {
  it('lee paper y part válidos', () => {
    expect(parsePracticeFilter('RUOE', '3')).toEqual({ kind: 'PAPER', paper: 'RUOE', part: 3 });
    expect(parsePracticeFilter('LISTENING', '4')).toEqual({ kind: 'PAPER', paper: 'LISTENING', part: 4 });
    expect(parsePracticeFilter('RUOE', '')).toEqual({ kind: 'PAPER', paper: 'RUOE', part: null });
    expect(parsePracticeFilter('libre', '')).toEqual({ kind: 'NONE' });
  });

  it('sin parámetros no filtra', () => {
    expect(parsePracticeFilter('', '')).toEqual({ kind: 'ALL' });
  });

  it('ignora los valores que no valen sin romper', () => {
    // Part sola: ambigua, no filtra.
    expect(parsePracticeFilter('', '3')).toEqual({ kind: 'ALL' });
    expect(parsePracticeFilter('ruoe', '3')).toEqual({ kind: 'ALL' });
    expect(parsePracticeFilter('<script>', '3')).toEqual({ kind: 'ALL' });
    // Una part fuera del rango de su paper, o que no es un entero simple, se descarta.
    for (const bad of ['9', '0', '-1', '3.0', ' 3', '03', 'x', '1e1', '99']) {
      expect(parsePracticeFilter('RUOE', bad)).toEqual({ kind: 'PAPER', paper: 'RUOE', part: null });
    }
    expect(parsePracticeFilter('LISTENING', '5')).toEqual({ kind: 'PAPER', paper: 'LISTENING', part: null });
    expect(parsePart('WRITING', '2')).toBe(2);
    expect(parsePart('WRITING', '3')).toBeNull();
    // Sin part no lleva part.
    expect(parsePracticeFilter('libre', '3')).toEqual({ kind: 'NONE' });
  });

  it('vuelve a escribir la URL sin valores inválidos', () => {
    expect(practiceFilterParams(parsePracticeFilter('RUOE', '4'))).toEqual({ practica: 'RUOE', parte: '4' });
    expect(practiceFilterParams(parsePracticeFilter('RUOE', '42'))).toEqual({ practica: 'RUOE', parte: '' });
    expect(practiceFilterParams(parsePracticeFilter('', '4'))).toEqual({ practica: '', parte: '' });
    expect(practiceFilterParams({ kind: 'NONE' })).toEqual({ practica: 'libre', parte: '' });
  });

  it('se traduce a la consulta de las vistas', () => {
    expect(practiceFilterQuery({ kind: 'ALL' })).toEqual({});
    expect(practiceFilterQuery({ kind: 'NONE' })).toEqual({ paper: 'NONE' });
    expect(practiceFilterQuery({ kind: 'PAPER', paper: 'RUOE', part: null })).toEqual({ paper: 'RUOE' });
    expect(practiceFilterQuery({ kind: 'PAPER', paper: 'RUOE', part: 3 })).toEqual({ paper: 'RUOE', part: 3 });
  });

  it('compara filtros y ordena pares paper/part', () => {
    expect(samePracticeFilter({ kind: 'PAPER', paper: 'RUOE', part: 3 }, parsePracticeFilter('RUOE', '3'))).toBe(true);
    expect(samePracticeFilter({ kind: 'PAPER', paper: 'RUOE', part: 3 }, { kind: 'PAPER', paper: 'LISTENING', part: 3 })).toBe(false);
    expect(sortPractices([
      { paper: 'LISTENING', part: 1 }, { paper: 'RUOE', part: 4 }, { paper: 'RUOE', part: 3 },
    ])).toEqual([{ paper: 'RUOE', part: 3 }, { paper: 'RUOE', part: 4 }, { paper: 'LISTENING', part: 1 }]);
  });
});
