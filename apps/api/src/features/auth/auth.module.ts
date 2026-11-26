import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { LoginHandler } from './login/login.handler';
import { LogoutHandler } from './logout/logout-handler';
import { GetMeHandler } from './me/get-me.handler';
import { RefreshTokensHandler } from './refresh/refresh-tokens.handler';
import { TokenService } from '../../shared/auth/token.service';

@Module({
    controllers: [AuthController],
    providers: [
        LoginHandler,
        GetMeHandler,
        RefreshTokensHandler,
        LogoutHandler,
        TokenService,
    ],
})
export class AuthModule {}