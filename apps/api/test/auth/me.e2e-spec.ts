import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { PrismaService } from '../../src/shared/prisma/prisma.service';
import { createTestApp } from '../utils/test-app';
import { createUser, resetDatabase } from '../utils/db';
import { loginAs } from '../utils/auth';

describe('GET /auth/me', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let jwt: JwtService;

    const ana = { name: 'Ana Teste', email: 'ana@teste.com', password: 'Senha@123' };

    beforeAll(async () => {
        app = await createTestApp();
        prisma = app.get(PrismaService);
        jwt = app.get(JwtService, { strict: false });
    });

    beforeEach(async () => {
        await resetDatabase(prisma);
    });

    afterAll(async () => {
        await app.close();
    });

    const me = () => request(app.getHttpServer()).get('/auth/me');

    it('retorna o usuário autenticado', async () => {
        const user = await createUser(prisma, ana);
        const cookies = await loginAs(app, ana.email, ana.password);

        const response = await me().set('Cookie', cookies);

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ id: user.id, name: ana.name, email: ana.email });
    });

    it('recusa requisição sem cookie de acesso', async () => {
        const response = await me();

        expect(response.status).toBe(401);
    });

    it('recusa token com assinatura inválida', async () => {
        const user = await createUser(prisma, ana);
        const forged = await jwt.signAsync({ sub: user.id }, { secret: 'outro-segredo' });

        const response = await me().set('Cookie', [`access_token=${forged}`]);

        expect(response.status).toBe(401);
    });

    it('recusa token que não é um JWT', async () => {
        const response = await me().set('Cookie', ['access_token=qualquer-coisa']);

        expect(response.status).toBe(401);
    });

    it('recusa token válido de um usuário que não existe mais', async () => {
        const user = await createUser(prisma, ana);
        const cookies = await loginAs(app, ana.email, ana.password);
        await prisma.user.delete({ where: { id: user.id } });

        const response = await me().set('Cookie', cookies);

        expect(response.status).toBe(401);
    });
});