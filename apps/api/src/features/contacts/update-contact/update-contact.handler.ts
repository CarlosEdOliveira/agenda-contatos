import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { ensureHasContactMethod } from '../contact-rules';
import { contactSelect } from '../contacts.select';
import { UpdateContactCommand } from './update-contact.command';

@Injectable()
export class UpdateContactHandler {
    constructor(private readonly prisma: PrismaService) {}

    async execute(command: UpdateContactCommand) {
        ensureHasContactMethod(command.phones, command.emails);

        return this.prisma.$transaction(async (tx) => {
            const { count } = await tx.contact.updateMany({
                where: { id: command.contactId, userId: command.userId },
                data: { name: command.name, notes: command.notes ?? null },
            });

            if (count === 0) {
                throw new NotFoundException('Contato não encontrado');
            }

            await tx.contactPhone.deleteMany({ where: { contactId: command.contactId } });
            await tx.contactEmail.deleteMany({ where: { contactId: command.contactId } });

            await tx.contactPhone.createMany({
                data: command.phones.map((number) => ({ contactId: command.contactId, number })),
            });
            await tx.contactEmail.createMany({
                data: command.emails.map((address) => ({ contactId: command.contactId, address })),
            });

            return tx.contact.findUniqueOrThrow({
                where: { id: command.contactId },
                select: contactSelect,
            });
        });
    }
}