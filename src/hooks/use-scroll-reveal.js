import { useLayoutEffect } from "react";
import { useReducedMotion } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Adds an entrance animation to the element owned by the calling component.
 * The animated target can use its own trigger or a shared external trigger,
 * while reusing GSAP setup, reduced-motion handling, and cleanup.
 */
export default function useScrollReveal(targetRef, options = {}) {
    const { enabled = true, triggerRef = null, start = "top 88%", y = 14, duration = 0.42, delay = 0, ease = "power2.out", stagger = 0, staggerChildren = false, once = false, refreshKey = "", toggleActions = "play none none reverse" } = options;
    const prefersReducedMotion = useReducedMotion();

    useLayoutEffect(() => {
        const target = targetRef?.current;
        const trigger = triggerRef?.current ?? target;

        if (!target || !trigger || !enabled || prefersReducedMotion) return undefined;

        const animatedTargets = staggerChildren ? Array.from(target.children).filter((element) => !element.hasAttribute("data-reveal-skip")) : target;

        if (Array.isArray(animatedTargets) && animatedTargets.length === 0) return undefined;

        const context = gsap.context(() => {
            // Apply the hidden starting state before creating the ScrollTrigger.
            // This prevents a visible frame before the entrance animation starts.
            gsap.set(animatedTargets, {
                autoAlpha: 0,
                y,
            });

            gsap.to(animatedTargets, {
                autoAlpha: 1,
                y: 0,
                duration,
                delay,
                ease,
                stagger,
                scrollTrigger: {
                    trigger,
                    start,
                    once,
                    toggleActions: once ? undefined : toggleActions, // <-- AQUI ESTAVA FALTANDO!
                    invalidateOnRefresh: true,
                },
            });
        }, target);

        return () => context.revert();
    }, [targetRef, triggerRef, enabled, prefersReducedMotion, start, y, duration, delay, ease, stagger, staggerChildren, once, refreshKey, toggleActions]);
}
