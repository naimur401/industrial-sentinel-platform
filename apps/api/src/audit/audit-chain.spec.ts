import { ChainEntry, GENESIS, LEGACY_HASH, computeEntryHash, verifyChain } from './audit-chain';

function buildChain(n: number): ChainEntry[] {
  const out: ChainEntry[] = [];
  let previous = GENESIS;
  for (let i = 0; i < n; i++) {
    const base = {
      organizationId: 'org-1',
      userId: 'user-1',
      action: 'login',
      resource: 'auth',
      details: 'entry ' + i,
      createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, i)),
    };
    const entryHash = computeEntryHash(base, previous);
    out.push({ id: 'id-' + i, ...base, previousHash: previous, entryHash });
    previous = entryHash;
  }
  return out;
}

describe('audit hash chain', () => {
  it('accepts an untouched chain', () => {
    const result = verifyChain(buildChain(5));
    expect(result.valid).toBe(true);
    expect(result.total).toBe(5);
    expect(result.tamperedIds).toEqual([]);
  });

  it('accepts an empty chain', () => {
    expect(verifyChain([]).valid).toBe(true);
  });

  it('flags an entry whose content was edited', () => {
    const chain = buildChain(5);
    chain[2].details = 'edited after the fact';
    const result = verifyChain(chain);
    expect(result.valid).toBe(false);
    expect(result.tamperedIds).toEqual(['id-2']);
  });

  it('flags a deleted entry in the middle', () => {
    const chain = buildChain(5);
    chain.splice(2, 1);
    const result = verifyChain(chain);
    expect(result.valid).toBe(false);
    expect(result.tamperedIds).toEqual(['id-3']);
  });

  it('flags an entry whose hash was rewritten to hide an edit', () => {
    const chain = buildChain(4);
    chain[1].details = 'edited';
    chain[1].entryHash = computeEntryHash(chain[1], chain[1].previousHash as string);
    const result = verifyChain(chain);
    expect(result.valid).toBe(false);
    expect(result.tamperedIds).toEqual(['id-2']);
  });

  it('flags a changed timestamp', () => {
    const chain = buildChain(3);
    chain[1].createdAt = new Date(Date.UTC(2030, 0, 1));
    expect(verifyChain(chain).tamperedIds).toContain('id-1');
  });

  it('keeps legacy placeholder rows out of the chain and counts them', () => {
    const chain = buildChain(3);
    const legacy: ChainEntry = {
      id: 'old',
      organizationId: 'org-1',
      userId: null,
      action: 'x',
      resource: 'y',
      details: null,
      createdAt: new Date(0),
      previousHash: 'GENESIS',
      entryHash: LEGACY_HASH,
    };
    const result = verifyChain([legacy, ...chain]);
    expect(result.valid).toBe(true);
    expect(result.total).toBe(3);
    expect(result.legacyUnchained).toBe(1);
  });
});