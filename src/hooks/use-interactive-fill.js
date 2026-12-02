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

    const setActive = useCallback((active) => {
        const node = nodeRef.current;
        if (!node) return;

        node.dataset.fillActive = active ? "true" : "false";
        animationRef.current?.stop();

        const fill = node.querySelector(".ui-interactive-fill-circle");
        const { x, y, size } = geometryRef.current;
        const radius = active ? size / 2 : 0;
        const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        const safeDuration = reducedMotion ? 0 : Math.max(0, Number(duration) || 0);

        if (fill) {
            animationRef.current = animate(
                fill,
                { clipPath: "circle(" + radius + "px at " + x + "px " + y + "px)" },
                { duration: safeDuration, ease },
            );
            return;
        }

        // AppLink mantém os filhos intactos e desenha o preenchimento em ::before.
        // O Motion interpola um número real; onUpdate aplica o raio em cada quadro.
        const currentRadius = Number.parseFloat(node.style.getPropertyValue("--ui-fill-radius")) || 0;
        animationRef.current = animate(currentRadius, radius, {
            duration: safeDuration,
            ease,
            onUpdate: (latest) => {
                node.style.setProperty("--ui-fill-radius", latest + "px");
            },
        });
    }, [duration, ease]);

    const ref = useCallback((node) => {
        nodeRef.current = node;
        if (node) {
            node.dataset.fillActive = "false";
            node.style.setProperty("--ui-fill-radius", "0px");
        }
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
        onPointerLeave,
        onPointerDown,
        onPointerUp,
        onPointerCancel,
        onFocus,
        onBlur,
    };
}
