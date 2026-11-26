import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { refreshTokenTtlMs } from '../../shared/auth/token-config';

export function hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class TokenService {
    constructor(
        private readonly jwt: JwtService,
        private readonly prisma: PrismaService,
    ) {}

    async issueTokens(userId: string) {
        const accessToken = await this.jwt.signAsync({ sub: userId });

        const refreshToken = randomBytes(32).toString('base64url');
        await this.prisma.refreshToken.create({
            data: {
                userId,
                tokenHash: hashToken(refreshToken),
                expiresAt: new Date(Date.now() + refreshTokenTtlMs()),
            },
        });

        return { accessToken, refreshToken };
    }
}