export class CreateContactCommand {
    constructor(
        public readonly userId: string,
        public readonly name: string,
        public readonly notes: string | undefined,
        public readonly phones: string[],
        public readonly emails: string[],
    ) {}
}