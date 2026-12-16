import { PROVENANCE_PREDICATE_PREFIX } from '../constants.ts';
import { isRecord } from './records.ts';

/**
 * Tells whether a published version carries a provenance attestation, from the `dist` field
 * that `npm view <name>@<version> dist --json` prints.
 *
 * @param dist - The parsed `dist` field; any other value counts as no provenance.
 * @returns `true` when `dist.attestations.provenance.predicateType` is a SLSA provenance.
 * @example
 * hasProvenance({
 *   attestations: { provenance: { predicateType: 'https://slsa.dev/provenance/v1' } },
 * }); // true
 */
export function hasProvenance(dist: unknown): boolean {
  if (!isRecord(dist) || !isRecord(dist.attestations)) {
    return false;
  }
  const { provenance } = dist.attestations;
  if (!isRecord(provenance)) {
    return false;
  }
  const { predicateType } = provenance;
  return typeof predicateType === 'string' && predicateType.startsWith(PROVENANCE_PREDICATE_PREFIX);
}
