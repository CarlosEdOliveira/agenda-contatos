import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../src/shared/prisma/prisma.service';
import { createTestApp } from '../utils/test-app';
import { createContact, createUser, resetDatabase } from '../utils/db';
import { loginAs } from '../utils/auth';

describe('DELETE /contacts/:id', () => {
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

    const remove = (id: string) =>
        request(app.getHttpServer()).delete(`/contacts/${id}`).set('Cookie', anaCookies);

    it('exige autenticação', async () => {
        const contact = await createContact(prisma, anaId, { name: 'Bruno', phones: ['65999990001'] });

        const response = await request(app.getHttpServer()).delete(`/contacts/${contact.id}`);

        expect(response.status).toBe(401);
    });

    it('exclui o contato junto com telefones e e-mails', async () => {
        const contact = await createContact(prisma, anaId, {
            name: 'Bruno',
            phones: ['65999990001'],
            emails: ['bruno@email.com'],
        });

        const response = await remove(contact.id);

        expect(response.status).toBe(204);
        expect(await prisma.contact.findUnique({ where: { id: contact.id } })).toBeNull();
        expect(await prisma.contactPhone.count({ where: { contactId: contact.id } })).toBe(0);
        expect(await prisma.contactEmail.count({ where: { contactId: contact.id } })).toBe(0);
    });

    it('não afeta os outros contatos do usuário', async () => {
        const toDelete = await createContact(prisma, anaId, { name: 'Bruno', phones: ['65999990001'] });
        const toKeep = await createContact(prisma, anaId, { name: 'Carla', phones: ['65999990002'] });

        await remove(toDelete.id).expect(204);

        expect(await prisma.contact.findUnique({ where: { id: toKeep.id } })).not.toBeNull();
    });

    it('retorna 404 para contato de outro usuário e não exclui (isolamento)', async () => {
        const betosContact = await createContact(prisma, betoId, {
            name: 'Diego',
            emails: ['diego@email.com'],
        });

        const response = await remove(betosContact.id);

        expect(response.status).toBe(404);
        expect(await prisma.contact.findUnique({ where: { id: betosContact.id } })).not.toBeNull();
    });

    it('retorna 404 ao excluir o mesmo contato duas vezes', async () => {
        const contact = await createContact(prisma, anaId, { name: 'Bruno', phones: ['65999990001'] });
        await remove(contact.id).expect(204);

        const response = await remove(contact.id);

        expect(response.status).toBe(404);
    });

    it('retorna 400 para id mal formatado', async () => {
        const response = await remove('nao-e-um-uuid');

        expect(response.status).toBe(400);
    });

    it('retorna 404 para contato inexistente', async () => {
        const response = await remove(randomUUID());

        expect(response.status).toBe(404);
    });
});