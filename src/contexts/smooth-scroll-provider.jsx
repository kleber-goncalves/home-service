import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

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

        gsap.ticker.add(updateLenis);
        gsap.ticker.lagSmoothing(0);

        return () => {
            unsubscribeScroll();
            gsap.ticker.remove(updateLenis);
            lenis.destroy();
        };
    }, []);

    return children;
}
