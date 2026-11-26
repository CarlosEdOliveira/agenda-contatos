import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards, Query, } from '@nestjs/common';
import { AccessTokenGuard } from '../../shared/auth/access-token.guard';
import { CurrentUserId } from '../../shared/auth/current-user-id.decorator';
import { CreateContactCommand } from './create-contact/create-contact.command';
import { CreateContactDto } from './create-contact/create-contact.dto';
import { CreateContactHandler } from './create-contact/create-contact.handler';
import { GetContactHandler } from './get-contact/get-contact.handler';
import { GetContactQuery } from './get-contact/get-contact.query';
import { ListContactsDto } from './list-contact/list-contacts.dto';
import { ListContactsHandler } from './list-contact/list-contacts.handler';
import { ListContactsQuery } from './list-contact/list-contacts.query';

@Controller('contacts')
@UseGuards(AccessTokenGuard)
export class ContactsController {
    constructor(
        private readonly createContactHandler: CreateContactHandler,
        private readonly getContactHandler: GetContactHandler,
        private readonly listContactsHandler: ListContactsHandler,
    ) {}

    @Post()
    create(@CurrentUserId() userId: string, @Body() dto: CreateContactDto) {
        return this.createContactHandler.execute(
            new CreateContactCommand(
                userId,
                dto.name,
                dto.notes,
                dto.phones.map((p) => p.number),
                dto.emails.map((e) => e.address),
            ),
        );
    }

    @Get(':id')
    findOne(
        @CurrentUserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        return this.getContactHandler.execute(new GetContactQuery(userId, id));
    }

    @Get()
    list(@CurrentUserId() userId: string, @Query() dto: ListContactsDto) {
        return this.listContactsHandler.execute(
            new ListContactsQuery(userId, dto.search, dto.page, dto.pageSize),
        );
    }
}