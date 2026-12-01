import { useLayoutEffect } from "react";
import { useReducedMotion } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Adds an entrance animation to the element owned by the calling component.
 * Each component chooses its own trigger and motion while sharing the GSAP
 * setup, reduced-motion handling, and cleanup.
 */
export default function useScrollReveal(targetRef, options = {}) {
    const {
        enabled = true,
        start = "top 88%",
        y = 14,
        duration = 0.42,
        delay = 0,
        ease = "power2.out",
        stagger = 0,
        staggerChildren = false,
        once = true,
        refreshKey = "",
    } = options;
    const prefersReducedMotion = useReducedMotion();

    useLayoutEffect(() => {
        const target = targetRef?.current;

        if (!target || !enabled || prefersReducedMotion) return undefined;

        const animatedTargets = staggerChildren
            ? Array.from(target.children).filter((element) => !element.hasAttribute("data-reveal-skip"))
            : target;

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
                    trigger: target,
                    start,
                    once,
                    invalidateOnRefresh: true,
                },
            });
        }, target);

        return () => context.revert();
    }, [targetRef, enabled, prefersReducedMotion, start, y, duration, delay, ease, stagger, staggerChildren, once, refreshKey]);
}
