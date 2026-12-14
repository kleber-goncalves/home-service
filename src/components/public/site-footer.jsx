import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion, useScroll } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, BriefcaseBusiness, ChevronDown, Compass, Layers3 } from "lucide-react";
import AppLink from "@/components/public/app-link";
import InteractiveFillLink from "@/components/ui/interactive-fill-link";
import TextRevealByWord from "@/components/ui/text-reveal";

gsap.registerPlugin(ScrollTrigger);

//Os itens gerais do rodapé começam depois que o título se move para cima da área visível da tela..
const FOOTER_ITEM_REVEAL_START = "top 67%";
// O diretório aguarda mais tempo do que os outros itens do rodapé antes de ser exibido..
const FOOTER_DIRECTORY_REVEAL_START = "top 96%";
const FOOTER_ITEM_REVEAL_DURATION = 0.65;
const FOOTER_MOBILE_QUERY = "(max-width: 760px)";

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
    const directoryRef = useRef(null);
    const prefersReducedMotion = useReducedMotion();
    const [isMobileViewport, setIsMobileViewport] = useState(() =>
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia(FOOTER_MOBILE_QUERY).matches
    );
    const [mobileDetailsExpanded, setMobileDetailsExpanded] = useState(false);
    const isDirectoryExpanded = !isMobileViewport || mobileDetailsExpanded;
    const isMobileCollapsed = isMobileViewport && !mobileDetailsExpanded;
    const { scrollYProgress } = useScroll({
        target: headlineRef,
        offset: ["start 80%", "end 55%"],
    });

    useEffect(() => {
        if (typeof window === "undefined" || typeof window.matchMedia !== "function") return undefined;

        const mediaQuery = window.matchMedia(FOOTER_MOBILE_QUERY);
        const syncViewport = ({ matches }) => {
            setIsMobileViewport(matches);
            setMobileDetailsExpanded(!matches);
        };

        syncViewport(mediaQuery);
        if (typeof mediaQuery.addEventListener === "function") {
            mediaQuery.addEventListener("change", syncViewport);
        } else {
            mediaQuery.addListener(syncViewport);
        }

        return () => {
            if (typeof mediaQuery.removeEventListener === "function") {
                mediaQuery.removeEventListener("change", syncViewport);
            } else {
                mediaQuery.removeListener(syncViewport);
            }
        };
    }, []);

    useLayoutEffect(() => {
        const footer = footerRef.current;
        const headline = headlineRef.current;
        const directory = directoryRef.current;

        if (!footer || !headline || !directory || prefersReducedMotion) return undefined;

        // Keep the directory out of the general group so it can use a later trigger.
        const footerTargets = Array.from(footer.querySelectorAll("[data-footer-reveal]"));
        const directoryTargets = Array.from(directory.querySelectorAll("[data-footer-reveal]"));
        const directoryTargetSet = new Set(directoryTargets);
        const revealTargets = footerTargets.filter((target) => !directoryTargetSet.has(target));

        if (revealTargets.length === 0 && directoryTargets.length === 0) return undefined;

        const context = gsap.context(() => {
            // Both groups start hidden before paint, but each has an independent trigger time.
            gsap.set(revealTargets, {
                autoAlpha: 0,
                y: 22,
            });
            gsap.set(directoryTargets, {
                autoAlpha: 0,
                y: 22,
            });

            // The brand, description, CTA and legal items use the earlier footer trigger.
            revealTargets.forEach((target) => {
                gsap.to(target, {
                    autoAlpha: 1,
                    y: 0,
                    duration: FOOTER_ITEM_REVEAL_DURATION,
                    ease: "power2.out",
                    scrollTrigger: {
                        trigger: headline,
                        start: FOOTER_ITEM_REVEAL_START,
                        once: false,
                        toggleActions: "play none none reverse",
                        invalidateOnRefresh: true,
                    },
                });
            });

            // Directory headings and links use the same motion, but start later.
            directoryTargets.forEach((target) => {
                gsap.to(target, {
                    autoAlpha: 1,
                    y: 0,
                    duration: FOOTER_ITEM_REVEAL_DURATION,
                    ease: "power2.out",
                    scrollTrigger: {
                        trigger: headline,
                        start: FOOTER_DIRECTORY_REVEAL_START,
                        once: false,
                        toggleActions: "play none none reverse",
                        invalidateOnRefresh: true,
                    },
                });
            });
        }, footer);

        return () => context.revert();
    }, [prefersReducedMotion]);

    // The directory changes the document height; refresh ScrollTrigger after each state change.
    useLayoutEffect(() => {
        ScrollTrigger.refresh();
    }, [isDirectoryExpanded]);

    return (
        <footer ref={footerRef} className="site-footer">
            <div className={"site-footer-panel w-full" + (isMobileCollapsed ? " is-mobile-collapsed" : "")}>
                <div className="footer-top">
                    <div className="footer-intro">
                        <div className="footer-brand-reveal" data-footer-reveal>
                            <AppLink to="/" className="brand brand--footer" aria-label="AgiPerto — início">
                                <img className="brand-mark" src="/Logo AgiPerto com Ícone de Localização-sm-fund-soz.png" alt="" srcset="" />
                                <div className="brande-contect-txt">
                                    <span className="brand-name">AgiPerto</span>
                                    <span className="brand-txt">Agilidade que aproxima.</span>
                                </div>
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

                        <h3 data-footer-reveal>O que você precisa hoje?</h3>

                        <p data-footer-reveal>Explore os serviços disponíveis ou conheça a área demonstrativa destinada aos profissionais.</p>

                        <div className="footer-cta-actions">
                            <InteractiveFillLink data-footer-reveal to="/servicos" className="footer-action footer-action--primary">
                                Explorar serviços
                                <ArrowUpRight size={17} aria-hidden="true" />
                            </InteractiveFillLink>
                            <InteractiveFillLink data-footer-reveal to="/?auth=demo&mode=register" className="footer-action footer-action--secondary">
                                Oferecer um serviço
                                <ArrowUpRight size={17} aria-hidden="true" />
                            </InteractiveFillLink>
                        </div>
                    </div>
                </div>

                <button
                    className="footer-mobile-toggle"
                    type="button"
                    aria-controls="site-footer-details"
                    aria-expanded={isDirectoryExpanded}
                    onClick={() => setMobileDetailsExpanded((expanded) => !expanded)}
                >
                    <span className="footer-mobile-toggle-copy">
                        <span className="footer-mobile-toggle-label">
                            {isDirectoryExpanded ? "Ocultar informações" : "Mais informações"}
                        </span>
                        <span className="footer-mobile-toggle-hint">
                            Navegação, projeto e links úteis
                        </span>
                    </span>
                    <ChevronDown className="footer-mobile-toggle-icon" size={19} aria-hidden="true" />
                </button>

                <div
                    id="site-footer-details"
                    className={"footer-mobile-details" + (isDirectoryExpanded ? " is-expanded" : "")}
                    aria-hidden={!isDirectoryExpanded}
                    inert={!isDirectoryExpanded}
                    onTransitionEnd={(event) => {
                        if (event.target === event.currentTarget && event.propertyName === "grid-template-rows") {
                            ScrollTrigger.refresh();
                        }
                    }}
                >
                    <div className="footer-mobile-details-inner">
                        <nav ref={directoryRef} className="footer-directory" aria-label="Links do rodapé">
                    {footerGroups.map((group) => (
                        <div className="footer-nav-column" key={group.title}>
                            <h3 data-footer-reveal>{group.title}</h3>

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
                        <h3 data-footer-reveal>Sobre o AgiPerto</h3>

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
                            <span data-footer-reveal>© {new Date().getFullYear()} AgiPerto.</span>
                            <span data-footer-reveal>Feito para aproximar pessoas e serviços da região.</span>
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    );
}
