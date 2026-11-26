"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { api, ApiError } from "@/lib/api";
import type { User } from "@/lib/types";

const inputClass = "w-full rounded border border-line bg-surface px-3 py-2 focus:border-primary-500 focus:outline-none";

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();
        setError(null);
        setLoading(true);

        try {
            await api<User>("/auth/login", { method: "POST", body: { email, password } });
            router.replace("/contacts");
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "Não foi possível conectar. Tente novamente.");
            setLoading(false);
        }
    }

  return (
        <main className="relative flex min-h-screen items-center justify-center p-4">
            <div className="absolute right-4 top-4">
                <ThemeToggle />
            </div>

        <form
            onSubmit={handleSubmit}
            className="w-full max-w-sm space-y-4 rounded-lg border border-line bg-surface p-6 shadow-sm"
        >
            <h1 className="text-2xl font-semibold">Agenda de Contatos</h1>

            <div className="space-y-1">
                <label htmlFor="email" className="block text-sm font-medium">E-mail</label>
                <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                />
            </div>

            <div className="space-y-1">
                <label htmlFor="password" className="block text-sm font-medium">Senha</label>
                <input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputClass}
                />
            </div>

            {error && (
                <p role="alert" className="rounded bg-danger-soft px-3 py-2 text-sm text-danger">
                    {error}
                </p>
            )}

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded bg-primary-600 py-2 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                >
                    {loading ? "Entrando..." : "Entrar"}
                </button>
            </form>
        </main>
  );
}