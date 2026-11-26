"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";
import { ThemeToggle } from "./theme-toggle";

export function AppHeader() {
    const [user, setUser] = useState<User | null>(null);

    useEffect(() => {
        api<User>("/auth/me").then(setUser).catch(() => {});
    }, []);

    async function handleLogout() {
        await api("/auth/logout", { method: "POST" }).catch(() => {});
        window.location.href = "/login";
    }

    return (
        <header className="flex items-center justify-between border-b border-line pb-4">
            <Link href="/contacts" className="text-2xl font-semibold">
                Agenda
            </Link>
            <div className="flex items-center gap-3">
                {user && <span className="text-sm text-muted">{user.name}</span>}
                <ThemeToggle />
                <button onClick={handleLogout} className="text-sm text-accent hover:underline">
                    Sair
                </button>
            </div>
        </header>
    );
}