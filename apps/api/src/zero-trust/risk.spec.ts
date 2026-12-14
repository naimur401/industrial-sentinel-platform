import { computeRisk, decisionFor } from './risk';

describe('zero trust risk', () => {
  it('maps scores to the SRS decision bands', () => {
    expect(decisionFor(0)).toBe('ALLOW');
    expect(decisionFor(29)).toBe('ALLOW');
    expect(decisionFor(30)).toBe('REQUIRE_MFA');
    expect(decisionFor(59)).toBe('REQUIRE_MFA');
    expect(decisionFor(60)).toBe('REQUIRE_VERIFICATION');
    expect(decisionFor(79)).toBe('REQUIRE_VERIFICATION');
    expect(decisionFor(80)).toBe('DENY');
    expect(decisionFor(100)).toBe('DENY');
  });

  it('allows a trusted device during business hours', () => {
    const r = computeRisk({ deviceTrust: 'TRUSTED', hourUtc: 10, action: 'read', recentSevereThreats: 0 });
    expect(r.score).toBe(10);
    expect(decisionFor(r.score)).toBe('ALLOW');
  });

  it('denies a blocked device', () => {
    const r = computeRisk({ deviceTrust: 'BLOCKED', hourUtc: 10, action: 'read', recentSevereThreats: 0 });
    expect(decisionFor(r.score)).toBe('DENY');
    expect(r.factors).toContain('blocked device');
  });

  it('asks for MFA for an unknown device and for a user with no device', () => {
    const unknown = computeRisk({ deviceTrust: 'UNKNOWN', hourUtc: 10, action: 'read', recentSevereThreats: 0 });
    const none = computeRisk({ deviceTrust: null, hourUtc: 10, action: 'read', recentSevereThreats: 0 });
    expect(decisionFor(unknown.score)).toBe('REQUIRE_MFA');
    expect(decisionFor(none.score)).toBe('REQUIRE_MFA');
  });

  it('adds risk for off-hours, destructive actions and recent threats', () => {
    const calm = computeRisk({ deviceTrust: 'TRUSTED', hourUtc: 10, action: 'read', recentSevereThreats: 0 });
    const busy = computeRisk({ deviceTrust: 'TRUSTED', hourUtc: 23, action: 'delete', recentSevereThreats: 2 });
    expect(busy.score).toBe(calm.score + 15 + 10 + 10);
  });

  it('caps threat points and the total score', () => {
    const r = computeRisk({ deviceTrust: 'BLOCKED', hourUtc: 2, action: 'delete', recentSevereThreats: 50 });
    expect(r.score).toBe(100);
    const t = computeRisk({ deviceTrust: 'TRUSTED', hourUtc: 10, action: 'read', recentSevereThreats: 50 });
    expect(t.score).toBe(10 + 20);
  });
});