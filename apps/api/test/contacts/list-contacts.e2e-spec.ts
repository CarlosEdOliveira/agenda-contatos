import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../../src/shared/prisma/prisma.service';
import { createTestApp } from '../utils/test-app';
import { createContact, createUser, resetDatabase } from '../utils/db';
import { loginAs } from '../utils/auth';

describe('GET /contacts', () => {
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

        await createContact(prisma, anaId, { name: 'Diego Alves', emails: ['diego@email.com'] });
        await createContact(prisma, anaId, {
            name: 'Bruno Lima',
            phones: ['65999990001'],
            emails: ['bruno@email.com'],
        });
        await createContact(prisma, anaId, {
            name: 'Carla Souza',
            phones: ['6533330002'],
            emails: ['carla@trabalho.com'],
        });

        await createContact(prisma, betoId, { name: 'Bruno do Beto', phones: ['65999990001'] });
    });

    afterAll(async () => {
        await app?.close();
    });

    const list = (query: Record<string, string | number> = {}) =>
        request(app.getHttpServer()).get('/contacts').query(query).set('Cookie', anaCookies);

    const names = (body: { items: { name: string }[] }) => body.items.map((c) => c.name);

    it('exige autenticação', async () => {
        const response = await request(app.getHttpServer()).get('/contacts');

        expect(response.status).toBe(401);
    });

    it('lista apenas os contatos do usuário, em ordem alfabética', async () => {
        const response = await list();

        expect(response.status).toBe(200);
        expect(names(response.body)).toEqual(['Bruno Lima', 'Carla Souza', 'Diego Alves']);
        expect(response.body).toMatchObject({ total: 3, page: 1, pageSize: 20 });
    });

    it('devolve cada contato no formato completo', async () => {
        const response = await list({ search: 'Bruno' });

        expect(response.body.items[0]).toEqual({
            id: expect.any(String),
            name: 'Bruno Lima',
            notes: null,
            phones: [{ number: '65999990001' }],
            emails: [{ address: 'bruno@email.com' }],
        });
    });

    describe('busca', () => {
        it('por trecho do nome, sem diferenciar maiúsculas', async () => {
            const response = await list({ search: 'BRU' });

            expect(names(response.body)).toEqual(['Bruno Lima']);
        expect(response.body.total).toBe(1);
        });

        it('por trecho do e-mail, sem diferenciar maiúsculas', async () => {
            const response = await list({ search: 'TRABALHO' });

            expect(names(response.body)).toEqual(['Carla Souza']);
        });

        it('por telefone, desconsiderando a formatação', async () => {
            const response = await list({ search: '(65) 3333' });

            expect(names(response.body)).toEqual(['Carla Souza']);
        });

        it('por telefone, sem trazer contatos de outro usuário', async () => {
            const response = await list({ search: '6599999' });

            expect(names(response.body)).toEqual(['Bruno Lima']);
        });

        it('não repete o contato quando mais de um telefone corresponde', async () => {
            await createContact(prisma, anaId, {
                name: 'Elisa Dois Telefones',
                phones: ['66911110001', '66911110002'],
            });

            const response = await list({ search: '669111' });

            expect(names(response.body)).toEqual(['Elisa Dois Telefones']);
            expect(response.body.total).toBe(1);
        });

        it('retorna lista vazia quando nada corresponde', async () => {
            const response = await list({ search: 'inexistente' });

            expect(response.status).toBe(200);
            expect(response.body).toMatchObject({ items: [], total: 0 });
        });

        it('busca vazia equivale a listar tudo', async () => {
            const response = await list({ search: '' });

            expect(response.body.total).toBe(3);
        });
    });

    describe('paginação', () => {
        it('devolve a página pedida e o total geral', async () => {
            const page1 = await list({ page: 1, pageSize: 2 });
            const page2 = await list({ page: 2, pageSize: 2 });

            expect(names(page1.body)).toEqual(['Bruno Lima', 'Carla Souza']);
            expect(names(page2.body)).toEqual(['Diego Alves']);
            expect(page1.body).toMatchObject({ total: 3, page: 1, pageSize: 2 });
            expect(page2.body).toMatchObject({ total: 3, page: 2, pageSize: 2 });
        });

        it('página além do fim devolve lista vazia', async () => {
            const response = await list({ page: 5, pageSize: 2 });

            expect(response.status).toBe(200);
            expect(response.body).toMatchObject({ items: [], total: 3 });
        });

        it('combina busca e paginação', async () => {
            const response = await list({ search: 'email.com', page: 1, pageSize: 1 });

            expect(names(response.body)).toEqual(['Bruno Lima']);
            expect(response.body.total).toBe(2);
        });

        it.each([
            ['page = 0', { page: 0 }],
            ['page negativa', { page: -1 }],
            ['page não numérica', { page: 'abc' }],
            ['pageSize = 0', { pageSize: 0 }],
            ['pageSize acima do máximo', { pageSize: 101 }],
        ])('retorna 400 para %s', async (_caso, query) => {
            const response = await list(query);

            expect(response.status).toBe(400);
        });
    });
});