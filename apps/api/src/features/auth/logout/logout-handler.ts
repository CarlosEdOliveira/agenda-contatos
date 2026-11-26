import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { hashToken } from '../../../shared/auth/token.service';
import { LogoutCommand } from '../logout/logout-command';

@Injectable()
export class LogoutHandler {
    constructor(private readonly prisma: PrismaService) {}

    async execute(command: LogoutCommand): Promise<void> {    
        if (!command.refreshToken) {
            return;
        }

        await this.prisma.refreshToken.deleteMany({
            where: { tokenHash: hashToken(command.refreshToken) },
        });
    }
}