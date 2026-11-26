"use client";

import { useEffect, useState } from "react";

export function ThemeToggle() {
    const [dark, setDark] = useState<boolean | null>(null);

    useEffect(() => {
        setDark(document.documentElement.classList.contains("dark"));
    }, []);

    function toggle() {
        const next = !dark;
        document.documentElement.classList.toggle("dark", next);
        try {
            localStorage.setItem("theme", next ? "dark" : "light");
        } catch {
            // navegação privada pode bloquear o localStorage; o tema só não fica salvo.
        }
        setDark(next);
    }

    if (dark === null) {
        return <span className="inline-block h-8 w-8" aria-hidden />;
    }

    return (
        <button
            type="button"
            onClick={toggle}
            aria-label={dark ? "Usar tema claro" : "Usar tema escuro"}
            title={dark ? "Usar tema claro" : "Usar tema escuro"}
            className="flex h-8 w-8 items-center justify-center rounded text-lg hover:bg-line"
        >
        {dark ? "☀️" : "🌙"}
        </button>
    );
}