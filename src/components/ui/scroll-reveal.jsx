import { useRef } from "react";
import useScrollReveal from "@/hooks/use-scroll-reveal";

/**
 * Reveal wrapper for page blocks that do not need a dedicated component.
 * Reusable cards and sections should prefer owning their animation through
 * useScrollReveal inside the component itself.
 */
export default function ScrollReveal({
    as: Element = "div",
    children,
    className = "",
    triggerRef = null,
    start = "top 88%",
    y = 14,
    duration = 0.42,
    delay = 0,
    ease = "power2.out",
    stagger = 0,
    
    staggerChildren = false,
    once = false,
    enabled = true,
    refreshKey = "",
    toggleActions = "play none none reverse",
    ...elementProps
}) {
    const ref = useRef(null);
    useScrollReveal(ref, { triggerRef, enabled, start, y, duration, delay, ease, stagger, staggerChildren, once, refreshKey, toggleActions });

    return <Element ref={ref} className={className} {...elementProps}>{children}</Element>;
}
