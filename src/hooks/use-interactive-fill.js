import { useCallback, useEffect, useRef } from "react";
import { animate } from "framer-motion";
import { getInteractiveFillGeometry } from "@/lib/interactive-fill";

const DEFAULT_EASE = [0.22, 1, 0.36, 1];

export default function useInteractiveFill({
    disabled = false,
    duration = 0.55,
    ease = DEFAULT_EASE,
} = {}) {
    const nodeRef = useRef(null);
    const animationRef = useRef(null);
    const geometryRef = useRef({ x: 0, y: 0, size: 0 });
    const pointerActiveRef = useRef(false);
    const focusActiveRef = useRef(false);

    const setActive = useCallback((active, durationOverride) => {
        const node = nodeRef.current;
        if (!node) return;

        node.dataset.fillActive = active ? "true" : "false";
        animationRef.current?.stop();

        const fill = node.querySelector(".ui-interactive-fill-circle");
        if (!fill) return;

        const { x, y, size } = geometryRef.current;
        const radius = active ? size / 2 : 0;
        const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        const selectedDuration = durationOverride ?? duration;
        const safeDuration = reducedMotion ? 0 : Math.max(0, Number(selectedDuration) || 0);

        animationRef.current = animate(
            fill,
            { clipPath: "circle(" + radius + "px at " + x + "px " + y + "px)" },
            { duration: safeDuration, ease },
        );
    }, [duration, ease]);

    const ref = useCallback((node) => {
        nodeRef.current = node;
        if (node) node.dataset.fillActive = "false";
    }, []);

    const updateOrigin = useCallback((clientX, clientY) => {
        const node = nodeRef.current;
        if (!node) return;

        const rect = node.getBoundingClientRect();
        const geometry = getInteractiveFillGeometry(
            rect.width,
            rect.height,
            clientX - rect.left,
            clientY - rect.top,
        );

        geometryRef.current = geometry;
        node.style.setProperty("--ui-fill-origin-x", geometry.x + "px");
        node.style.setProperty("--ui-fill-origin-y", geometry.y + "px");
    }, []);

    const updateFromPointer = useCallback((event) => {
        updateOrigin(event.clientX, event.clientY);
    }, [updateOrigin]);

    const updateFromCenter = useCallback(() => {
        const node = nodeRef.current;
        if (!node) return;

        const rect = node.getBoundingClientRect();
        updateOrigin(rect.left + rect.width / 2, rect.top + rect.height / 2);
    }, [updateOrigin]);

    const onPointerEnter = useCallback((event) => {
        if (disabled || event.pointerType === "touch") return;

        pointerActiveRef.current = true;
        updateFromPointer(event);
        setActive(true);
    }, [disabled, setActive, updateFromPointer]);

    const onPointerLeave = useCallback((event) => {
        pointerActiveRef.current = false;
        const releaseDuration = event.pointerType === "touch" ? 0.12 : undefined;
        setActive(focusActiveRef.current, releaseDuration);
    }, [setActive]);

    const onPointerDown = useCallback((event) => {
        if (disabled || event.button !== 0) return;

        pointerActiveRef.current = true;
        updateFromPointer(event);
        const pressDuration = event.pointerType === "touch" ? 0.14 : undefined;
        setActive(true, pressDuration);
    }, [disabled, setActive, updateFromPointer]);

    const onPointerUp = useCallback((event) => {
        if (event.pointerType !== "touch") return;

        pointerActiveRef.current = false;
        setActive(focusActiveRef.current, 0.12);
    }, [setActive]);

    const onPointerCancel = useCallback((event) => {
        pointerActiveRef.current = false;
        const releaseDuration = event.pointerType === "touch" ? 0.12 : undefined;
        setActive(focusActiveRef.current, releaseDuration);
    }, [setActive]);

    const onFocus = useCallback((event) => {
        if (disabled || !event.currentTarget.matches(":focus-visible")) return;

        focusActiveRef.current = true;
        updateFromCenter();
        setActive(true);
    }, [disabled, setActive, updateFromCenter]);

    const onBlur = useCallback(() => {
        focusActiveRef.current = false;
        setActive(pointerActiveRef.current);
    }, [setActive]);

    useEffect(() => {
        if (!disabled) return;

        pointerActiveRef.current = false;
        focusActiveRef.current = false;
        setActive(false);
    }, [disabled, setActive]);

    return {
        ref,
        onPointerEnter,
        onPointerLeave,
        onPointerDown,
        onPointerUp,
        onPointerCancel,
        onFocus,
        onBlur,
    };
}
