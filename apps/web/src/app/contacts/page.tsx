"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";

export default function ContactsPage() {
    const [user, setUser] = useState<User | null>(null);

    useEffect(() => {
        api<User>("/auth/me").then(setUser).catch(() => {});
    }, []);

    async function handleLogout() {
        await api("/auth/logout", { method: "POST" });
        window.location.href = "/login";
    }

    return (
        <main className="mx-auto max-w-3xl p-4">
            <header className="flex items-center justify-between border-b pb-4">
                <h1 className="text-2xl font-semibold">Meus contatos</h1>
                <div className="flex items-center gap-4">
                    {user && <span className="text-sm text-gray-600">{user.name}</span>}
                    <button onClick={handleLogout} className="text-sm text-blue-600 hover:underline">
                        Sair
                    </button>
                </div>
            </header>
        </main>
    );
}