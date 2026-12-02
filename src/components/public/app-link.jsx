import { forwardRef, useCallback } from "react";
import { navigateTo } from "@/lib/navigation";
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

const AppLink = forwardRef(function AppLink(
    {
        to,
        href,
        onClick,
        target,
        children,
        className,
        style,
        "aria-disabled": ariaDisabled,
        fillColor,
        fillTextColor,
        fillDuration = 0.55,
        fillEase,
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
    const destination = to || href || "/";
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

    function handleClick(event) {
        onClick?.(event);
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
            || (target && target !== "_self") || props.download) return;
        let url;
        try {
            url = new URL(destination, window.location.href);
        } catch {
            return;
        }
        if (url.origin !== window.location.origin) return;
        event.preventDefault();
        navigateTo(url.pathname + url.search + url.hash);
    }

    return (
        <a
            ref={setMergedRef}
            href={destination}
            target={target}
            aria-disabled={ariaDisabled}
            style={fillStyle}
            className={["ui-interactive-fill-link", className].filter(Boolean).join(" ")}
            onClick={handleClick}
            onPointerEnter={composeEventHandler(onPointerEnter, fill.onPointerEnter)}
            onPointerMove={onPointerMove}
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
            <span className="ui-interactive-fill-content">{children}</span>
        </a>
    );
});

export default AppLink;
