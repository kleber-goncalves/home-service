import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    AlertCircle,
    AlertTriangle,
    CheckCircle2,
    Info,
    LoaderCircle,
    X,
} from "lucide-react";
import { ToastContext } from "@/contexts/toast-context";

const MAX_VISIBLE_TOASTS = 4;

const TOAST_DURATION = {
    success: 4300,
    error: 6800,
    warning: 5600,
    info: 4600,
    loading: 0,
};

const TOAST_ICONS = {
    success: CheckCircle2,
    error: AlertCircle,
    warning: AlertTriangle,
    info: Info,
    loading: LoaderCircle,
};

function ToastViewport({ items, onDismiss }) {
    const viewportRef = useRef(null);

    useEffect(() => {
        const viewport = viewportRef.current;
        if (!viewport) return;

        const isOpen = viewport.matches?.(":popover-open") || false;
        if (items.length > 0 && typeof viewport.showPopover === "function" && !isOpen) {
            viewport.showPopover();
        } else if (items.length === 0 && isOpen && typeof viewport.hidePopover === "function") {
            viewport.hidePopover();
        }
    }, [items.length]);

    return (
        <div
            ref={viewportRef}
            popover="manual"
            hidden={items.length === 0}
            className="app-toast-viewport"
            aria-label="Notificações"
        >
            {items.map((item) => {
                const Icon = TOAST_ICONS[item.type] || Info;
                const isLoading = item.type === "loading";

                return (
                    <article
                        key={item.id}
                        className={`app-toast app-toast--${item.type}`}
                        role={item.type === "error" ? "alert" : "status"}
                        aria-live={item.type === "error" ? "assertive" : "polite"}
                        aria-atomic="true"
                    >
                        <span className="app-toast__icon" aria-hidden="true">
                            <Icon size={21} className={isLoading ? "app-toast__spinner" : ""} />
                        </span>
                        <div className="app-toast__content">
                            <strong>{item.title}</strong>
                            {item.description && <p>{item.description}</p>}
                        </div>
                        <button
                            type="button"
                            className="app-toast__close"
                            title="Fechar notificação"
                            aria-label="Fechar notificação"
                            onClick={() => onDismiss(item.id)}
                        >
                            <X size={16} aria-hidden="true" />
                        </button>
                        {item.duration > 0 && (
                            <span
                                className="app-toast__progress"
                                style={{ animationDuration: `${item.duration}ms` }}
                                aria-hidden="true"
                            />
                        )}
                    </article>
                );
            })}
        </div>
    );
}

export function ToastProvider({ children }) {
    const [items, setItems] = useState([]);
    const timersRef = useRef(new Map());
    const sequenceRef = useRef(0);

    const dismiss = useCallback((id) => {
        const timer = timersRef.current.get(id);
        if (timer) window.clearTimeout(timer);
        timersRef.current.delete(id);
        setItems((current) => current.filter((item) => item.id !== id));
    }, []);

    const push = useCallback((type, title, description = "", options = {}) => {
        const id = ++sequenceRef.current;
        const duration = Number.isFinite(options.duration)
            ? Math.max(0, options.duration)
            : TOAST_DURATION[type];

        setItems((current) => [
            ...current.slice(-(MAX_VISIBLE_TOASTS - 1)),
            {
                id,
                type,
                title: title || "Notificação",
                description: description || "",
                duration,
            },
        ]);

        if (duration > 0) {
            const timer = window.setTimeout(() => dismiss(id), duration);
            timersRef.current.set(id, timer);
        }

        return id;
    }, [dismiss]);

    const toast = useMemo(() => ({
        success: (title, description, options) => push("success", title, description, options),
        error: (title, description, options) => push("error", title, description, options),
        warning: (title, description, options) => push("warning", title, description, options),
        info: (title, description, options) => push("info", title, description, options),
        loading: (title, description) => push("loading", title, description, { duration: 0 }),
        dismiss,
    }), [dismiss, push]);

    useEffect(() => () => {
        timersRef.current.forEach((timer) => window.clearTimeout(timer));
        timersRef.current.clear();
    }, []);

    return (
        <ToastContext.Provider value={toast}>
            {children}
            <ToastViewport items={items} onDismiss={dismiss} />
        </ToastContext.Provider>
    );
}
