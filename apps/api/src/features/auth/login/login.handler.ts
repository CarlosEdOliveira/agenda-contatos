import { Injectable, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { TokenService } from '../../../shared/auth/token.service';
import { LoginCommand } from './login.command';

@Injectable()
export class LoginHandler {
    constructor(
        private readonly prisma: PrismaService,
        private readonly tokens: TokenService,
    ) {}

    async execute(command: LoginCommand) {
        const email = command.email.trim().toLowerCase();

        const user = await this.prisma.user.findUnique({ where: { email } });

        const passwordOk = user !== null && (await argon2.verify(user.passwordHash, command.password));

        if (!user || !passwordOk) {
            throw new UnauthorizedException('Credenciais inválidas');
        }

        const tokens = await this.tokens.issueTokens(user.id);

        return {
            user: { id: user.id, name: user.name, email: user.email },
            tokens,
        };
    }
}