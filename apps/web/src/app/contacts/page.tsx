"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppHeader } from "@/components/app-header";
import { api, ApiError } from "@/lib/api";
import { formatPhone } from "@/lib/format";
import type { Contact, ContactList } from "@/lib/types";
import { useDebouncedValue } from "@/lib/use-debounced-value";

const PAGE_SIZE = 10;

export default function ContactsPage() {
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebouncedValue(search, 300);
    const [page, setPage] = useState(1);
    const [data, setData] = useState<ContactList | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let ignore = false;

        const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
        if (debouncedSearch) params.set("search", debouncedSearch);

        api<ContactList>(`/contacts?${params}`)
            .then((result) => {
                if (ignore) return;
                setData(result);
                setError(null);
            })
            .catch((err) => {
                if (ignore) return;
                setError(err instanceof ApiError ? err.message : "Não foi possível carregar os contatos.");
            });

            return () => {
                ignore = true;
            };
    }, [debouncedSearch, page, reloadKey]);

    function handleSearchChange(value: string) {
        setSearch(value);
        setPage(1);
    }

    async function handleDelete(contact: Contact) {
        if (!window.confirm(`Excluir o contato "${contact.name}"?`)) return;

        try {
            await api(`/contacts/${contact.id}`, { method: "DELETE" });
            if (data && data.items.length === 1 && page > 1) {
                setPage(page - 1);
            } else {
                setReloadKey((key) => key + 1);
            }
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "Não foi possível excluir o contato.");
        }
    }

    const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

    return (
        <main className="mx-auto max-w-3xl space-y-4 p-4">
            <AppHeader />

            <div className="flex flex-col gap-2 sm:flex-row">
                <input
                    type="search"
                    placeholder="Buscar por nome, e-mail ou telefone"
                    aria-label="Buscar contatos"
                    value={search}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    className="flex-1 rounded border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none"
                />
                <Link
                    href="/contacts/new"
                    className="rounded bg-blue-600 px-4 py-2 text-center font-medium text-white hover:bg-blue-700"
                >
                    Novo contato
                </Link>
            </div>

            {error && (
                <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">
                    {error}
                </p>
            )}

            {!data && !error && <p className="text-gray-500">Carregando...</p>}

            {data && data.items.length === 0 && (
                <p className="rounded bg-white p-6 text-center text-gray-500 shadow-sm">
                    {debouncedSearch
                        ? "Nenhum contato encontrado para essa busca."
                        : "Você ainda não tem contatos. Que tal cadastrar o primeiro?"}
                </p>
            )}

            {data && data.items.length > 0 && (
                <ul className="divide-y divide-gray-200 rounded bg-white shadow-sm">
                    {data.items.map((contact) => (
                        <li key={contact.id} className="flex items-start justify-between gap-4 p-4">
                            <div className="min-w-0 space-y-1">
                                <p className="font-medium">{contact.name}</p>
                                {contact.phones.map((p) => (
                                    <p key={p.number} className="text-sm text-gray-600">
                                        {formatPhone(p.number)}
                                    </p>
                                ))}
                                {contact.emails.map((e) => (
                                    <p key={e.address} className="truncate text-sm text-gray-600">
                                        {e.address}
                                    </p>
                                ))}
                                {contact.notes && <p className="text-sm italic text-gray-500">{contact.notes}</p>}
                            </div>
                            <div className="flex shrink-0 gap-3 text-sm">
                                <Link href={`/contacts/${contact.id}`} className="text-blue-600 hover:underline">
                                    Editar
                                </Link>
                                <button onClick={() => handleDelete(contact)} className="text-red-600 hover:underline">
                                    Excluir
                                </button>
                            </div>
                        </li>
                    ))}

                </ul>
            )}

            {data && data.total > PAGE_SIZE && (
                <nav className="flex items-center justify-between text-sm" aria-label="Paginação">
                    <button
                        onClick={() => setPage(page - 1)}
                        disabled={page <= 1}
                        className="rounded border px-3 py-1 disabled:opacity-40"
                    >
                        Anterior
                    </button>
                    <span className="text-gray-600">
                        Página {page} de {totalPages} · {data.total} contatos
                    </span>
                    <button
                        onClick={() => setPage(page + 1)}
                        disabled={page >= totalPages}
                        className="rounded border px-3 py-1 disabled:opacity-40"
                    >
                        Próxima
                    </button>
                </nav>
            )}
        </main>
    );
}