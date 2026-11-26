"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ApiError } from "@/lib/api";
import { formatPhone } from "@/lib/format";
import type { Contact, ContactInput } from "@/lib/types";

type Row = { key: number; value: string };
let nextKey = 0;
const newRow = (value = ""): Row => ({ key: nextKey++, value });

const inputClass = "w-full rounded border border-line bg-surface px-3 py-2 focus:border-primary-500 focus:outline-none";

type FieldListProps = {
    label: string;
    addLabel: string;
    rows: Row[];
    onChange: (rows: Row[]) => void;
    inputType: "tel" | "email";
    placeholder: string;
};

function FieldList({ label, addLabel, rows, onChange, inputType, placeholder }: FieldListProps) {
    function update(key: number, value: string) {
        onChange(rows.map((row) => (row.key === key ? { ...row, value } : row)));
    }

    function remove(key: number) {
        const remaining = rows.filter((row) => row.key !== key);
        onChange(remaining.length > 0 ? remaining : [newRow()]); // sempre ao menos uma linha
    }

  return (
        <fieldset className="space-y-2">
            <legend className="text-sm font-medium">{label}</legend>
            {rows.map((row, index) => (
                <div key={row.key} className="flex gap-2">
                    <input
                        type={inputType}
                        inputMode={inputType === "tel" ? "tel" : "email"}
                        aria-label={`${label} ${index + 1}`}
                        placeholder={placeholder}
                        value={row.value}
                        onChange={(e) => update(row.key, e.target.value)}
                        className={inputClass}
                    />
                    <button
                        type="button"
                        onClick={() => remove(row.key)}
                        aria-label={`Remover ${label.toLowerCase()} ${index + 1}`}
                        className="rounded border border-line px-3 text-muted hover:text-danger"
                    >
                    ✕
                </button>
            </div>
            ))}
            <button
                type="button"
                onClick={() => onChange([...rows, newRow()])}
                className="text-sm text-accent hover:underline"
            >
                + {addLabel}
            </button>
        </fieldset>
    );
}

type ContactFormProps = {
    initial?: Contact;
    submitLabel: string;
    onSubmit: (data: ContactInput) => Promise<void>;
};

export function ContactForm({ initial, submitLabel, onSubmit }: ContactFormProps) {
    const [name, setName] = useState(initial?.name ?? "");
    const [notes, setNotes] = useState(initial?.notes ?? "");
    const [phones, setPhones] = useState<Row[]>(() =>
        initial?.phones.length ? initial.phones.map((p) => newRow(formatPhone(p.number))) : [newRow()],
    );
    const [emails, setEmails] = useState<Row[]>(() =>
        initial?.emails.length ? initial.emails.map((e) => newRow(e.address)) : [newRow()],
    );
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();
        setError(null);

        const phoneValues = phones.map((r) => r.value.trim()).filter(Boolean);
        const emailValues = emails.map((r) => r.value.trim()).filter(Boolean);

        if (!name.trim()) {
            setError("Informe o nome.");
            return;
        }
    
        if (phoneValues.length === 0 && emailValues.length === 0) {
            setError("Informe pelo menos um telefone ou e-mail.");
            return;
        }

        setSaving(true);
        try {
            await onSubmit({
                name: name.trim(),
                notes: notes.trim() || undefined,
                phones: phoneValues.map((number) => ({ number })),
                emails: emailValues.map((address) => ({ address })),
            });
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "Não foi possível salvar. Tente novamente.");
            setSaving(false);
        }
    }

    return (
        <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-lg border border-line bg-surface p-6"
        >
            <div className="space-y-1">
                <label htmlFor="name" className="block text-sm font-medium">Nome</label>
                <input
                    id="name"
                    required
                    maxLength={120}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={inputClass}
                />
            </div>

            <FieldList
                label="Telefones"
                addLabel="Adicionar telefone"
                rows={phones}
                onChange={setPhones}
                inputType="tel"
                placeholder="(65) 99999-0000"
            />

            <FieldList
                label="E-mails"
                addLabel="Adicionar e-mail"
                rows={emails}
                onChange={setEmails}
                inputType="email"
                placeholder="nome@email.com"
            />

            <div className="space-y-1">
                <label htmlFor="notes" className="block text-sm font-medium">Observações</label>
                <textarea
                    id="notes"
                    rows={3}
                    maxLength={500}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className={inputClass}
                />
            </div>

            {error && (
                <p role="alert" className="rounded bg-danger-soft px-3 py-2 text-sm text-danger">
                    {error}
                </p>
            )}

            <div className="flex items-center justify-end gap-4">
                <Link href="/contacts" className="text-sm text-muted hover:underline">
                    Cancelar
                </Link>
                <button
                    type="submit"
                    disabled={saving}
                    className="rounded bg-primary-600 px-4 py-2 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                >
                    {saving ? "Salvando..." : submitLabel}
                </button>
            </div>
        </form>
    );
}