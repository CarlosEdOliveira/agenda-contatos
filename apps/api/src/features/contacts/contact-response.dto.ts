export class PhoneResponse {
    number!: string;
}

export class EmailResponse {
    address!: string;
}

export class ContactResponse {
    id!: string;
    name!: string;
    notes!: string | null;
    phones!: PhoneResponse[];
    emails!: EmailResponse[];
}

export class ContactListResponse {
    items!: ContactResponse[];
    total!: number;
    page!: number;
    pageSize!: number;
}