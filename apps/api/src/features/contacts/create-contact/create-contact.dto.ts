import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsEmail, IsNotEmpty, IsOptional, IsString, Length, MaxLength, ValidateNested, } from 'class-validator';

const trim = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;

export class PhoneDto {
    @Transform(({ value }) => (typeof value === 'string' ? value.replace(/\D/g, '') : value))
    @IsString()
    @Length(8, 15, { message: 'Telefone deve ter entre 8 e 15 dígitos' })
    number!: string;
}

export class EmailDto {
    @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
    @IsEmail({}, { message: 'E-mail inválido' })
    @MaxLength(254)
    address!: string;
}

export class CreateContactDto {
    @Transform(trim)
    @IsString()
    @IsNotEmpty({ message: 'Nome é obrigatório' })
    @MaxLength(120)
    name!: string;

    @Transform(trim)
    @IsOptional()
    @IsString()
    @MaxLength(500)
    notes?: string;

    @IsOptional()
    @IsArray()
    @ArrayMaxSize(10)
    @ValidateNested({ each: true })
    @Type(() => PhoneDto)
    phones: PhoneDto[] = [];

    @IsOptional()
    @IsArray()
    @ArrayMaxSize(10)
    @ValidateNested({ each: true })
    @Type(() => EmailDto)
    emails: EmailDto[] = [];
}