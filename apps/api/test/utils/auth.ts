import { INestApplication } from '@nestjs/common';
import request from 'supertest';

export async function loginAs(
    app: INestApplication,
    email: string,
    password: string,
): Promise<string[]> {
    const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email, password })
        .expect(200);

    return response.headers['set-cookie'] as unknown as string[];
}