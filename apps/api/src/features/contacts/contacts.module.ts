import { Module } from '@nestjs/common';
import { ContactsController } from './contacts.controller';
import { CreateContactHandler } from './create-contact/create-contact.handler';
import { GetContactHandler } from './get-contact/get-contact.handler';

@Module({
    controllers: [ContactsController],
    providers: [CreateContactHandler, GetContactHandler],
})
export class ContactsModule {}