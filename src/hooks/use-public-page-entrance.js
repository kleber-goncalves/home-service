import { useLayoutEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const SINGLE_SELECTOR = [
    ".hero-content",
    ".category-featured-heading",
    ".home-local-overview-note",
    ".home-featured-services-heading",
    ".home-featured-services-all",
    ".faq-intro",
    ".categories-page-heading-copy",
    ".categories-page-heading-aside",
    ".services-page-heading-copy",
    ".services-page-heading-aside",
    ".services-page-filter-panel",
    ".services-page-results-heading",
    ".catalog-back-link",
    ".catalog-state",
    ".catalog-inline-state",
    ".category-featured-state",
    ".category-featured-empty",
    ".footer-intro",
    ".footer-cta",
    ".footer-legal",
    ".auth-register-step",
    ".faq-item",
].join(", ");

const STAGGER_SELECTOR = [
    ".category-featured-tabs",
    ".home-local-overview-metrics",
    ".home-featured-service-grid",
    ".categories-page-grid",
    ".service-detail-layout",
    ".footer-directory",
    ".auth-demo-grid",
].join(", ");

function shouldAnimateOnScroll(element) {
    return element.getBoundingClientRect().top > window.innerHeight * 0.88;
}

/**
 * Reuses the professional dashboard's fade + short vertical movement for
 * public page blocks, without touching the bespoke gallery/card timelines.
 */
export default function usePublicPageEntrance(rootRef, enabled = true, refreshKey = "") {
    useLayoutEffect(() => {
        const root = rootRef.current;
        const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

        if (!enabled || !root || prefersReducedMotion) return undefined;

        const animatedElements = new WeakSet();
        const contexts = new Set();

        function scanForNewElements() {
            const context = gsap.context(() => {
                root.querySelectorAll(SINGLE_SELECTOR).forEach((element) => {
                    if (animatedElements.has(element)) return;

                    animatedElements.add(element);
                    const isFaqItem = element.matches(".faq-item");
                    gsap.fromTo(
                        element,
                        { autoAlpha: 0, y: 14 },
                        {
                            autoAlpha: 1,
                            y: 0,
                            duration: 0.42,
                            ease: "power2.out",
                            ...(shouldAnimateOnScroll(element)
                                ? {
                                    scrollTrigger: {
                                        trigger: element,
                                        start: isFaqItem ? "top bottom" : "top 88%",
                                        once: true,
                                    },
                                }
                                : {}),
                        },
                    );
                });

                root.querySelectorAll(STAGGER_SELECTOR).forEach((container) => {
                    const pendingItems = Array.from(container.children).filter(
                        (element) => !animatedElements.has(element)
                            && !element.hasAttribute("data-page-enter-skip"),
                    );

                    if (!pendingItems.length) return;

                    pendingItems.forEach((element) => animatedElements.add(element));
                    gsap.fromTo(
                        pendingItems,
                        { autoAlpha: 0, y: 16 },
                        {
                            autoAlpha: 1,
                            y: 0,
                            duration: 0.44,
                            ease: "power2.out",
                            stagger: 0.07,
                            ...(shouldAnimateOnScroll(container)
                                ? {
                                    scrollTrigger: {
                                        trigger: container,
                                        start: "top 88%",
                                        once: true,
                                    },
                                }
                                : {}),
                        },
                    );
                });
            }, root);

            contexts.add(context);
        }

        scanForNewElements();

        const observer = new MutationObserver(scanForNewElements);
        observer.observe(root, { childList: true, subtree: true });

        return () => {
            observer.disconnect();
            contexts.forEach((context) => context.revert());
            contexts.clear();
        };
    }, [enabled, refreshKey, rootRef]);
}
