export type User = {
    id: string;
    name: string;
    email: string;
};

export type Contact = {
    id: string;
    name: string;
    notes: string | null;
    phones: { number: string }[];
    emails: { address: string }[];
};

export type ContactInput = {
    name: string;
    notes?: string;
    phones: { number: string }[];
    emails: { address: string }[];
};

export type ContactList = {
    items: Contact[];
    total: number;
    page: number;
    pageSize: number;
};