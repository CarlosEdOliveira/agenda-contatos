import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createHash } from 'node:crypto';
import { PrismaService } from '../../src/shared/prisma/prisma.service';
import { createTestApp } from '../utils/test-app';
import { createUser, resetDatabase } from '../utils/db';
import { getCookie } from '../utils/cookies';

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

describe('POST /auth/refresh', () => {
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
        await app?.close();
    });

    const loginAndGetRefresh = async () => {
        const response = await request(app.getHttpServer())
            .post('/auth/login')
            .send({ email: ana.email, password: ana.password })
            .expect(200);
        return getCookie(response, 'refresh_token')!.value;
    };

    const refresh = (token?: string) => {
        const req = request(app.getHttpServer()).post('/auth/refresh');
        return token ? req.set('Cookie', [`refresh_token=${token}`]) : req;
    };

    it('emite um novo par de tokens com refresh válido', async () => {
        const oldRefresh = await loginAndGetRefresh();

        const response = await refresh(oldRefresh);

        expect(response.status).toBe(204);
        const access = getCookie(response, 'access_token');
        const newRefresh = getCookie(response, 'refresh_token');
        expect(access?.value).toBeTruthy();
        expect(newRefresh?.value).toBeTruthy();
        expect(newRefresh!.value).not.toBe(oldRefresh);
    });

    it('o novo access token dá acesso a rotas protegidas', async () => {
        const oldRefresh = await loginAndGetRefresh();
        const response = await refresh(oldRefresh);
        const access = getCookie(response, 'access_token')!.value;

        const me = await request(app.getHttpServer())
            .get('/auth/me')
            .set('Cookie', [`access_token=${access}`]);

        expect(me.status).toBe(200);
        expect(me.body.email).toBe(ana.email);
    });

    it('rotaciona: substitui o refresh antigo pelo novo no banco', async () => {
        const oldRefresh = await loginAndGetRefresh();

        const response = await refresh(oldRefresh);
        const newRefresh = getCookie(response, 'refresh_token')!.value;

        const tokens = await prisma.refreshToken.findMany();
        expect(tokens).toHaveLength(1);
        expect(tokens[0].tokenHash).toBe(sha256(newRefresh));
    });

    it('recusa o refresh antigo depois de usado', async () => {
        const oldRefresh = await loginAndGetRefresh();
        await refresh(oldRefresh).expect(204);

        const response = await refresh(oldRefresh);

        expect(response.status).toBe(401);
    });

    it('recusa requisição sem cookie de refresh', async () => {
        const response = await refresh();

        expect(response.status).toBe(401);
    });

    it('recusa refresh token desconhecido', async () => {
        const response = await refresh('token-que-nunca-existiu');

        expect(response.status).toBe(401);
    });

    it('recusa refresh token expirado', async () => {
        const oldRefresh = await loginAndGetRefresh();
        await prisma.refreshToken.updateMany({
            data: { expiresAt: new Date(Date.now() - 1000) },
        });

        const response = await refresh(oldRefresh);

        expect(response.status).toBe(401);
    });
});