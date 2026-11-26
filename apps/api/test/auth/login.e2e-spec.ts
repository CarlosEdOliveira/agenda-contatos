import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createHash } from 'node:crypto';
import { PrismaService } from '../../src/shared/prisma/prisma.service';
import { createTestApp } from '../utils/test-app';
import { createUser, resetDatabase } from '../utils/db';
import { getCookie } from '../utils/cookies';

describe('POST /auth/login', () => {
    let app: INestApplication;
    let prisma: PrismaService;

    const ana = { name: 'Ana Teste', email: 'ana@teste.com', password: 'Senha@123' };

    beforeAll(async () => {
        app = await createTestApp();
        prisma = app.get(PrismaService);
    });

    beforeEach(async () => {
        await resetDatabase(prisma);
        await createUser(prisma, ana);
    });

    afterAll(async () => {
        await app.close();
    });

    const login = (body: object) => request(app.getHttpServer()).post('/auth/login').send(body);

    it('autentica com credenciais válidas e retorna os dados públicos do usuário', async () => {
        const response = await login({ email: ana.email, password: ana.password });

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            id: expect.any(String),
            name: ana.name,
            email: ana.email,
        });
        expect(response.body).not.toHaveProperty('passwordHash');
    });

    it('define os cookies de access e refresh token como httpOnly', async () => {
        const response = await login({ email: ana.email, password: ana.password });

        const access = getCookie(response, 'access_token');
        const refresh = getCookie(response, 'refresh_token');

        expect(access).toBeDefined();
        expect(refresh).toBeDefined();
        expect(access!.raw).toMatch(/HttpOnly/i);
        expect(refresh!.raw).toMatch(/HttpOnly/i);
        expect(access!.raw).toMatch(/SameSite=Lax/i);
        expect(refresh!.raw).toMatch(/SameSite=Lax/i);
    });

    it('aceita o e-mail com letras maiúsculas', async () => {
        const response = await login({ email: 'ANA@Teste.COM', password: ana.password });

        expect(response.status).toBe(200);
    });

    it('grava apenas o hash do refresh token no banco', async () => {
        const response = await login({ email: ana.email, password: ana.password });
        const refresh = getCookie(response, 'refresh_token')!;

        const tokens = await prisma.refreshToken.findMany();
        const expectedHash = createHash('sha256').update(refresh.value).digest('hex');

        expect(tokens).toHaveLength(1);
        expect(tokens[0].tokenHash).not.toBe(refresh.value);
        expect(tokens[0].tokenHash).toBe(expectedHash);
        expect(tokens[0].expiresAt.getTime()).toBeGreaterThan(Date.now());
    });

    it('recusa senha incorreta com mensagem genérica', async () => {
        const response = await login({ email: ana.email, password: 'senha-errada' });

        expect(response.status).toBe(401);
        expect(response.body.message).toBe('Credenciais inválidas');
        expect(getCookie(response, 'access_token')).toBeUndefined();
    });

    it('recusa e-mail inexistente com a mesma mensagem genérica', async () => {
        const response = await login({ email: 'ninguem@teste.com', password: ana.password });

        expect(response.status).toBe(401);
        expect(response.body.message).toBe('Credenciais inválidas');
    });

    it.each([
        ['corpo vazio', {}],
        ['e-mail ausente', { password: ana.password }],
        ['senha ausente', { email: ana.email }],
        ['e-mail mal formatado', { email: 'nao-e-email', password: ana.password }],
        ['campo extra', { email: ana.email, password: ana.password, admin: true }],
    ])('retorna 400 para %s', async (_caso, body) => {
        const response = await login(body);

        expect(response.status).toBe(400);
    });
});