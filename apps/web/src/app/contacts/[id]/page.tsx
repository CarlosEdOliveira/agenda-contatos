"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppHeader } from "@/components/app-header";
import { ContactForm } from "@/components/contact-form";
import { api, ApiError } from "@/lib/api";
import type { Contact, ContactInput } from "@/lib/types";

export default function EditContactPage() {
    const { id } = useParams<{ id: string }>();
    const router = useRouter();
    const [contact, setContact] = useState<Contact | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let ignore = false;

        api<Contact>(`/contacts/${id}`)
            .then((result) => {
                if (!ignore) setContact(result);
            })
            .catch((err) => {
                if (ignore) return;
                const notFound = err instanceof ApiError && (err.status === 404 || err.status === 400);
                setError(notFound ? "Contato não encontrado." : "Não foi possível carregar o contato.");
            });

        return () => {
            ignore = true;
        };
    }, [id]);

    async function handleUpdate(data: ContactInput) {
        await api<Contact>(`/contacts/${id}`, { method: "PUT", body: data });
        router.push("/contacts");
    }

    return (
        <main className="mx-auto max-w-2xl space-y-4 p-4">
            <AppHeader />
            <h1 className="text-xl font-semibold">Editar contato</h1>

            {error && (
                <div className="space-y-2 rounded border border-line bg-surface p-6 text-center">
                    <p className="text-danger">{error}</p>
                    <Link href="/contacts" className="text-sm text-accent hover:underline">
                        Voltar para a agenda
                    </Link>
                </div>
            )}

            {!contact && !error && <p className="text-muted">Carregando...</p>}

            {contact && (
                <ContactForm
                    key={contact.id}
                    initial={contact}
                    submitLabel="Salvar alterações"
                    onSubmit={handleUpdate}
                />
            )}
        </main>
    );
}