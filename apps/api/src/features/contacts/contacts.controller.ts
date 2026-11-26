import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards, } from '@nestjs/common';
import { AccessTokenGuard } from '../../shared/auth/access-token.guard';
import { CurrentUserId } from '../../shared/auth/current-user-id.decorator';
import { CreateContactCommand } from './create-contact/create-contact.command';
import { CreateContactDto } from './create-contact/create-contact.dto';
import { CreateContactHandler } from './create-contact/create-contact.handler';
import { GetContactHandler } from './get-contact/get-contact.handler';
import { GetContactQuery } from './get-contact/get-contact.query';

@Controller('contacts')
@UseGuards(AccessTokenGuard)
export class ContactsController {
    constructor(
        private readonly createContactHandler: CreateContactHandler,
        private readonly getContactHandler: GetContactHandler,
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
}