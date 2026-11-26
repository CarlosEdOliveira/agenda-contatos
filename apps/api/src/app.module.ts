import { Module } from '@nestjs/common';
import { AuthModule } from './features/auth/auth.module';
import { PrismaModule } from './shared/prisma/prisma.module';
import { SharedAuthModule } from './shared/auth/shared-auth.module';

@Module({
  imports: [PrismaModule, SharedAuthModule, AuthModule],
})
export class AppModule {}