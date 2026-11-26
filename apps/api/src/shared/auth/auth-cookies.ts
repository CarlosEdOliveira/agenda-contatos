import type { CookieOptions, Response } from 'express';
import { accessTokenTtlSeconds, refreshTokenTtlMs } from './token-config';

export const ACCESS_COOKIE = 'access_token';
export const REFRESH_COOKIE = 'refresh_token';

const baseOptions: CookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
};

export function setAuthCookies(
    response: Response,
    tokens: { accessToken: string; refreshToken: string },
) {
    response.cookie(ACCESS_COOKIE, tokens.accessToken, {
        ...baseOptions,
        maxAge: accessTokenTtlSeconds() * 1000,
    });
    response.cookie(REFRESH_COOKIE, tokens.refreshToken, {
        ...baseOptions,
        maxAge: refreshTokenTtlMs(),
    });
}

export function clearAuthCookies(response: Response) {
    response.clearCookie(ACCESS_COOKIE, baseOptions);
    response.clearCookie(REFRESH_COOKIE, baseOptions);
}