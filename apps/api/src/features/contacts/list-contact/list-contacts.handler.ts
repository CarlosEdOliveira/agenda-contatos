import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { contactSelect } from '../contacts.select';
import { ListContactsQuery } from './list-contacts.query';

const MIN_PHONE_DIGITS = 3;

@Injectable()
export class ListContactsHandler {
    constructor(private readonly prisma: PrismaService) {}

    async execute(query: ListContactsQuery) {
        const where = this.buildWhere(query.userId, query.search);

        const [items, total] = await this.prisma.$transaction([
            this.prisma.contact.findMany({
                where,
                select: contactSelect,
                orderBy: [{ name: 'asc' }, { id: 'asc' }],
                skip: (query.page - 1) * query.pageSize,
                take: query.pageSize,
            }),
            this.prisma.contact.count({ where }),
        ]);

        return { items, total, page: query.page, pageSize: query.pageSize };
    }

    private buildWhere(userId: string, search?: string): Prisma.ContactWhereInput {
        const term = search?.trim();

        if (!term) {
            return { userId };
        }

        const conditions: Prisma.ContactWhereInput[] = [
            { name: { contains: term, mode: 'insensitive' } },
            { emails: { some: { address: { contains: term, mode: 'insensitive' } } } },
        ];

        const digits = term.replace(/\D/g, '');
        if (digits.length >= MIN_PHONE_DIGITS) {
            conditions.push({ phones: { some: { number: { contains: digits } } } });
        }

        return { userId, OR: conditions };
    }
}