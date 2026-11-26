import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../src/shared/prisma/prisma.service';
import { createTestApp } from '../utils/test-app';
import { createContact, createUser, resetDatabase } from '../utils/db';
import { loginAs } from '../utils/auth';

describe('GET /contacts/:id', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let anaId: string;
    let betoId: string;
    let anaCookies: string[];

    const ana = { name: 'Ana Teste', email: 'ana@teste.com', password: 'Senha@123' };
    const beto = { name: 'Beto Teste', email: 'beto@teste.com', password: 'Senha@123' };

    beforeAll(async () => {
        app = await createTestApp();
        prisma = app.get(PrismaService);
    });

    beforeEach(async () => {
        await resetDatabase(prisma);
        anaId = (await createUser(prisma, ana)).id;
        betoId = (await createUser(prisma, beto)).id;
        anaCookies = await loginAs(app, ana.email, ana.password);
    });

    afterAll(async () => {
        await app?.close();
    });

    const getContact = (id: string, cookies: string[] = anaCookies) =>
        request(app.getHttpServer()).get(`/contacts/${id}`).set('Cookie', cookies);

    it('exige autenticação', async () => {
        const contact = await createContact(prisma, anaId, { name: 'Bruno', phones: ['65999990001'] });

        const response = await request(app.getHttpServer()).get(`/contacts/${contact.id}`);

        expect(response.status).toBe(401);
    });

    it('retorna um contato do próprio usuário', async () => {
        const contact = await createContact(prisma, anaId, {
            name: 'Bruno Lima',
            notes: 'Colega',
            phones: ['65999990001'],
            emails: ['bruno@email.com'],
        });

        const response = await getContact(contact.id);

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            id: contact.id,
            name: 'Bruno Lima',
            notes: 'Colega',
            phones: [{ number: '65999990001' }],
            emails: [{ address: 'bruno@email.com' }],
        });
    });

    it('retorna 404 para contato de outro usuário (isolamento)', async () => {
        const betosContact = await createContact(prisma, betoId, { name: 'Diego', emails: ['diego@email.com'] });

        const response = await getContact(betosContact.id);

        expect(response.status).toBe(404);
    });

    it('retorna 404 para contato inexistente', async () => {
        const response = await getContact(randomUUID());

        expect(response.status).toBe(404);
    });

    it('retorna 400 para id mal formatado', async () => {
        const response = await getContact('nao-e-um-uuid');

        expect(response.status).toBe(400);
    });
});