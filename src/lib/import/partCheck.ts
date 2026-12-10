import type { SessionKind } from '../domain/enums';

/**
 * Candado de «una sesión = una part» al importar. La part vive en la sesión, no en el error:
 * un test con varias parts se guarda en una sesión por part para que la precisión por part
 * tenga sus ítems.
 *
 * Avisa sin bloquear; la revisión deja guardar igualmente. Detecta tres señales:
 *
 * 1. Un `PARCIAL` o `SIMULACRO` sin part.
 * 2. Una sesión sin part con errores marcados `Part N ·` en `subcategory`.
 * 3. Una sesión con part con errores marcados con otra part.
 *
 * Una tanda `DRILL` sin paper ni part y sin marcas (la captura de Macmillan) no avisa.
 */
export type PartWarning =
  | { readonly kind: 'MISSING_PART'; readonly sessionKind: SessionKind }
  | { readonly kind: 'PREFIX_WITHOUT_PART'; readonly parts: readonly number[] }
  | { readonly kind: 'PREFIX_MISMATCH'; readonly part: number; readonly parts: readonly number[] };

/** `Part 4 · …`, `part4·…`, `PART 4 - …`: tolerante a espacios y mayúsculas. */
const PART_PREFIX = /^\s*part\s*(\d{1,2})\b/iu;

/** La part con la que empieza una subcategoría, o null. */
export function subcategoryPart(subcategory: string | null | undefined): number | null {
  const match = PART_PREFIX.exec(subcategory ?? '');
  return match?.[1] === undefined ? null : Number(match[1]);
}

const MULTI_PART_KINDS: readonly SessionKind[] = ['PARCIAL', 'SIMULACRO'];

export function partWarnings(
  session: { readonly kind: SessionKind; readonly part: number | null },
  subcategories: readonly (string | null | undefined)[],
): PartWarning[] {
  const parts = [...new Set(subcategories.map(subcategoryPart).filter((part): part is number => part !== null))]
    .sort((a, b) => a - b);
  const warnings: PartWarning[] = [];
  if (session.part === null) {
    if (MULTI_PART_KINDS.includes(session.kind)) warnings.push({ kind: 'MISSING_PART', sessionKind: session.kind });
    if (parts.length > 0) warnings.push({ kind: 'PREFIX_WITHOUT_PART', parts });
    return warnings;
  }
  const others = parts.filter((part) => part !== session.part);
  if (others.length > 0) warnings.push({ kind: 'PREFIX_MISMATCH', part: session.part, parts: others });
  return warnings;
}
