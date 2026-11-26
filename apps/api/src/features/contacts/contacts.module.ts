import { Module } from '@nestjs/common';
import { ContactsController } from './contacts.controller';
import { CreateContactHandler } from './create-contact/create-contact.handler';
import { DeleteContactHandler } from './delete-contact/delete-contact.handler';
import { GetContactHandler } from './get-contact/get-contact.handler';
import { ListContactsHandler } from './list-contact/list-contacts.handler';
import { UpdateContactHandler } from './update-contact/update-contact.handler';

@Module({
    controllers: [ContactsController],
    providers: [
        CreateContactHandler,
        GetContactHandler,
        ListContactsHandler,
        UpdateContactHandler,
        DeleteContactHandler,
    ],
})
export class ContactsModule {}