import { of, lastValueFrom } from 'rxjs';
import { AuditInterceptor } from './audit.interceptor';

const ctx = (req: any) => ({ switchToHttp: () => ({ getRequest: () => req }) }) as any;
const flush = () => new Promise((resolve) => setImmediate(resolve));

describe('AuditInterceptor', () => {
  const audit = { createLog: jest.fn() };
  let interceptor: AuditInterceptor;

  const run = async (req: any, body: any = {}) => {
    await lastValueFrom(interceptor.intercept(ctx(req), { handle: () => of(body) }));
    await flush();
  };

  beforeEach(() => {
    jest.clearAllMocks();
    audit.createLog.mockResolvedValue({});
    interceptor = new AuditInterceptor(audit as any);
  });

  it('logs an authenticated write with the actor and organization from the token', async () => {
    await run({ method: 'PATCH', originalUrl: '/assets/abc?x=1', user: { sub: 'u1', orgId: 'org-A' } });
    expect(audit.createLog).toHaveBeenCalledWith('u1', 'update', 'assets/abc', 'PATCH /assets/abc', 'org-A');
  });

  it('does not log reads', async () => {
    await run({ method: 'GET', originalUrl: '/assets', user: { sub: 'u1', orgId: 'org-A' } });
    expect(audit.createLog).not.toHaveBeenCalled();
  });

  it('does not log writes without an authenticated user', async () => {
    await run({ method: 'POST', originalUrl: '/auth/forgot-password' });
    expect(audit.createLog).not.toHaveBeenCalled();
  });

  it('does not log audit endpoints themselves', async () => {
    await run({ method: 'POST', originalUrl: '/audit/logs', user: { sub: 'u1', orgId: 'org-A' } });
    expect(audit.createLog).not.toHaveBeenCalled();
  });

  it('logs a successful login using the returned user', async () => {
    await run(
      { method: 'POST', originalUrl: '/auth/login' },
      { access_token: 't', user: { id: 'u9', organizationId: 'org-B' } },
    );
    expect(audit.createLog).toHaveBeenCalledWith('u9', 'login', 'auth/login', 'POST /auth/login', 'org-B');
  });

  it('does not log the first MFA step, which has no access token yet', async () => {
    await run({ method: 'POST', originalUrl: '/auth/login' }, { mfaRequired: true, mfaToken: 'x' });
    expect(audit.createLog).not.toHaveBeenCalled();
  });

  it('never fails the request when the audit write fails', async () => {
    audit.createLog.mockRejectedValue(new Error('db down'));
    await expect(
      run({ method: 'DELETE', originalUrl: '/assets/1', user: { sub: 'u1', orgId: 'org-A' } }),
    ).resolves.toBeUndefined();
  });
});