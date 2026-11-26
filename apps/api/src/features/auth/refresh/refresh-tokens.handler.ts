import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { hashToken, TokenService } from '../../../shared/auth/token.service';
import { RefreshTokensCommand } from './refresh-tokens.command';

@Injectable()
export class RefreshTokensHandler {
    constructor(
        private readonly prisma: PrismaService,
        private readonly tokens: TokenService,
    ) {}

    async execute(command: RefreshTokensCommand) {
        if (!command.refreshToken) {
            throw new UnauthorizedException();
        }

        const stored = await this.prisma.refreshToken.findUnique({
            where: { tokenHash: hashToken(command.refreshToken) },
        });

        if (!stored) {
            throw new UnauthorizedException();
        }

        const { count } = await this.prisma.refreshToken.deleteMany({
            where: { id: stored.id },
        });

        if (count === 0 || stored.expiresAt <= new Date()) {
            throw new UnauthorizedException();
        }

        return this.tokens.issueTokens(stored.userId);
    }
}