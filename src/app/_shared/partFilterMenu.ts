import type { Paper } from '@/lib/domain/enums';
import { type PracticeFilter, samePracticeFilter, sortPractices } from '@/lib/domain/practiceFilter';
import type { Messages } from '@/lib/i18n';
import type { FilterOption } from './FilterMenu';
import { practiceLabel } from './format';

/**
 * El menú «Part» de Errores y Sesiones. Cada opción lleva su paper delante («RUOE · Part 3»):
 * la part sola es ambigua.
 *
 * - Sin menú de paper (Errores), ofrece también cada paper con todas sus parts.
 * - Con menú de paper (Sesiones), se combina con él: si ya hay un paper elegido solo ofrece
 *   sus parts, y «Todas las parts» conserva ese paper.
 *
 * Las opciones son los pares con alguna sesión, más el elegido aunque no tenga ninguna: un
 * marcador a una part sin datos sigue mostrando qué filtra.
 */
export function partFilterMenu({ filter, practices, withPaperMenu, href, t }: {
  readonly filter: PracticeFilter;
  readonly practices: readonly { readonly paper: Paper; readonly part: number }[];
  readonly withPaperMenu: boolean;
  readonly href: (filter: PracticeFilter) => string;
  readonly t: Messages;
}): { label: string; text: string; options: FilterOption[]; clear?: { href: string; label: string } } {
  const chosen = filter.kind === 'PAPER' && filter.part !== null ? [{ paper: filter.paper, part: filter.part }] : [];
  const unique = new Map([...practices, ...chosen].map((item) => [`${item.paper}:${String(item.part)}`, item]));
  const scopedPaper = withPaperMenu && filter.kind === 'PAPER' ? filter.paper : null;
  const parts = sortPractices([...unique.values()]).filter((item) => scopedPaper === null || item.paper === scopedPaper);

  const all: PracticeFilter = scopedPaper === null ? { kind: 'ALL' } : { kind: 'PAPER', paper: scopedPaper, part: null };
  const option = (key: string, target: PracticeFilter, label: string): FilterOption => ({
    key, href: href(target), label, current: samePracticeFilter(target, filter),
  });

  const options: FilterOption[] = [option('all', all, t.partFilter.all)];
  let lastPaper: Paper | null = null;
  for (const { paper, part } of parts) {
    if (!withPaperMenu && paper !== lastPaper) {
      options.push(option(paper, { kind: 'PAPER', paper, part: null }, t.partFilter.paperAll(t.labels.paper[paper])));
    }
    lastPaper = paper;
    options.push(option(`${paper}-${String(part)}`, { kind: 'PAPER', paper, part }, practiceLabel({ paper, part }, t)));
  }
  options.push(option('none', { kind: 'NONE' }, t.partFilter.none));

  const value = filter.kind === 'NONE' ? t.partFilter.none
    : filter.kind === 'PAPER' && filter.part !== null ? practiceLabel({ paper: filter.paper, part: filter.part }, t)
      : filter.kind === 'PAPER' && !withPaperMenu ? t.partFilter.paperAll(t.labels.paper[filter.paper])
        : null;
  const label = t.partFilter.label;
  if (value === null) return { label, text: label, options };
  return {
    label,
    text: t.common.filterValue(label, value),
    options,
    // Con menú de paper, quitar la part conserva el paper: ese filtro es del otro menú.
    clear: { href: href(scopedPaper === null ? { kind: 'ALL' } : all), label: t.errors.removeFilter(value) },
  };
}
