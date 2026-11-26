import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './features/auth/auth.module';
import { PrismaModule } from './shared/prisma/prisma.module';
import { SharedAuthModule } from './shared/auth/shared-auth.module';

@Module({
  imports: [PrismaModule, SharedAuthModule, AuthModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}