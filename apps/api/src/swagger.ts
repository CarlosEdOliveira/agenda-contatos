import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ACCESS_COOKIE } from './shared/auth/auth-cookies';

export function setupSwagger(app: INestApplication) {
    const config = new DocumentBuilder()
        .setTitle('Agenda de Contatos API')
        .setDescription(
            'Para testar as rotas protegidas: execute POST /auth/login com um usuário do seed. ' +
            'Os cookies de sessão ficam salvos no navegador e passam a ser enviados nas demais requisições.',
        )
        .setVersion('1.0')
        .addCookieAuth(ACCESS_COOKIE)
        .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document);
}