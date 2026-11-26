export class ApiError extends Error {
    constructor(
        public readonly status: number,
        message: string,
    ) {
        super(message);
    }
}

const NO_REFRESH = ["/auth/login", "/auth/refresh", "/auth/logout"];

let refreshInFlight: Promise<boolean> | null = null;

function refreshSession(): Promise<boolean> {
    refreshInFlight ??= fetch("/api/auth/refresh", { method: "POST" })
        .then((response) => response.ok)
        .catch(() => false)
        .finally(() => {
            refreshInFlight = null;
        });
    return refreshInFlight;
}

function errorMessage(data: unknown): string {
    const message = (data as { message?: string | string[] } | null)?.message;
    if (Array.isArray(message)) return message.join(". ");
    return message ?? "Erro inesperado. Tente novamente.";
}

type Options = { method?: string; body?: unknown };

export async function api<T = void>(
    path: string,
    options: Options = {},
    canRetry = true,
): Promise<T> {
    const response = await fetch(`/api${path}`, {
        method: options.method ?? "GET",
        headers: options.body ? { "Content-Type": "application/json" } : undefined,
        body: options.body ? JSON.stringify(options.body) : undefined,
        cache: "no-store",
    });

    if (response.status === 401 && canRetry && !NO_REFRESH.includes(path)) {
        if (await refreshSession()) {
            return api<T>(path, options, false);
        }
        window.location.href = "/login";
        throw new ApiError(401, "Sua sessão expirou. Entre novamente.");
    }

    if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new ApiError(response.status, errorMessage(data));
    }

    if (response.status === 204) {
        return undefined as T;
    }

    return response.json() as Promise<T>;
}