import * as argon2 from 'argon2';
import { PrismaService } from '../../src/shared/prisma/prisma.service';

export async function resetDatabase(prisma: PrismaService) {
    await prisma.$executeRawUnsafe(
        'TRUNCATE TABLE users, refresh_tokens, contacts, contact_phones, contact_emails CASCADE',
    );
}

export async function createUser(prisma: PrismaService, data: { name?: string; email: string; password: string },) {
    return prisma.user.create({
        data: {
            name: data.name ?? 'Usuário Teste',
            email: data.email,
            passwordHash: await argon2.hash(data.password, { type: argon2.argon2id }),
        },
    });
}