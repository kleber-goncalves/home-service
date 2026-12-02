import { useCallback, useEffect, useRef } from "react";
import { getInteractiveFillGeometry } from "@/lib/interactive-fill";

export default function useInteractiveFill({ disabled = false } = {}) {
    const nodeRef = useRef(null);
    const pointerActiveRef = useRef(false);
    const focusActiveRef = useRef(false);

    const setActive = useCallback((active) => {
        const node = nodeRef.current;
        if (node) node.dataset.fillActive = active ? "true" : "false";
    }, []);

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

        node.style.setProperty("--ui-fill-origin-x", geometry.x + "px");
        node.style.setProperty("--ui-fill-origin-y", geometry.y + "px");
        node.style.setProperty("--ui-fill-radius", Math.ceil(geometry.size / 2) + "px");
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

    const onPointerMove = useCallback((event) => {
        if (disabled || !pointerActiveRef.current) return;
        updateFromPointer(event);
    }, [disabled, updateFromPointer]);

    const onPointerLeave = useCallback(() => {
        pointerActiveRef.current = false;
        setActive(focusActiveRef.current);
    }, [setActive]);

    const onPointerDown = useCallback((event) => {
        if (disabled || event.button !== 0) return;

        pointerActiveRef.current = true;
        updateFromPointer(event);
        setActive(true);
    }, [disabled, setActive, updateFromPointer]);

    const onPointerUp = useCallback((event) => {
        if (event.pointerType !== "touch") return;

        pointerActiveRef.current = false;
        setActive(focusActiveRef.current);
    }, [setActive]);

    const onPointerCancel = useCallback(() => {
        pointerActiveRef.current = false;
        setActive(focusActiveRef.current);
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
        onPointerMove,
        onPointerLeave,
        onPointerDown,
        onPointerUp,
        onPointerCancel,
        onFocus,
        onBlur,
    };
}
