import { useEffect, useState } from "react";
import { ArrowLeft, BriefcaseBusiness, MapPin, MessageCircle, UserRound } from "lucide-react";
import SiteHeader from "@/components/home/site-header";
import SiteFooter from "@/components/public/site-footer";
import AppLink from "@/components/public/app-link";
import InteractiveFillLink from "@/components/ui/interactive-fill-link";
import ServiceImage from "@/components/public/service-image";
import HomeFeaturedServiceCard from "@/components/home/featured-service-card";
import { Button } from "@/components/ui/button";
import { CatalogState, CatalogInlineState } from "@/components/public/catalog-state";
import { PublicProfessionalSkeleton } from "@/components/public/catalog-skeletons";
import { mapPublicProfessional, mapPublicService } from "@/lib/public-catalog";
import { appRequest } from "@/services/app-api";

const PAGE_SIZE = 12;

function createWhatsappUrl(phone, professionalName) {
    const digits = String(phone || "").replace(/\D/g, "");
    if (!/^55\d{10,11}$/.test(digits)) return null;
    const message = encodeURIComponent(
        `Olá! Encontrei seu perfil, ${professionalName}, no Conecta Local e gostaria de mais informações sobre seus serviços.`,
    );
    return `https://wa.me/${digits}?text=${message}`;
}

function formatServiceCount(total, mode) {
    const count = new Intl.NumberFormat("pt-BR").format(total);
    if (mode === "featured") return count + " serviço" + (total === 1 ? "" : "s") + " em destaque";
    return count + " serviço" + (total === 1 ? "" : "s") + " publicado" + (total === 1 ? "" : "s");
}

