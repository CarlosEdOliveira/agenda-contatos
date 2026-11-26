import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query, UseGuards, } from '@nestjs/common';
import { ApiBadRequestResponse, ApiCookieAuth, ApiCreatedResponse, ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse, } from '@nestjs/swagger';
import { AccessTokenGuard } from '../../shared/auth/access-token.guard';
import { CurrentUserId } from '../../shared/auth/current-user-id.decorator';
import { ContactListResponse, ContactResponse } from './contact-response.dto';
import { CreateContactCommand } from './create-contact/create-contact.command';
import { CreateContactDto } from './create-contact/create-contact.dto';
import { CreateContactHandler } from './create-contact/create-contact.handler';
import { DeleteContactCommand } from './delete-contact/delete-contact.command';
import { DeleteContactHandler } from './delete-contact/delete-contact.handler';
import { GetContactHandler } from './get-contact/get-contact.handler';
import { GetContactQuery } from './get-contact/get-contact.query';
import { ListContactsDto } from './list-contact/list-contacts.dto';
import { ListContactsHandler } from './list-contact/list-contacts.handler';
import { ListContactsQuery } from './list-contact/list-contacts.query';
import { UpdateContactCommand } from './update-contact/update-contact.command';
import { UpdateContactDto } from './update-contact/update-contact.dto';
import { UpdateContactHandler } from './update-contact/update-contact.handler';

@ApiTags('contacts')
@ApiCookieAuth()
@ApiUnauthorizedResponse({ description: 'Sem sessão válida' })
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

    @Get()
    @ApiOperation({ summary: 'Lista os contatos do usuário, com busca por nome, e-mail ou telefone' })
    @ApiOkResponse({ type: ContactListResponse })
    @ApiBadRequestResponse({ description: 'Parâmetros de paginação inválidos' })
    list(@CurrentUserId() userId: string, @Query() dto: ListContactsDto) {
        return this.listContactsHandler.execute(
            new ListContactsQuery(userId, dto.search, dto.page, dto.pageSize),
        );
    }

    @Post()
    @ApiOperation({ summary: 'Cria um contato (exige ao menos um telefone ou e-mail)' })
    @ApiCreatedResponse({ type: ContactResponse })
    @ApiBadRequestResponse({ description: 'Dados inválidos' })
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
    @ApiOperation({ summary: 'Busca um contato do usuário' })
    @ApiOkResponse({ type: ContactResponse })
    @ApiNotFoundResponse({ description: 'Não existe ou pertence a outro usuário' })
    findOne(
        @CurrentUserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        return this.getContactHandler.execute(new GetContactQuery(userId, id));
    }

    @Put(':id')
    @ApiOperation({ summary: 'Substitui os dados do contato (telefones e e-mails inclusive)' })
    @ApiOkResponse({ type: ContactResponse })
    @ApiBadRequestResponse({ description: 'Dados inválidos' })
    @ApiNotFoundResponse({ description: 'Não existe ou pertence a outro usuário' })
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
    @ApiOperation({ summary: 'Exclui o contato' })
    @ApiNoContentResponse({ description: 'Excluído' })
    @ApiNotFoundResponse({ description: 'Não existe ou pertence a outro usuário' })
    async remove(
        @CurrentUserId() userId: string,
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        await this.deleteContactHandler.execute(new DeleteContactCommand(userId, id));
    }
}