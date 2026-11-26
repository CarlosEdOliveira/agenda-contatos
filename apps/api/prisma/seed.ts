import 'dotenv/config';
import * as argon2 from 'argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

type SeedContact = {
  name: string;
  notes?: string;
  phones: string[];
  emails: string[];
};

type SeedUser = {
  name: string;
  email: string;
  password: string;
  contacts: SeedContact[];
};

const users: SeedUser[] = [
  {
    name: 'Ana Teste',
    email: 'ana@teste.com',
    password: 'Senha@123',
    contacts: [
      {
        name: 'Bruno Lima',
        notes: 'Colega de trabalho',
        phones: ['65999990001', '6533330001'],
        emails: ['bruno@email.com'],
      },
      {
        name: 'Carla Souza',
        phones: ['65999990002'],
        emails: [],
      },
    ],
  },
  {
    name: 'Beto Teste',
    email: 'beto@teste.com',
    password: 'Senha@123',
    contacts: [
      {
        name: 'Diego Alves',
        phones: [],
        emails: ['diego@email.com', 'diego.alves@trabalho.com'],
      },
    ],
  },
];

async function main() {
  for (const u of users) {
    const passwordHash = await argon2.hash(u.password, { type: argon2.argon2id });

    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { name: u.name, email: u.email, passwordHash },
    });

    await prisma.contact.deleteMany({ where: { userId: user.id } });

    for (const c of u.contacts) {
      await prisma.contact.create({
        data: {
          userId: user.id,
          name: c.name,
          notes: c.notes,
          phones: { create: c.phones.map((number) => ({ number })) },
          emails: { create: c.emails.map((address) => ({ address })) },
        },
      });
    }
  }

  console.log('Seed concluído: ana@teste.com / beto@teste.com (senha: Senha@123)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());