// Simulation thresholds and weights, not a real industrial policy. Tune per deployment.
export type DeviceTrustLevel = 'TRUSTED' | 'UNKNOWN' | 'UNTRUSTED' | 'BLOCKED';
export type Decision = 'ALLOW' | 'REQUIRE_MFA' | 'REQUIRE_VERIFICATION' | 'DENY';

export const RISK_WEIGHTS = {
  base: 10,
  noDevice: 25,
  deviceUnknown: 25,
  deviceUntrusted: 45,
  deviceBlocked: 80,
  offHours: 15,
  sensitiveAction: 10,
  perRecentThreat: 5,
  maxThreatPoints: 20,
};

export interface RiskInput {
  deviceTrust: DeviceTrustLevel | null;
  hourUtc: number;
  action: string;
  recentSevereThreats: number;
}

export function computeRisk(input: RiskInput, w = RISK_WEIGHTS) {
  let score = w.base;
  const factors: string[] = [];

  if (input.deviceTrust === null) {
    score += w.noDevice;
    factors.push('no registered device');
  } else if (input.deviceTrust === 'UNKNOWN') {
    score += w.deviceUnknown;
    factors.push('unknown device');
  } else if (input.deviceTrust === 'UNTRUSTED') {
    score += w.deviceUntrusted;
    factors.push('untrusted device');
  } else if (input.deviceTrust === 'BLOCKED') {
    score += w.deviceBlocked;
    factors.push('blocked device');
  }

  if (input.hourUtc >= 22 || input.hourUtc < 5) {
    score += w.offHours;
    factors.push('off-hours request (UTC)');
  }
  if (input.action === 'delete') {
    score += w.sensitiveAction;
    factors.push('destructive action');
  }
  if (input.recentSevereThreats > 0) {
    score += Math.min(w.maxThreatPoints, input.recentSevereThreats * w.perRecentThreat);
    factors.push(input.recentSevereThreats + ' high/critical threat(s) in the last 24h');
  }

  return { score: Math.min(100, score), factors };
}

export function decisionFor(score: number): Decision {
  if (score >= 80) return 'DENY';
  if (score >= 60) return 'REQUIRE_VERIFICATION';
  if (score >= 30) return 'REQUIRE_MFA';
  return 'ALLOW';
}