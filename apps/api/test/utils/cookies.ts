import type { Response } from 'supertest';

export function getCookie(res: Response, name: string) {
    const header = res.headers['set-cookie'] as unknown as string[] | undefined;
    const raw = header?.find((c) => c.startsWith(`${name}=`));
    if (!raw) return undefined;

    const value = decodeURIComponent(raw.split(';')[0].slice(name.length + 1));
    return { value, raw };
}