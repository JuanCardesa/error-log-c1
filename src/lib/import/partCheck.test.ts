import { describe, expect, it } from 'vitest';

import { partWarnings, subcategoryPart } from './partCheck';

describe('candado de una sesión por part al importar', () => {
  it('avisa de un PARCIAL o SIMULACRO sin part', () => {
    expect(partWarnings({ kind: 'PARCIAL', part: null }, [])).toEqual([{ kind: 'MISSING_PART', sessionKind: 'PARCIAL' }]);
    expect(partWarnings({ kind: 'SIMULACRO', part: null }, [null, ''])).toEqual([{ kind: 'MISSING_PART', sessionKind: 'SIMULACRO' }]);
  });

  it('avisa de una sesión sin part con errores marcados con su part', () => {
    expect(partWarnings({ kind: 'DRILL', part: null }, ['Part 4 · hold sb in high regard', 'part 3· -ity', ' PART  4 - x', null]))
      .toEqual([{ kind: 'PREFIX_WITHOUT_PART', parts: [3, 4] }]);
    // Las dos señales a la vez.
    expect(partWarnings({ kind: 'SIMULACRO', part: null }, ['Part 1 · collocation']).map((w) => w.kind))
      .toEqual(['MISSING_PART', 'PREFIX_WITHOUT_PART']);
  });

  it('avisa de errores marcados con una part distinta de la de la sesión', () => {
    expect(partWarnings({ kind: 'PARCIAL', part: 3 }, ['Part 3 · -ness', 'Part 4 · keep in mind', 'Part 1 · x', 'Part 4 · y']))
      .toEqual([{ kind: 'PREFIX_MISMATCH', part: 3, parts: [1, 4] }]);
  });

  it('no avisa de una tanda DRILL sin paper ni part y sin marcas, como las de la captura', () => {
    expect(partWarnings({ kind: 'DRILL', part: null }, [null, '', 'phrasal verbs with up', 'participle clauses'])).toEqual([]);
    expect(partWarnings({ kind: 'DRILL', part: null }, [])).toEqual([]);
  });

  it('no avisa cuando todo cuadra', () => {
    expect(partWarnings({ kind: 'PARCIAL', part: 4 }, ['Part 4 · hold sb in high regard', null])).toEqual([]);
    expect(partWarnings({ kind: 'CLASE', part: null }, [])).toEqual([]);
  });

  it('lee el prefijo solo al principio y con un número entero', () => {
    expect(subcategoryPart('Part 4 · hold')).toBe(4);
    expect(subcategoryPart('part4·x')).toBe(4);
    expect(subcategoryPart('Particle verbs')).toBeNull();
    expect(subcategoryPart('Word formation · Part 3')).toBeNull();
    expect(subcategoryPart('Part 12b')).toBeNull();
    expect(subcategoryPart(undefined)).toBeNull();
  });
});
