import { Module } from '@nestjs/common';
import { AuthModule } from './features/auth/auth.module';
import { ContactsModule } from './features/contacts/contacts.module';
import { SharedAuthModule } from './shared/auth/shared-auth.module';
import { PrismaModule } from './shared/prisma/prisma.module';

@Module({
  imports: [PrismaModule, SharedAuthModule, AuthModule, ContactsModule],
})
export class AppModule {}