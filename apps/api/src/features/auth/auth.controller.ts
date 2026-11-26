import { Body, Controller, HttpCode, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { LoginCommand } from './login/login.command';
import { LoginDto } from './login/login.dto';
import { LoginHandler } from './login/login.handler';
import { setAuthCookies } from '../../shared/auth/auth-cookies';

@Controller('auth')
export class AuthController {
    constructor(private readonly loginHandler: LoginHandler) {}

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
}