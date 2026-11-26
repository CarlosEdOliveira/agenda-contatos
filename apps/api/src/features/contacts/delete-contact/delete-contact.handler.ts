import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { DeleteContactCommand } from './delete-contact.command';

@Injectable()
export class DeleteContactHandler {
    constructor(private readonly prisma: PrismaService) {}

    async execute(command: DeleteContactCommand): Promise<void> {
        const { count } = await this.prisma.contact.deleteMany({
            where: { id: command.contactId, userId: command.userId },
        });

        if (count === 0) {
            throw new NotFoundException('Contato não encontrado');
        }
    }
}