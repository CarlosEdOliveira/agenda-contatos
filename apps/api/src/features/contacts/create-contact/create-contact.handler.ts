import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { contactSelect } from '../contacts.select';
import { CreateContactCommand } from './create-contact.command';
import { ensureHasContactMethod } from '../contact-rules';

@Injectable()
export class CreateContactHandler {
    constructor(private readonly prisma: PrismaService) {}

    async execute(command: CreateContactCommand) {
        ensureHasContactMethod(command.phones, command.emails);

        return this.prisma.contact.create({
            data: {
                userId: command.userId,
                name: command.name,
                notes: command.notes,
                phones: { create: command.phones.map((number) => ({ number })) },
                emails: { create: command.emails.map((address) => ({ address })) },
            },
            select: contactSelect,
        });
    }
}