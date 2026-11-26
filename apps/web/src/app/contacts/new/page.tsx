"use client";

import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { ContactForm } from "@/components/contact-form";
import { api } from "@/lib/api";
import type { Contact, ContactInput } from "@/lib/types";

export default function NewContactPage() {
    const router = useRouter();

    async function handleCreate(data: ContactInput) {
        await api<Contact>("/contacts", { method: "POST", body: data });
        router.push("/contacts");
    }

    return (
        <main className="mx-auto max-w-2xl space-y-4 p-4">
            <AppHeader />
            <h1 className="text-xl font-semibold">Novo contato</h1>
            <ContactForm submitLabel="Cadastrar" onSubmit={handleCreate} />
        </main>
    );
}