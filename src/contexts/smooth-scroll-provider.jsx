import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { APP_NAVIGATION_EVENT } from "@/lib/navigation";

gsap.registerPlugin(ScrollTrigger);

function decodeAnchorId(hash) {
    if (!hash) return "";

    try {
        return decodeURIComponent(hash.slice(1));
    } catch {
        return hash.slice(1);
    }
}

export function SmoothScrollProvider({ children }) {
    useEffect(() => {
        const lenis = new Lenis({
            autoRaf: false,
            anchors: true,
            stopInertiaOnNavigate: true,
            smoothWheel: true,
            lerp: 0.075,
            syncTouch: false,
            respectReducedMotion: true,
        });

        const unsubscribeScroll = lenis.on("scroll", ScrollTrigger.update);
        const updateLenis = (time) => lenis.raf(time * 1000);
        let firstNavigationFrame = 0;
        let secondNavigationFrame = 0;

        function handleNavigation(event) {
            window.cancelAnimationFrame(firstNavigationFrame);
            window.cancelAnimationFrame(secondNavigationFrame);

            firstNavigationFrame = window.requestAnimationFrame(() => {
                secondNavigationFrame = window.requestAnimationFrame(() => {
                    const hash = event.detail?.hash || "";
                    const target = hash
                        ? document.getElementById(decodeAnchorId(hash))
                        : 0;

                    // A missing anchor should not unexpectedly move the visitor.
                    if (hash && !target) return;

                    const prefersReducedMotion = window.matchMedia(
                        "(prefers-reduced-motion: reduce)",
                    ).matches;

                    lenis.scrollTo(target, {
                        ...(prefersReducedMotion
                            ? { immediate: true }
                            : { duration: 0.85 }),
                        offset: hash ? -92 : 0,
                    });
                });
            });
        }

        window.addEventListener(APP_NAVIGATION_EVENT, handleNavigation);
        gsap.ticker.add(updateLenis);
        gsap.ticker.lagSmoothing(0);

        return () => {
            window.removeEventListener(APP_NAVIGATION_EVENT, handleNavigation);
            window.cancelAnimationFrame(firstNavigationFrame);
            window.cancelAnimationFrame(secondNavigationFrame);
            unsubscribeScroll();
            gsap.ticker.remove(updateLenis);
            lenis.destroy();
        };
    }, []);

    return children;
}
