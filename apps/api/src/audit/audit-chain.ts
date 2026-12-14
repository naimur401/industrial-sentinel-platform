import { createHash } from 'crypto';

export const GENESIS = 'GENESIS';
// Rows written before the hash chain existed carry this placeholder and are not part of any chain.
export const LEGACY_HASH = 'HASH_DEMO';

export interface ChainEntry {
  id: string;
  organizationId: string | null;
  userId: string | null;
  action: string;
  resource: string;
  details: string | null;
  createdAt: Date;
  previousHash: string | null;
  entryHash: string;
}

export type HashInput = Pick<ChainEntry, 'organizationId' | 'userId' | 'action' | 'resource' | 'details' | 'createdAt'>;

export function computeEntryHash(e: HashInput, previousHash: string): string {
  return createHash('sha256')
    .update(
      JSON.stringify([
        previousHash,
        e.organizationId ?? null,
        e.userId ?? null,
        e.action,
        e.resource,
        e.details ?? null,
        e.createdAt.toISOString(),
      ]),
    )
    .digest('hex');
}

/**
 * Walks one organization's chain, oldest first. An entry is flagged when its content no longer
 * matches its hash, or when it does not point at the hash of the entry before it (edit or deletion).
 * Limitation: deleting the newest entries is not detectable without an external anchor.
 */
export function verifyChain(entries: ChainEntry[]) {
  const legacyUnchained = entries.filter((e) => e.entryHash === LEGACY_HASH).length;
  const chain = entries.filter((e) => e.entryHash !== LEGACY_HASH);

  let expectedPrevious = GENESIS;
  const tamperedIds: string[] = [];
  for (const entry of chain) {
    const ok =
      entry.previousHash === expectedPrevious &&
      entry.entryHash === computeEntryHash(entry, expectedPrevious);
    if (!ok) tamperedIds.push(entry.id);
    expectedPrevious = entry.entryHash;
  }

  return {
    total: chain.length,
    legacyUnchained,
    valid: tamperedIds.length === 0,
    tamperedCount: tamperedIds.length,
    tamperedIds,
  };
}