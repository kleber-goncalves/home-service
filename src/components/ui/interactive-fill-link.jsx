import { forwardRef, useCallback } from "react";
import AppLink from "@/components/public/app-link";
import { cn } from "@/lib/utils";
import useInteractiveFill from "@/hooks/use-interactive-fill";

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

const InteractiveFillLink = forwardRef(function InteractiveFillLink(
    {
        className,
        children,
        "aria-disabled": ariaDisabled,
        fillColor,
        fillTextColor,
        fillDuration = 0.55,
        fillEase,
        style,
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
    const disabled = ariaDisabled === true || ariaDisabled === "true";
    const fill = useInteractiveFill({ disabled, duration: fillDuration, ease: fillEase });
    const setMergedRef = useCallback((node) => {
        fill.ref(node);
        assignRef(forwardedRef, node);
    }, [fill.ref, forwardedRef]);
    const fillStyle = {
        ...style,
        ...(fillColor ? { "--ui-fill-background": fillColor } : {}),
        ...(fillTextColor ? { "--ui-fill-foreground": fillTextColor } : {}),
    };

    return (
        <AppLink
            {...props}
            aria-disabled={ariaDisabled}
            ref={setMergedRef}
            style={fillStyle}
            className={cn("ui-interactive-fill-link", className)}
            onPointerEnter={composeEventHandler(onPointerEnter, fill.onPointerEnter)}
            onPointerMove={composeEventHandler(onPointerMove, fill.onPointerMove)}
            onPointerLeave={composeEventHandler(onPointerLeave, fill.onPointerLeave)}
            onPointerDown={composeEventHandler(onPointerDown, fill.onPointerDown)}
            onPointerUp={composeEventHandler(onPointerUp, fill.onPointerUp)}
            onPointerCancel={composeEventHandler(onPointerCancel, fill.onPointerCancel)}
            onFocus={composeEventHandler(onFocus, fill.onFocus)}
            onBlur={composeEventHandler(onBlur, fill.onBlur)}
        >
            <span className="ui-interactive-fill-position" aria-hidden="true">
                <span className="ui-interactive-fill-circle" />
            </span>
            <span className="ui-interactive-fill-content">{children}</span>
        </AppLink>
    );
});

export default InteractiveFillLink;
