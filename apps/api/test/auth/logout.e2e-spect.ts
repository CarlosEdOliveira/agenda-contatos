import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../../src/shared/prisma/prisma.service';
import { createTestApp } from '../utils/test-app';
import { createUser, resetDatabase } from '../utils/db';
import { getCookie } from '../utils/cookies';

describe('POST /auth/logout', () => {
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

    const logout = (token?: string) => {
        const req = request(app.getHttpServer()).post('/auth/logout');
        return token ? req.set('Cookie', [`refresh_token=${token}`]) : req;
    };

    it('apaga o refresh token do banco', async () => {
        const token = await loginAndGetRefresh();

        const response = await logout(token);

        expect(response.status).toBe(204);
        expect(await prisma.refreshToken.count()).toBe(0);
    });

    it('limpa os dois cookies', async () => {
        const token = await loginAndGetRefresh();

        const response = await logout(token);

    
        for (const name of ['access_token', 'refresh_token']) {
            const cookie = getCookie(response, name);
            expect(cookie).toBeDefined();
            expect(cookie!.value).toBe('');
            expect(cookie!.raw).toMatch(/Expires=Thu, 01 Jan 1970/i);
        }
    });

    it('impede usar o refresh token depois do logout', async () => {
        const token = await loginAndGetRefresh();
        await logout(token).expect(204);

        const response = await request(app.getHttpServer())
            .post('/auth/refresh')
            .set('Cookie', [`refresh_token=${token}`]);

        expect(response.status).toBe(401);
    });

    it('responde 204 mesmo sem sessão (idempotente)', async () => {
        const response = await logout();

        expect(response.status).toBe(204);
    });

    it('não afeta outras sessões do mesmo usuário', async () => {
        const sessionA = await loginAndGetRefresh();
        await loginAndGetRefresh();

        await logout(sessionA).expect(204);

        expect(await prisma.refreshToken.count()).toBe(1);
    });
});