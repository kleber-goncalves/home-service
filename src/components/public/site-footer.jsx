import { useLayoutEffect, useRef } from "react";
import { useReducedMotion, useScroll } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
    ArrowUpRight,
    BriefcaseBusiness,
    Compass,
    House,
    Layers3,
} from "lucide-react";
import AppLink from "@/components/public/app-link";
import TextRevealByWord from "@/components/ui/text-reveal";

gsap.registerPlugin(ScrollTrigger);

// Match the exact point where the footer headline starts its word reveal.
const FOOTER_HEADLINE_REVEAL_START = "top 90%";
const FOOTER_ITEM_REVEAL_DURATION = 0.65;

const footerGroups = [
    {
        title: "Descobrir",
        links: [
            { label: "Início", to: "/" },
            { label: "Todos os serviços", to: "/servicos" },
            { label: "Categorias", to: "/categorias" },
        ],
    },
    {
        title: "Profissionais",
        links: [
            { label: "Entrar na área", to: "/?auth=demo&mode=login" },
            { label: "Criar cadastro", to: "/?auth=demo&mode=register" },
        ],
    },
    {
        title: "Atalhos",
        links: [
            { label: "Perguntas frequentes", to: "/#perguntas" },
            { label: "Oferecer um serviço", to: "/#profissionais-cta" },
        ],
    },
    {
        title: "Projeto",
        links: [
            { label: "Código-fonte", href: "https://github.com/kleber-goncalves/home-service", external: true },
            { label: "Histórico de alterações", href: "https://github.com/kleber-goncalves/home-service/commits/dev", external: true },
        ],
    },
];

const projectInformation = [
    { label: "Projeto acadêmico", icon: BriefcaseBusiness },
    { label: "Versão demonstrativa", icon: Layers3 },
    { label: "Conexões locais", icon: Compass },
];

export default function SiteFooter() {
    const footerRef = useRef(null);
    const headlineRef = useRef(null);
    const prefersReducedMotion = useReducedMotion();
    const { scrollYProgress } = useScroll({
        target: headlineRef,
        offset: ["start 90%", "end 55%"],
    });

    useLayoutEffect(() => {
        const footer = footerRef.current;
        const headline = headlineRef.current;

        if (!footer || !headline || prefersReducedMotion) return undefined;

        const revealTargets = Array.from(footer.querySelectorAll("[data-footer-reveal]"));

        if (revealTargets.length === 0) return undefined;

        const context = gsap.context(() => {
            // Hide targets before paint; each one is revealed only by its own viewport trigger.
            gsap.set(revealTargets, {
                autoAlpha: 0,
                y: 22,
            });

            revealTargets.forEach((target) => {
                gsap.to(target, {
                    autoAlpha: 1,
                    y: 0,
                    duration: FOOTER_ITEM_REVEAL_DURATION,
                    ease: "power2.out",
                    scrollTrigger: {
                        // All independent item tweens begin exactly when the headline starts revealing words.
                        trigger: headline,
                        start: FOOTER_HEADLINE_REVEAL_START,
                        once: false,
                        // Reverse only after the element crosses its start boundary while leaving the active area.
                        // Reversing onEnterBack hides it prematurely while it is still visible.
                        toggleActions: "play none none reverse",
                        invalidateOnRefresh: true,
                    },
                });
            });
        }, footer);

        return () => context.revert();
    }, [prefersReducedMotion]);

    return (
        <footer ref={footerRef} className="site-footer">
            <div className="site-footer-panel w-full">
                <div className="footer-top">
                    <div className="footer-intro">
                        <div className="footer-brand-reveal" data-footer-reveal>
                            <AppLink to="/" className="brand brand--footer" aria-label="Conecta Local — início">
                                <span className="brand-mark" aria-hidden="true">
                                    <House size={21} />
                                </span>
                                <span className="brand-name">
                                    Conecta <strong>Local</strong>
                                </span>
                            </AppLink>
                        </div>

                        <h2 ref={headlineRef} className="footer-headline">
                            <TextRevealByWord progress={scrollYProgress} reducedMotion={prefersReducedMotion} lines={["Encontre serviços locais", "com mais facilidade."]} />
                        </h2>

                        <p className="footer-description" data-footer-reveal>
                            Descubra serviços publicados na sua região e encontre um caminho mais simples para conhecer quem pode ajudar.
                        </p>

                        <div className="footer-project-note" data-footer-reveal>
                            <span className="footer-project-indicator" aria-hidden="true" />
                            Projeto acadêmico <span aria-hidden="true">·</span> versão demonstrativa
                        </div>
                    </div>

                    <div className="footer-cta">
                        <span className="footer-cta-eyebrow" data-footer-reveal>
                            Comece por aqui
                        </span>

                        <h3 data-footer-reveal>
                            O que você precisa hoje?
                        </h3>

                        <p data-footer-reveal>
                            Explore os serviços disponíveis ou conheça a área demonstrativa destinada aos profissionais.
                        </p>

                        <div className="footer-cta-actions">
                            <AppLink data-footer-reveal to="/servicos" className="footer-action footer-action--primary">
                                Explorar serviços
                                <ArrowUpRight size={17} aria-hidden="true" />
                            </AppLink>
                            <AppLink data-footer-reveal to="/?auth=demo&mode=register" className="footer-action footer-action--secondary">
                                Oferecer um serviço
                                <ArrowUpRight size={17} aria-hidden="true" />
                            </AppLink>
                        </div>
                    </div>
                </div>

                <nav className="footer-directory" aria-label="Links do rodapé">
                    {footerGroups.map((group) => (
                        <div className="footer-nav-column" key={group.title}>
                            <h3 data-footer-reveal>
                                {group.title}
                            </h3>

                            <ul>
                                {group.links.map((link) => (
                                    <li data-footer-reveal key={link.label}>
                                        {link.external ? (
                                            <a href={link.href} target="_blank" rel="noreferrer">
                                                {link.label}
                                                <ArrowUpRight size={13} aria-hidden="true" />
                                            </a>
                                        ) : (
                                            <AppLink to={link.to}>{link.label}</AppLink>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}

                    <div className="footer-nav-column footer-information">
                        <h3 data-footer-reveal>
                            Sobre o Conecta Local
                        </h3>

                        <ul>
                            {projectInformation.map(({ label, icon: Icon }) => (
                                <li data-footer-reveal key={label}>
                                    <span>
                                        <Icon size={14} aria-hidden="true" />
                                        {label}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </nav>

                <div className="footer-legal">
                    <span data-footer-reveal>© {new Date().getFullYear()} Conecta Local.</span>
                    <span data-footer-reveal>Feito para aproximar pessoas e serviços da região.</span>
                </div>
            </div>
        </footer>
    );
}
