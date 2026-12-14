import { useRef } from "react";
import useScrollReveal from "@/hooks/use-scroll-reveal";

export function CatalogState({
    as: Element = "div",
    children,
    className = "",
    role = "status",
    ...props
}) {
    const ref = useRef(null);
    useScrollReveal(ref);

    return (
        <Element
            ref={ref}
            className={["catalog-state", className].filter(Boolean).join(" ")}
            role={role}
            {...props}
        >
            {children}
        </Element>
    );
}

export function CatalogInlineState({ children, className = "", role = "status", ...props }) {
    const ref = useRef(null);
    useScrollReveal(ref);

    return (
        <p
            ref={ref}
            className={["catalog-inline-state", className].filter(Boolean).join(" ")}
            role={role}
            {...props}
        >
            {children}
        </p>
    );
}