export default function PublicProfessionalPage({ professionalId }) {
    const [status, setStatus] = useState("loading");
    const [professional, setProfessional] = useState(null);
    const [services, setServices] = useState([]);
    const [totalServices, setTotalServices] = useState(0);
    const [nextOffset, setNextOffset] = useState(null);
    const [loadingMore, setLoadingMore] = useState(false);
    const [loadMoreError, setLoadMoreError] = useState(false);

    useEffect(() => {
        let cancelled = false;
        appRequest("public.professional", { professionalId, offset: 0, limit: PAGE_SIZE })
            .then((result) => {
                if (cancelled) return;
                const mappedProfessional = mapPublicProfessional(result?.professional);
                if (!mappedProfessional) {
                    setStatus("not-found");
                    return;
                }

                const mappedServices = Array.isArray(result.services)
                    ? result.services.map(mapPublicService)
                    : [];
                setProfessional(mappedProfessional);
                setServices(mappedServices);
                setTotalServices(Number.isSafeInteger(result.totalServices) ? result.totalServices : mappedServices.length);
                setNextOffset(Number.isSafeInteger(result.nextOffset) ? result.nextOffset : null);
                setStatus("ready");
            })
            .catch(() => {
                if (!cancelled) setStatus("error");
            });

        return () => {
            cancelled = true;
        };
    }, [professionalId]);

    async function loadMoreServices() {
        if (nextOffset === null || loadingMore) return;
        setLoadingMore(true);
        setLoadMoreError(false);
        try {
            const result = await appRequest("public.professional", {
                professionalId,
                offset: nextOffset,
                limit: PAGE_SIZE,
            });
            const newServices = Array.isArray(result.services)
                ? result.services.map(mapPublicService)
                : [];
            setServices((current) => {
                const existingIds = new Set(current.map((service) => service.id));
                return [...current, ...newServices.filter((service) => !existingIds.has(service.id))];
            });
            setTotalServices(Number.isSafeInteger(result.totalServices) ? result.totalServices : totalServices);
            setNextOffset(Number.isSafeInteger(result.nextOffset) ? result.nextOffset : null);
        } catch {
            setLoadMoreError(true);
        } finally {
            setLoadingMore(false);
        }
    }

    const whatsappUrl = professional
        ? createWhatsappUrl(professional.whatsapp, professional.name)
        : null;
    const cityLabel = professional?.city
        ? [professional.city.name, professional.city.state].filter(Boolean).join(" - ")
        : "Localidade não informada";

    return (
        <>
            <SiteHeader active="servicos" />
            <main className="public-page professional-public-page" id="conteudo" tabIndex="-1">
                <section className="public-content-section professional-public-section">
                    <div className="w-full px-4 sm:px-6 lg:px-29">
                        <AppLink to="/servicos" className="catalog-back-link">
                            <ArrowLeft size={16} aria-hidden="true" /> Voltar para serviços
                        </AppLink>

                        {status === "loading" ? (
                            <PublicProfessionalSkeleton />
                        ) : status === "error" ? (
                            <CatalogState className="catalog-state--error" role="alert">
                                <h1>Não foi possível carregar este perfil.</h1>
                                <p>Verifique sua conexão e tente novamente.</p>
                                <Button type="button" variant="outline" onClick={() => window.location.reload()}>
                                    Tentar novamente
                                </Button>
                            </CatalogState>
                        ) : status === "not-found" || !professional ? (
                            <CatalogState>
                                <h1>Profissional não encontrado</h1>
                                <p>Este perfil pode estar indisponível ou não possuir uma conta ativa no Conecta Local.</p>
                                <InteractiveFillLink to="/servicos" className="catalog-service-link">
                                    Explorar serviços
                                </InteractiveFillLink>
                            </CatalogState>
                        ) : (
                            <>
                                <section className="professional-public-profile-card" aria-labelledby="professional-public-name">
                                    <div className="professional-public-photo-wrap">
                                        {professional.photo ? (
                                            <ServiceImage
                                                image={professional.photo}
                                                alt={`Foto de perfil de ${professional.name}`}
                                                className="professional-public-photo"
                                                loading="eager"
                                            />
                                        ) : (
                                            <div className="professional-public-photo-placeholder" aria-hidden="true">
                                                <UserRound size={42} strokeWidth={1.5} />
                                            </div>
                                        )}
                                    </div>

                                    <div className="professional-public-profile-copy">
                                        <span className="section-eyebrow">PERFIL PROFISSIONAL</span>
                                        <h1 id="professional-public-name">{professional.name}</h1>
                                        <div className="professional-public-meta">
                                            <span><MapPin size={16} aria-hidden="true" />{cityLabel}</span>
                                            <span><BriefcaseBusiness size={16} aria-hidden="true" />{formatServiceCount(totalServices)}</span>
                                        </div>
                                        {professional.presentation && (
                                            <p className="professional-public-presentation">{professional.presentation}</p>
                                        )}
                                        {professional.neighborhoods && (
                                            <p className="professional-public-neighborhoods">
                                                <strong>Regiões atendidas:</strong> {professional.neighborhoods}
                                            </p>
                                        )}
                                        {whatsappUrl && (
                                            <InteractiveFillLink
                                                className="professional-public-contact"
                                                href={whatsappUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                            >
                                                <MessageCircle size={18} aria-hidden="true" />
                                                Entrar em contato pelo WhatsApp
                                            </InteractiveFillLink>
                                        )}
                                    </div>
                                </section>

                                <section className="professional-public-services" aria-labelledby="professional-public-services-title">
                                    <div className="professional-public-services-heading">
                                        <div>
                                            <span className="section-eyebrow">{professional.serviceDisplayMode === "featured" ? "SERVIÇOS EM DESTAQUE" : "SERVIÇOS PUBLICADOS"}</span>
                                            <h2 id="professional-public-services-title">{professional.serviceDisplayMode === "featured" ? "Serviços em destaque" : "Serviços oferecidos"}</h2>
                                            <p>{professional.serviceDisplayMode === "featured" ? "Estes são os serviços escolhidos pelo profissional para aparecer em destaque." : "Conheça os serviços que este profissional disponibiliza no Conecta Local."}</p>
                                        </div>
                                        <strong>{formatServiceCount(totalServices, professional.serviceDisplayMode)}</strong>
                                    </div>

                                    {services.length ? (
                                        <div className="home-featured-service-grid">
                                            {services.map((service) => (
                                                <HomeFeaturedServiceCard service={service} key={service.id} />
                                            ))}
                                        </div>
                                    ) : (
                                        <CatalogState>
                                            <h3>{professional.serviceDisplayMode === "featured" ? "Nenhum serviço em destaque disponível." : "Nenhum serviço publicado no momento."}</h3>
                                            <p>{professional.serviceDisplayMode === "featured" ? "Os serviços selecionados podem estar pausados ou indisponíveis no momento." : "Este profissional ainda não possui serviços disponíveis na vitrine."}</p>
                                        </CatalogState>
                                    )}

                                    {loadMoreError && (
                                        <CatalogInlineState className="catalog-inline-state--error">
                                            Não foi possível carregar os próximos serviços.
                                        </CatalogInlineState>
                                    )}
                                    {nextOffset !== null && (
                                        <div className="professional-public-load-more">
                                            <Button type="button" variant="outline" onClick={loadMoreServices} disabled={loadingMore}>
                                                {loadingMore ? "Carregando..." : "Ver mais serviços"}
                                            </Button>
                                        </div>
                                    )}
                                </section>
                            </>
                        )}
                    </div>
                </section>
            </main>
            <SiteFooter />
        </>
    );
}
