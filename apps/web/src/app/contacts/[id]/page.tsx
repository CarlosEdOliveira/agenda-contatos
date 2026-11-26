import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { ContactEditor } from "./contact-editor";

export default function EditContactPage() {
    return (
        <main className="mx-auto max-w-2xl space-y-4 p-4">
            <AppHeader />
            <h1 className="text-xl font-semibold">Editar contato</h1>

            <Suspense fallback={<p className="text-muted">Carregando...</p>}>
                <ContactEditor />
            </Suspense>
        </main>
    );
}