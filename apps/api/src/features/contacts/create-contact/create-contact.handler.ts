import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { contactSelect } from '../contacts.select';
import { CreateContactCommand } from './create-contact.command';

@Injectable()
export class CreateContactHandler {
    constructor(private readonly prisma: PrismaService) {}

    async execute(command: CreateContactCommand) {
        if (command.phones.length === 0 && command.emails.length === 0) {
            throw new BadRequestException('Informe pelo menos um telefone ou e-mail');
        }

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