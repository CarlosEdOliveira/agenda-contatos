import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AuthenticatedRequest } from './authenticated-request';

export const CurrentUserId = createParamDecorator(
    (_data: unknown, context: ExecutionContext): string => {
        const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
        return req.userId;
    },
);