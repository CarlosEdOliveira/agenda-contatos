import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { contactSelect } from '../contacts.select';
import { GetContactQuery } from './get-contact.query';

@Injectable()
export class GetContactHandler {
    constructor(private readonly prisma: PrismaService) {}

    async execute(query: GetContactQuery) {
        const contact = await this.prisma.contact.findFirst({
            where: { id: query.contactId, userId: query.userId },
            select: contactSelect,
        });

        if (!contact) {
            throw new NotFoundException('Contato não encontrado');
        }

        return contact;
    }
}