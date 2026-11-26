import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../src/shared/prisma/prisma.service';
import { createTestApp } from '../utils/test-app';
import { createContact, createUser, resetDatabase } from '../utils/db';
import { loginAs } from '../utils/auth';

describe('PUT /contacts/:id', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let anaId: string;
    let betoId: string;
    let anaCookies: string[];

    const ana = { name: 'Ana Teste', email: 'ana@teste.com', password: 'Senha@123' };
    const beto = { name: 'Beto Teste', email: 'beto@teste.com', password: 'Senha@123' };

    const updatedData = {
        name: 'Bruno Lima Atualizado',
        notes: 'Nova observação',
        phones: [{ number: '65988887777' }],
        emails: [{ address: 'novo@email.com' }],
    };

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

    const update = (id: string, body: object) =>
        request(app.getHttpServer()).put(`/contacts/${id}`).set('Cookie', anaCookies).send(body);

    it('exige autenticação', async () => {
        const contact = await createContact(prisma, anaId, { name: 'Bruno', phones: ['65999990001'] });

        const response = await request(app.getHttpServer())
            .put(`/contacts/${contact.id}`)
            .send(updatedData);

        expect(response.status).toBe(401);
    });

    it('atualiza o contato e devolve o resultado', async () => {
        const contact = await createContact(prisma, anaId, {
            name: 'Bruno Lima',
            notes: 'Antiga',
            phones: ['65999990001'],
            emails: ['bruno@email.com'],
        });

        const response = await update(contact.id, updatedData);

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            id: contact.id,
            name: 'Bruno Lima Atualizado',
            notes: 'Nova observação',
            phones: [{ number: '65988887777' }],
            emails: [{ address: 'novo@email.com' }],
        });
    });

    it('substitui os telefones e e-mails antigos (não acumula)', async () => {
        const contact = await createContact(prisma, anaId, {
            name: 'Bruno Lima',
            phones: ['65999990001', '6533330001'],
            emails: ['bruno@email.com'],
        });

        await update(contact.id, updatedData).expect(200);

        const phones = await prisma.contactPhone.findMany({ where: { contactId: contact.id } });
        const emails = await prisma.contactEmail.findMany({ where: { contactId: contact.id } });
        expect(phones.map((p) => p.number)).toEqual(['65988887777']);
        expect(emails.map((e) => e.address)).toEqual(['novo@email.com']);
    });

    it('remove as observações quando não são enviadas', async () => {
        const contact = await createContact(prisma, anaId, {
            name: 'Bruno Lima',
            notes: 'Será removida',
            phones: ['65999990001'],
        });

        const response = await update(contact.id, {
            name: 'Bruno Lima',
            phones: [{ number: '65999990001' }],
        });

        expect(response.status).toBe(200);
        expect(response.body.notes).toBeNull();
    });

    it('aplica as mesmas normalizações da criação', async () => {
        const contact = await createContact(prisma, anaId, { name: 'Bruno', phones: ['65999990001'] });

        const response = await update(contact.id, {
            name: '  Bruno  ',
            phones: [{ number: '(65) 98888-7777' }],
            emails: [{ address: ' NOVO@Email.com ' }],
        });

        expect(response.body).toMatchObject({
            name: 'Bruno',
            phones: [{ number: '65988887777' }],
            emails: [{ address: 'novo@email.com' }],
        });
    });

    it('retorna 404 para contato de outro usuário e não altera nada (isolamento)', async () => {
        const betosContact = await createContact(prisma, betoId, {
            name: 'Diego',
            emails: ['diego@email.com'],
        });

        const response = await update(betosContact.id, updatedData);

        expect(response.status).toBe(404);
        const unchanged = await prisma.contact.findUnique({
            where: { id: betosContact.id },
            include: { emails: true },
        });
        expect(unchanged?.name).toBe('Diego');
        expect(unchanged?.emails.map((e) => e.address)).toEqual(['diego@email.com']);
    });

    it('retorna 404 para contato inexistente', async () => {
        const response = await update(randomUUID(), updatedData);

       expect(response.status).toBe(404);
    });

    it('retorna 400 para id mal formatado', async () => {
        const response = await update('nao-e-um-uuid', updatedData);

        expect(response.status).toBe(400);
    });

    it('retorna 400 sem nenhum meio de contato e mantém os dados', async () => {
        const contact = await createContact(prisma, anaId, { name: 'Bruno', phones: ['65999990001'] });

        const response = await update(contact.id, { name: 'Bruno', phones: [], emails: [] });

        expect(response.status).toBe(400);
        const phones = await prisma.contactPhone.findMany({ where: { contactId: contact.id } });
        expect(phones).toHaveLength(1);
    });
});