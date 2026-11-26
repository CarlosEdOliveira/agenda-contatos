import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards, } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AccessTokenGuard } from '../../shared/auth/access-token.guard';
import { clearAuthCookies, REFRESH_COOKIE, setAuthCookies, } from '../../shared/auth/auth-cookies';
import { CurrentUserId } from '../../shared/auth/current-user-id.decorator';
import { LoginCommand } from './login/login.command';
import { LoginDto } from './login/login.dto';
import { LoginHandler } from './login/login.handler';
import { LogoutCommand } from './logout/logout-command';
import { LogoutHandler } from './logout/logout-handler';
import { GetMeHandler } from './me/get-me.handler';
import { GetMeQuery } from './me/get-me.query';
import { RefreshTokensCommand } from './refresh/refresh-tokens.command';
import { RefreshTokensHandler } from './refresh/refresh-tokens.handler';

@Controller('auth')
export class AuthController {
    constructor(
        private readonly loginHandler: LoginHandler,
        private readonly getMeHandler: GetMeHandler,
        private readonly refreshTokensHandler: RefreshTokensHandler,
        private readonly logoutHandler: LogoutHandler,
    ) {}

    @Post('login')
    @HttpCode(200)
    async login(
        @Body() dto: LoginDto,
        @Res({ passthrough: true }) res: Response,
    ) {
        const result = await this.loginHandler.execute(
            new LoginCommand(dto.email, dto.password),
        );

            setAuthCookies(res, result.tokens);
        return result.user;
    }

    @Get('me')
    @UseGuards(AccessTokenGuard)
    me(@CurrentUserId() userId: string) {
        return this.getMeHandler.execute(new GetMeQuery(userId));
    }

    @Post('refresh')
    @HttpCode(204)
    async refresh(
        @Req() req: Request,
        @Res({ passthrough: true }) res: Response,
    ) {
        const tokens = await this.refreshTokensHandler.execute(
            new RefreshTokensCommand(req.cookies?.[REFRESH_COOKIE]),
        );

        setAuthCookies(res, tokens);
    }

    @Post('logout')
    @HttpCode(204)
    async logout(
        @Req() req: Request,
        @Res({ passthrough: true }) res: Response,
    ) {
        await this.logoutHandler.execute(
            new LogoutCommand(req.cookies?.[REFRESH_COOKIE]),
        );

        clearAuthCookies(res);
    }
}