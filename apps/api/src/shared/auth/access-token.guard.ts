import {
    CanActivate,
    ExecutionContext,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ACCESS_COOKIE } from './auth-cookies';
import type { AuthenticatedRequest } from './authenticated-request';

@Injectable()
export class AccessTokenGuard implements CanActivate {
    constructor(private readonly jwt: JwtService) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
        const token: string | undefined = req.cookies?.[ACCESS_COOKIE];

        if (!token) {
            throw new UnauthorizedException();
        }

        try {
            const payload = await this.jwt.verifyAsync<{ sub: string }>(token);
            req.userId = payload.sub;
            return true;
        } catch {
            throw new UnauthorizedException();
        }
    }
}