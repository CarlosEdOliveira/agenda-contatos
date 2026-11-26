import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { GetMeQuery } from './get-me.query';

@Injectable()
export class GetMeHandler {
    constructor(private readonly prisma: PrismaService) {}

    async execute(query: GetMeQuery) {
        const user = await this.prisma.user.findUnique({
            where: { id: query.userId },
            select: { id: true, name: true, email: true },
        });

        if (!user) {
            throw new UnauthorizedException();
        }

        return user;
    }
}