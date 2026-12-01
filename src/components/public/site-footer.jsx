import { useRef } from "react";
import { useReducedMotion, useScroll } from "framer-motion";
import {
    ArrowUpRight,
    BriefcaseBusiness,
    Compass,
    House,
    Layers3,
} from "lucide-react";
import AppLink from "@/components/public/app-link";
import ScrollReveal from "@/components/ui/scroll-reveal";
import TextRevealByWord from "@/components/ui/text-reveal";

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
    const headlineRef = useRef(null);
    const prefersReducedMotion = useReducedMotion();
    const { scrollYProgress } = useScroll({
        target: headlineRef,
        offset: ["start 88%", "end 44%"],
    });

    return (
        <footer className="site-footer">
            <div className="site-footer-panel w-full">
                <div className="footer-top">
                    <div className="footer-intro">
                        <ScrollReveal
                            as="div"
                            className="footer-brand-reveal"
                            start="top 90%"
                            y={12}
                            duration={0.58}
                            ease="power3.out"
                        >
                            <AppLink
                                to="/"
                                className="brand brand--footer"
                                aria-label="Conecta Local — início"
                            >
                                <span className="brand-mark" aria-hidden="true">
                                    <House size={21} />
                                </span>
                                <span className="brand-name">
                                    Conecta <strong>Local</strong>
                                </span>
                            </AppLink>
                        </ScrollReveal>

                        <h2 ref={headlineRef} className="footer-headline">
                            <TextRevealByWord
                                progress={scrollYProgress}
                                reducedMotion={prefersReducedMotion}
                                lines={[
                                    "Encontre serviços locais",
                                    "com mais facilidade.",
                                ]}
                            />
                        </h2>

                        <ScrollReveal
                            as="p"
                            className="footer-description"
                            start="top 90%"
                            y={12}
                            duration={0.58}
                            ease="power3.out"
                        >
                            Descubra serviços publicados na sua região e encontre um caminho mais
                            simples para conhecer quem pode ajudar.
                        </ScrollReveal>

                        <ScrollReveal
                            as="div"
                            className="footer-project-note"
                            start="top 90%"
                            y={10}
                            duration={0.56}
                            ease="power3.out"
                        >
                            <span className="footer-project-indicator" aria-hidden="true" />
                            Projeto acadêmico <span aria-hidden="true">·</span> versão demonstrativa
                        </ScrollReveal>
                    </div>

                    <div className="footer-cta">
                        <ScrollReveal
                            as="span"
                            className="footer-cta-eyebrow"
                            start="top 90%"
                            y={10}
                            duration={0.52}
                            ease="power3.out"
                        >
                            Comece por aqui
                        </ScrollReveal>

                        <ScrollReveal
                            as="h3"
                            start="top 90%"
                            y={12}
                            duration={0.58}
                            ease="power3.out"
                        >
                            O que você precisa hoje?
                        </ScrollReveal>

                        <ScrollReveal
                            as="p"
                            start="top 90%"
                            y={12}
                            duration={0.58}
                            ease="power3.out"
                        >
                            Explore os serviços disponíveis ou conheça a área demonstrativa
                            destinada aos profissionais.
                        </ScrollReveal>

                        <ScrollReveal
                            as="div"
                            className="footer-cta-actions"
                            start="top 92%"
                            y={12}
                            duration={0.56}
                            ease="power3.out"
                            staggerChildren
                            stagger={0.09}
                        >
                            <AppLink to="/servicos" className="footer-action footer-action--primary">
                                Explorar serviços
                                <ArrowUpRight size={17} aria-hidden="true" />
                            </AppLink>
                            <AppLink
                                to="/?auth=demo&mode=register"
                                className="footer-action footer-action--secondary"
                            >
                                Oferecer um serviço
                                <ArrowUpRight size={17} aria-hidden="true" />
                            </AppLink>
                        </ScrollReveal>
                    </div>
                </div>

                <nav className="footer-directory" aria-label="Links do rodapé">
                    {footerGroups.map((group) => (
                        <div className="footer-nav-column" key={group.title}>
                            <ScrollReveal
                                as="h3"
                                start="top 92%"
                                y={10}
                                duration={0.52}
                                ease="power3.out"
                            >
                                {group.title}
                            </ScrollReveal>

                            <ScrollReveal
                                as="ul"
                                start="top 92%"
                                y={12}
                                duration={0.56}
                                ease="power3.out"
                                staggerChildren
                                stagger={0.065}
                            >
                                {group.links.map((link) => (
                                    <li key={link.label}>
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
                            </ScrollReveal>
                        </div>
                    ))}

                    <div className="footer-nav-column footer-information">
                        <ScrollReveal
                            as="h3"
                            start="top 92%"
                            y={10}
                            duration={0.52}
                            ease="power3.out"
                        >
                            Sobre o Conecta Local
                        </ScrollReveal>

                        <ScrollReveal
                            as="ul"
                            start="top 92%"
                            y={12}
                            duration={0.56}
                            ease="power3.out"
                            staggerChildren
                            stagger={0.065}
                        >
                            {projectInformation.map(({ label, icon: Icon }) => (
                                <li key={label}>
                                    <span>
                                        <Icon size={14} aria-hidden="true" />
                                        {label}
                                    </span>
                                </li>
                            ))}
                        </ScrollReveal>
                    </div>
                </nav>

                <ScrollReveal
                    as="div"
                    className="footer-legal"
                    start="top 94%"
                    y={10}
                    duration={0.56}
                    ease="power3.out"
                    staggerChildren
                    stagger={0.08}
                >
                    <span>© {new Date().getFullYear()} Conecta Local.</span>
                    <span>Feito para aproximar pessoas e serviços da região.</span>
                </ScrollReveal>
            </div>
        </footer>
    );
}
