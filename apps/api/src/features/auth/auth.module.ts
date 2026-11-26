import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { LoginHandler } from './login/login.handler';
import { TokenService } from '../../shared/auth/token.service';
import { accessTokenTtlSeconds } from '../../shared/auth/token-config';

@Module({
    imports: [
        JwtModule.registerAsync({
            useFactory: () => ({
                secret: process.env.JWT_ACCESS_SECRET,
                signOptions: { expiresIn: accessTokenTtlSeconds() },
            }),
        }),
    ],
    controllers: [AuthController],
    providers: [LoginHandler, TokenService],
})
export class AuthModule {}