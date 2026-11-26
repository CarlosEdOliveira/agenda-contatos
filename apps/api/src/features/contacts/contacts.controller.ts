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
import { Delete, HttpCode, Put } from '@nestjs/common';
import { DeleteContactCommand } from './delete-contact/delete-contact.command';
import { DeleteContactHandler } from './delete-contact/delete-contact.handler';
import { UpdateContactCommand } from './update-contact/update-contact.command';
import { UpdateContactDto } from './update-contact/update-contact.dto';
import { UpdateContactHandler } from './update-contact/update-contact.handler';

@Controller('contacts')
@UseGuards(AccessTokenGuard)
export class ContactsController {
    constructor(
        private readonly createContactHandler: CreateContactHandler,
        private readonly getContactHandler: GetContactHandler,
        private readonly listContactsHandler: ListContactsHandler,
        private readonly updateContactHandler: UpdateContactHandler,
        private readonly deleteContactHandler: DeleteContactHandler,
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

    @Put(':id')
    update(
        @CurrentUserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateContactDto,
    ) {
        return this.updateContactHandler.execute(
            new UpdateContactCommand(
                userId,
                id,
                dto.name,
                dto.notes,
                dto.phones.map((p) => p.number),
                dto.emails.map((e) => e.address),
            ),
        );
    }

    @Delete(':id')
    @HttpCode(204)
    async remove(
        @CurrentUserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        await this.deleteContactHandler.execute(new DeleteContactCommand(userId, id));
    }
}