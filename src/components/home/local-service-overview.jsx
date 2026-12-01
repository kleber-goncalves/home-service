import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ServiceImage from "@/components/public/service-image";

gsap.registerPlugin(ScrollTrigger);

function renderRevealWords(text, prefix) {
    const words = text.trim().split(/\s+/);

    return words.map((word, index) => (
        <span className="home-local-overview-word" key={`${prefix}-${index}`}>
            {word}{index < words.length - 1 ? " " : ""}
        </span>
    ));
}

function formatCount(value) {
    return new Intl.NumberFormat("pt-BR").format(value);
}

export default function LocalServiceOverview({
    realServices = [],
    demoServices = [],
    categories = [],
    cities = [],
    loading = false,
    error = false,
}) {
    const introRef = useRef(null);
    const titleRef = useRef(null);

    useLayoutEffect(() => {
        const intro = introRef.current;
        const title = titleRef.current;
        const words = title?.querySelectorAll(".home-local-overview-word");
        const prefersReducedMotion = typeof window !== "undefined"
            && typeof window.matchMedia === "function"
            && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        if (!intro || !words?.length || prefersReducedMotion) return undefined;

        const animationContext = gsap.context(() => {
            gsap.fromTo(
                words,
                { opacity: 0.22 },
                {
                    opacity: 1,
                    ease: "none",
                    stagger: { each: 0.035 },
                    scrollTrigger: {
                        trigger: intro,
                        start: "top 88%",
                        end: "bottom 22%",
                        scrub: 0.35,
                        invalidateOnRefresh: true,
                    },
                },
            );
        }, intro);

        return () => animationContext.revert();
    }, []);

    const photoServices = [...realServices, ...demoServices]
        .filter((service) => service?.images?.some((image) => image?.url))
        .slice(0, 3);

    const metrics = [
        {
            value: loading || error ? "—" : formatCount(realServices.length),
            label: "serviços publicados listados",
        },
        {
            value: loading ? "—" : formatCount(demoServices.length),
            label: "exemplos fictícios para conhecer",
        },
        {
            value: loading || error ? "—" : formatCount(categories.length),
            label: "categorias disponíveis",
        },
        {
            value: loading || error ? "—" : formatCount(cities.length),
            label: "localidades no filtro",
        },
    ];

    return (
        <section className="home-local-overview" aria-labelledby="home-local-overview-title">
            <div className=" w-full px-4 sm:px-6 lg:px-29">
                <div className="home-local-overview-intro" ref={introRef}>
                    <div className="home-local-overview-copy">
                        <h2 id="home-local-overview-title" ref={titleRef}>
                            {renderRevealWords("Encontre serviços para cuidar da casa e da rotina", "lead")}
                            <span className="home-local-overview-line"> {renderRevealWords("sem complicar o caminho.", "highlight")}</span>
                            <span className="home-local-overview-line"> {renderRevealWords("Explore categorias, conheça exemplos de demonstração e consulte os serviços publicados no Conecta Local.", "support")}</span>
                        </h2>
                    </div>

                    <div className="home-local-overview-gallery" role="group" aria-label="Imagens de serviços e exemplos do catálogo">
                        {photoServices.map((service) => {
                            const image = service.images.find((item) => item?.url);

                            return (
                                <figure className="home-local-overview-photo" key={service.id}>
                                    <ServiceImage image={image} alt={image.alt || `Imagem do serviço: ${service.title}`} loading="lazy" />
                                </figure>
                            );
                        })}
                    </div>
                </div>

                <ul className="home-local-overview-metrics" aria-label="Indicadores do catálogo público">
                    {metrics.map((metric) => (
                        <li className="home-local-overview-metric" key={metric.label}>
                            <strong>{metric.value}</strong>
                            <span>{metric.label}</span>
                        </li>
                    ))}
                </ul>

                <p className="home-local-overview-note">{error ? "Os exemplos continuam disponíveis; não foi possível atualizar todos os indicadores do catálogo." : "Indicadores calculados com os dados retornados pelo catálogo público. A lista de serviços considera até os 100 registros publicados mais recentes."}</p>
            </div>
        </section>
    );
}
