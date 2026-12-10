import { MAX_PART, PAPERS, type Paper } from './enums';

/**
 * Filtro por práctica de examen, compartido por Errores y Sesiones. La part vive en la
 * sesión (una sesión = una part), así que filtrar errores por part es filtrar por la de su
 * sesión.
 *
 * Una part sola es ambigua (RUOE Part 3 no es Listening Part 3): siempre va con su paper.
 * En la URL son dos parámetros, `practica` y `parte`:
 *
 * - `practica=RUOE&parte=3` → RUOE Part 3.
 * - `practica=RUOE` → cualquier part de RUOE.
 * - `practica=libre` → sin formato de examen, que es lo mismo que «sin part»: el esquema
 *   solo deja `part` vacía cuando `paper` también lo está.
 *
 * Un valor que no vale se ignora: una `parte` sin paper o fuera de su rango no filtra.
 */
export type PracticeFilter =
  | { readonly kind: 'ALL' }
  | { readonly kind: 'NONE' }
  | { readonly kind: 'PAPER'; readonly paper: Paper; readonly part: number | null };

/** Valor de `practica` para «sin formato de examen / sin part». */
export const NO_FORMAT = 'libre';

const isPaper = (value: string): value is Paper => (PAPERS as readonly string[]).includes(value);

/** Una part válida para ese paper, o null. Solo dígitos: `3.0`, ` 3` o `03x` no valen. */
export function parsePart(paper: Paper, raw: string): number | null {
  if (!/^[1-9]\d?$/u.test(raw)) return null;
  const part = Number(raw);
  return part <= MAX_PART[paper] ? part : null;
}

export function parsePracticeFilter(practica: string, parte: string): PracticeFilter {
  if (practica === NO_FORMAT) return { kind: 'NONE' };
  if (!isPaper(practica)) return { kind: 'ALL' };
  return { kind: 'PAPER', paper: practica, part: parsePart(practica, parte) };
}

/** Los dos parámetros de la URL que representan el filtro; `''` = ausente. */
export function practiceFilterParams(filter: PracticeFilter): { readonly practica: string; readonly parte: string } {
  if (filter.kind === 'ALL') return { practica: '', parte: '' };
  if (filter.kind === 'NONE') return { practica: NO_FORMAT, parte: '' };
  return { practica: filter.paper, parte: filter.part === null ? '' : String(filter.part) };
}

/** Lo que entienden las consultas: `paper` (`NONE` = sin formato) y `part`. */
export function practiceFilterQuery(filter: PracticeFilter): { readonly paper?: Paper | 'NONE'; readonly part?: number } {
  if (filter.kind === 'ALL') return {};
  if (filter.kind === 'NONE') return { paper: 'NONE' };
  return filter.part === null ? { paper: filter.paper } : { paper: filter.paper, part: filter.part };
}

export const samePracticeFilter = (a: PracticeFilter, b: PracticeFilter): boolean => {
  const left = practiceFilterParams(a);
  const right = practiceFilterParams(b);
  return left.practica === right.practica && left.parte === right.parte;
};

/** Orden estable de los pares paper/part: el de PAPERS y, dentro, por número. */
export function sortPractices(list: readonly { readonly paper: Paper; readonly part: number }[]): { paper: Paper; part: number }[] {
  return [...list]
    .map(({ paper, part }) => ({ paper, part }))
    .sort((a, b) => PAPERS.indexOf(a.paper) - PAPERS.indexOf(b.paper) || a.part - b.part);
}
