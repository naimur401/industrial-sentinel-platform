import { Request } from 'express';

export interface JwtPayload {
  sub: string;
  email: string;
  orgId: string;
}

export interface AuthenticatedRequest extends Request {
  user: JwtPayload;
}
