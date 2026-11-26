import { Prisma } from '../../generated/prisma/client';

export const contactSelect = {
    id: true,
    name: true,
    notes: true,
    phones: { select: { number: true }, orderBy: { number: 'asc' } },
    emails: { select: { address: true }, orderBy: { address: 'asc' } },
} satisfies Prisma.ContactSelect;