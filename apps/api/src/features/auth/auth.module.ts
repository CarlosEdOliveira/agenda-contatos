import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { LoginHandler } from './login/login.handler';
import { GetMeHandler } from './me/get-me.handler';
import { TokenService } from '../../shared/auth/token.service';

@Module({
  controllers: [AuthController],
  providers: [LoginHandler, GetMeHandler, TokenService],
})
export class AuthModule {}