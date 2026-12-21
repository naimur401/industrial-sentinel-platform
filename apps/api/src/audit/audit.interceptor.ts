import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { AuditService } from './audit.service';

const MUTATING: Record<string, string> = { POST: 'create', PUT: 'update', PATCH: 'update', DELETE: 'delete' };
const LOGIN_PATHS = ['/auth/login', '/auth/verify-mfa'];

/**
 * Records successful logins and successful write requests in the audit hash chain.
 * Request bodies are never logged, so passwords and tokens cannot end up in the audit table.
 * A failure to write the audit entry is logged and does not fail the user's request.
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);

  constructor(private readonly audit: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    return next.handle().pipe(tap((body) => void this.record(req, body)));
  }

  private async record(req: any, body: any) {
    try {
      const method: string = req.method;
      const path: string = String(req.originalUrl ?? req.url ?? '').split('?')[0];

      if (method === 'POST' && LOGIN_PATHS.includes(path) && body?.access_token && body?.user?.id) {
        await this.audit.createLog(body.user.id, 'login', path.slice(1), method + ' ' + path, body.user.organizationId);
        return;
      }

      const action = MUTATING[method];
      if (!action || !req.user?.sub || path.startsWith('/audit')) return;
      await this.audit.createLog(req.user.sub, action, path.slice(1), method + ' ' + path, req.user.orgId);
    } catch (err) {
      this.logger.warn('Could not write audit entry: ' + (err as Error).message);
    }
  }
}