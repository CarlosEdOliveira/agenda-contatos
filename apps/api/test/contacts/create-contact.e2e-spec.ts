import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../../src/shared/prisma/prisma.service';
import { createTestApp } from '../utils/test-app';
import { createUser, resetDatabase } from '../utils/db';
import { loginAs } from '../utils/auth';

describe('POST /contacts', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let anaId: string;
    let anaCookies: string[];

    const ana = { name: 'Ana Teste', email: 'ana@teste.com', password: 'Senha@123' };
    const beto = { name: 'Beto Teste', email: 'beto@teste.com', password: 'Senha@123' };

    const validContact = {
        name: 'Bruno Lima',
        notes: 'Colega de trabalho',
        phones: [{ number: '65999990001' }],
        emails: [{ address: 'bruno@email.com' }],
    };

    beforeAll(async () => {
        app = await createTestApp();
        prisma = app.get(PrismaService);
    });

    beforeEach(async () => {
        await resetDatabase(prisma);
        anaId = (await createUser(prisma, ana)).id;
        await createUser(prisma, beto);
        anaCookies = await loginAs(app, ana.email, ana.password);
    });

    afterAll(async () => {
        await app?.close();
    });

    const create = (body: object, cookies: string[] = anaCookies) =>
        request(app.getHttpServer()).post('/contacts').set('Cookie', cookies).send(body);

    it('exige autenticação', async () => {
        const response = await request(app.getHttpServer()).post('/contacts').send(validContact);

        expect(response.status).toBe(401);
    });

    it('cria o contato e devolve com telefones e e-mails', async () => {
        const response = await create(validContact);

        expect(response.status).toBe(201);
        expect(response.body).toEqual({
            id: expect.any(String),
            name: 'Bruno Lima',
            notes: 'Colega de trabalho',
            phones: [{ number: '65999990001' }],
            emails: [{ address: 'bruno@email.com' }],
        });
    });

    it('associa o contato ao usuário autenticado', async () => {
        const response = await create(validContact);

        const saved = await prisma.contact.findUnique({ where: { id: response.body.id } });
        expect(saved?.userId).toBe(anaId);
    });

    it('aceita vários telefones e e-mails', async () => {
        const response = await create({
            name: 'Bruno Lima',
            phones: [{ number: '65999990001' }, { number: '6533330001' }],
            emails: [{ address: 'bruno@email.com' }, { address: 'bruno@trabalho.com' }],
        });

        expect(response.status).toBe(201);
        expect(response.body.phones).toHaveLength(2);
        expect(response.body.emails).toHaveLength(2);
    });

    it('aceita contato só com telefone ou só com e-mail', async () => {
        const onlyPhone = await create({ name: 'Só Telefone', phones: [{ number: '65999990001' }], emails: [] });
        const onlyEmail = await create({ name: 'Só E-mail', phones: [], emails: [{ address: 'so@email.com' }] });

        expect(onlyPhone.status).toBe(201);
        expect(onlyEmail.status).toBe(201);
    });

    it('guarda o telefone só com dígitos', async () => {
        const response = await create({ ...validContact, phones: [{ number: '(65) 99999-0001' }] });

        expect(response.status).toBe(201);
        expect(response.body.phones).toEqual([{ number: '65999990001' }]);
    });

    it('guarda o e-mail sem espaços e em minúsculas', async () => {
        const response = await create({ ...validContact, emails: [{ address: '  Bruno@Email.COM ' }] });

        expect(response.status).toBe(201);
        expect(response.body.emails).toEqual([{ address: 'bruno@email.com' }]);
    });

    it('não permite escolher o dono do contato pelo corpo da requisição', async () => {
        const response = await create({ ...validContact, userId: 'qualquer-outro-id' });

        expect(response.status).toBe(400);
    });

    it.each([
        ['sem nenhum meio de contato', { name: 'Sem Contato', phones: [], emails: [] }],
        ['sem nome', { ...validContact, name: undefined }],
        ['nome em branco', { ...validContact, name: '   ' }],
        ['e-mail inválido', { ...validContact, emails: [{ address: 'nao-e-email' }] }],
        ['telefone sem dígitos suficientes', { ...validContact, phones: [{ number: '123' }] }],
        ['telefone com letras', { ...validContact, phones: [{ number: 'abc-defg-hijk' }] }],
    ])('retorna 400 %s', async (_caso, body) => {
        const response = await create(body);

        expect(response.status).toBe(400);
    });
});