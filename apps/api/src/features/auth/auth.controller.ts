import { Body, Controller, Get, HttpCode, Post, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { AccessTokenGuard } from '../../shared/auth/access-token.guard';
import { setAuthCookies } from '../../shared/auth/auth-cookies';
import { CurrentUserId } from '../../shared/auth/current-user-id.decorator';
import { LoginCommand } from './login/login.command';
import { LoginDto } from './login/login.dto';
import { LoginHandler } from './login/login.handler';
import { GetMeHandler } from './me/get-me.handler';
import { GetMeQuery } from './me/get-me.query';

@Controller('auth')
export class AuthController {
    constructor(
        private readonly loginHandler: LoginHandler,
        private readonly getMeHandler: GetMeHandler,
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
}