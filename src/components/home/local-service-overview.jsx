import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useReducedMotion, useScroll } from "framer-motion";
import ServiceImage from "@/components/public/service-image";
import TextRevealByWord from "@/components/ui/text-reveal";
import ScrollReveal from "@/components/ui/scroll-reveal";
import Skeleton from "@/components/ui/skeleton";

gsap.registerPlugin(ScrollTrigger);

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
    const introTrackRef = useRef(null);
    const galleryRef = useRef(null);
    const prefersReducedMotion = useReducedMotion();
    const { scrollYProgress } = useScroll({
        target: introTrackRef,
        offset: ["start start", "end end"],
    });

    const photoServices = [...realServices, ...demoServices]
        .filter((service) => service?.images?.some((image) => image?.url))
        .slice(0, 3);
    const photoServiceKey = photoServices.map((service) => service.id).join("|");
    const galleryCenterIndex = Math.min(1, photoServices.length - 1);

    useLayoutEffect(() => {
        const gallery = galleryRef.current;

        if (!gallery || prefersReducedMotion) {
            return undefined;
        }

        const photos = gsap.utils.toArray("[data-gallery-item]", gallery);

        if (photos.length === 0) {
            return undefined;
        }

        const centerPhoto = photos.find((photo) => photo.dataset.galleryRole === "center") || photos[0];
        const sidePhotos = photos.filter((photo) => photo !== centerPhoto);
        const centerBounds = centerPhoto.getBoundingClientRect();
        const centerX = centerBounds.left + centerBounds.width / 2;
        const centerY = centerBounds.top + centerBounds.height / 2;
        const sideOffsets = sidePhotos.map((photo) => {
            const bounds = photo.getBoundingClientRect();

            return {
                x: centerX - (bounds.left + bounds.width / 2),
                y: centerY - (bounds.top + bounds.height / 2),
            };
        });

        const context = gsap.context(() => {
            gsap.set(centerPhoto, {
                autoAlpha: 0,
                scale: 0.82,
                transformOrigin: "50% 50%",
            });

            sidePhotos.forEach((photo, index) => {
                gsap.set(photo, {
                    autoAlpha: 0,
                    scale: 0.72,
                    x: sideOffsets[index].x,
                    y: sideOffsets[index].y,
                    transformOrigin: "50% 50%",
                });
            });

            const timeline = gsap.timeline({
                scrollTrigger: {
                    trigger: gallery,
                    start: "top 78%",
                    once: true,
                },
            });

            timeline.to(centerPhoto, {
                autoAlpha: 1,
                scale: 1,
                duration: 0.68,
                ease: "power3.out",
            });

            if (sidePhotos.length > 0) {
                timeline.to(
                    sidePhotos,
                    {
                        autoAlpha: 1,
                        scale: 1,
                        x: 0,
                        y: 0,
                        duration: 0.88,
                        ease: "power3.out",
                        stagger: 0.12,
                    },
                    "+=0.1",
                );
            }
        }, gallery);

        return () => context.revert();
    }, [prefersReducedMotion, photoServiceKey]);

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
            <div className="w-full px-4 sm:px-6 lg:px-29">
                <div
                    ref={introTrackRef}
                    className={`home-local-overview-intro-track${prefersReducedMotion ? " is-static" : ""}`}
                >
                    <div className="home-local-overview-intro">
                        <div className="home-local-overview-copy">
                            <h2 id="home-local-overview-title">
                                <TextRevealByWord
                                    progress={scrollYProgress}
                                    reducedMotion={prefersReducedMotion}
                                    lines={[
                                        "Encontre serviços para cuidar da casa e da rotina",
                                        "sem complicar o caminho.",
                                        "Explore categorias, conheça exemplos de demonstração e consulte os serviços publicados no Conecta Local.",
                                    ]}
                                    lineClassName="home-local-overview-line"
                                />
                            </h2>
                        </div>

                        <div
                            ref={galleryRef}
                            className="home-local-overview-gallery"
                            role="group"
                            aria-label="Imagens de serviços e exemplos do catálogo" aria-busy={loading}
                        >
                            {loading
                                ? Array.from({ length: 3 }, (_, index) => (
                                    <figure className="home-local-overview-photo" aria-hidden="true" key={`gallery-skeleton-${index}`}>
                                        <Skeleton className="home-local-overview-photo-skeleton" />
                                    </figure>
                                ))
                                : photoServices.map((service, index) => {
                                    const image = service.images.find((item) => item?.url);

                                    return (
                                        <figure
                                            className="home-local-overview-photo"
                                            data-gallery-item
                                            data-gallery-role={index === galleryCenterIndex ? "center" : "side"}
                                            key={service.id}
                                        >
                                            <ServiceImage image={image} alt={image.alt || `Imagem do serviço: ${service.title}`} loading="lazy" />
                                        </figure>
                                    );
                                })}
                        </div>
                    </div>
                </div>

                <ScrollReveal as="ul" className="home-local-overview-metrics" aria-label="Indicadores do catálogo público" aria-busy={loading} staggerChildren stagger={0.07}>
                    {metrics.map((metric) => (
                        <li className="home-local-overview-metric" key={metric.label}>
                            <strong>
                                {loading ? <Skeleton className="home-local-overview-metric-value-skeleton" /> : metric.value}
                            </strong>
                            <span>
                                {loading ? <Skeleton className="home-local-overview-metric-label-skeleton" /> : metric.label}
                            </span>
                        </li>
                    ))}
                </ScrollReveal>

                <ScrollReveal as="p" className="home-local-overview-note">{error ? "Os exemplos continuam disponíveis; não foi possível atualizar todos os indicadores do catálogo." : "Indicadores calculados com os dados retornados pelo catálogo público. A lista de serviços considera até os 100 registros publicados mais recentes."}</ScrollReveal>
            </div>
        </section>
    );
}
