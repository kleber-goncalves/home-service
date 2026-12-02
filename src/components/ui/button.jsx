import { forwardRef, useCallback } from "react";
import { cn } from "@/lib/utils";
import useInteractiveFill from "@/hooks/use-interactive-fill";

const variants = {
    primary: "ui-button--primary",
    secondary: "ui-button--secondary",
    outline: "ui-button--outline",
    ghost: "ui-button--ghost",
};
const sizes = {
    default: "ui-button--default",
    sm: "ui-button--sm",
    lg: "ui-button--lg",
};

function composeEventHandler(userHandler, effectHandler) {
    return (event) => {
        userHandler?.(event);
        if (!event.defaultPrevented) effectHandler(event);
    };
}

function assignRef(ref, node) {
    if (typeof ref === "function") {
        ref(node);
    } else if (ref) {
        ref.current = node;
    }
}

export const Button = forwardRef(function Button(
    {
        className,
        variant = "primary",
        size = "default",
        type = "button",
        children,
        disabled = false,
        onPointerEnter,
        onPointerMove,
        onPointerLeave,
        onPointerDown,
        onPointerUp,
        onPointerCancel,
        onFocus,
        onBlur,
        ...props
    },
    forwardedRef,
) {
    const fill = useInteractiveFill({ disabled });
    const setMergedRef = useCallback((node) => {
        fill.ref(node);
        assignRef(forwardedRef, node);
    }, [fill.ref, forwardedRef]);

    return (
        <button
            ref={setMergedRef}
            type={type}
            disabled={disabled}
            className={cn("ui-button", variants[variant] ?? variants.primary, sizes[size] ?? sizes.default, className)}
            onPointerEnter={composeEventHandler(onPointerEnter, fill.onPointerEnter)}
            onPointerMove={composeEventHandler(onPointerMove, fill.onPointerMove)}
            onPointerLeave={composeEventHandler(onPointerLeave, fill.onPointerLeave)}
            onPointerDown={composeEventHandler(onPointerDown, fill.onPointerDown)}
            onPointerUp={composeEventHandler(onPointerUp, fill.onPointerUp)}
            onPointerCancel={composeEventHandler(onPointerCancel, fill.onPointerCancel)}
            onFocus={composeEventHandler(onFocus, fill.onFocus)}
            onBlur={composeEventHandler(onBlur, fill.onBlur)}
            {...props}
        >
            <span className="ui-interactive-fill-position" aria-hidden="true">
                <span className="ui-interactive-fill-circle" />
            </span>
            <span className="ui-button-content">{children}</span>
        </button>
    );
});
