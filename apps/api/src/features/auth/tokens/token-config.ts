export const accessTokenTtlSeconds = () => Number(process.env.JWT_ACCESS_TTL_MINUTES ?? 30) * 60;

export const refreshTokenTtlMs = () => Number(process.env.REFRESH_TOKEN_TTL_MINUTES ?? 60) * 60 * 1000;