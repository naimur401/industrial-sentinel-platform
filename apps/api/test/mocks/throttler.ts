// Jest-only stub: the real package fails to load under Jest ESM (require cycle with @nestjs/common).
export const Throttle = () => () => undefined;
export const SkipThrottle = () => () => undefined;
export class ThrottlerGuard {
  canActivate() {
    return true;
  }
}
export class ThrottlerModule {
  static forRoot() {
    return { module: ThrottlerModule };
  }
}