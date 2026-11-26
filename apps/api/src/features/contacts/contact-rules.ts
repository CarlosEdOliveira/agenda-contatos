import { BadRequestException } from '@nestjs/common';

export function ensureHasContactMethod(phones: string[], emails: string[]) {
    if (phones.length === 0 && emails.length === 0) {
        throw new BadRequestException('Informe pelo menos um telefone ou e-mail');
    }
}