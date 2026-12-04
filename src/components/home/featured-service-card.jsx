import {
    ArrowUpRight,
    BriefcaseBusiness,
    Brush,
    Droplets,
    Hammer,
    House,
    Image as ImageIcon,
    Leaf,
    MapPin,
    Paintbrush,
    Wrench,
    UserRound,
    Zap,
} from "lucide-react";
import AppLink from "@/components/public/app-link";
import InteractiveFillLink from "@/components/ui/interactive-fill-link";
import ServiceImage from "@/components/public/service-image";
import { useRef, useState } from "react";
import useScrollReveal from "@/hooks/use-scroll-reveal";
import { getServicePriceLabel } from "@/lib/service-pricing";

function CategoryIcon({ category = "" }) {
    const normalized = String(category)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("pt-BR");

    if (/limpez|faxin/.test(normalized)) return <Brush size={54} strokeWidth={1.25} aria-hidden="true" />;
    if (/eletric/.test(normalized)) return <Zap size={54} strokeWidth={1.25} aria-hidden="true" />;
    if (/hidraul|encan/.test(normalized)) return <Droplets size={54} strokeWidth={1.25} aria-hidden="true" />;
    if (/constr|reform|obra|montag|moveis/.test(normalized)) return <Hammer size={54} strokeWidth={1.25} aria-hidden="true" />;
    if (/pint/.test(normalized)) return <Paintbrush size={54} strokeWidth={1.25} aria-hidden="true" />;
    if (/jardin|paisag/.test(normalized)) return <Leaf size={54} strokeWidth={1.25} aria-hidden="true" />;
    if (/manuten|repar/.test(normalized)) return <Wrench size={54} strokeWidth={1.25} aria-hidden="true" />;
    if (/domestic|residencial|casa/.test(normalized)) return <House size={54} strokeWidth={1.25} aria-hidden="true" />;

    return <BriefcaseBusiness size={54} strokeWidth={1.25} aria-hidden="true" />;
}

function ProfessionalAvatar({ photo }) {
    const photoUrl = photo?.url || "";
    const [failedPhotoUrl, setFailedPhotoUrl] = useState("");

    return (
        <span className="account-avatar" aria-hidden="true">
            <UserRound size={18} />
            {photoUrl && failedPhotoUrl !== photoUrl && (
                <img
                    className="account-avatar-image"
                    src={photoUrl}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    onError={() => setFailedPhotoUrl(photoUrl)}
                />
            )}
        </span>
    );
}

export default function HomeFeaturedServiceCard({ service, demoHref = "/servicos" }) {
    const cardRef = useRef(null);
    useScrollReveal(cardRef, { y: 28, duration: 0.98, start: "top 90%" });
    const image = service.images?.[0] || null;
    const additionalImages = Math.max(0, (service.images?.length || 0) - 1);
    const serviceHref = service.isDemo
        ? demoHref
        : `/servicos/${encodeURIComponent(service.id)}`;
    const location = service.isDemo
        ? "Sem localidade real"
        : (service.cityLabel || "Localidade não informada");
    const professionalName = service.professionalName || "Profissional não informado";
    const priceLabel = service.isDemo ? "" : getServicePriceLabel(service.priceMode, service.priceCents);

    return (
        <article ref={cardRef} className="home-featured-service-card">
            <div className="home-featured-service-media">
                <AppLink to={serviceHref} className="home-featured-service-image-link" aria-label={service.isDemo ? "Consultar catálogo de serviços de demonstração" : `Ver detalhes de ${service.title}`}>
                    <ServiceImage image={image} alt={image ? `Imagem do serviço ${service.title}` : `Imagem indisponível para ${service.title}`} className="home-featured-service-image" />
                </AppLink>
                {service.isDemo && <span className="home-featured-service-demo-tag">Exemplo ilustrativo</span>}
                {additionalImages > 0 && (
                    <span className="home-featured-service-photo-count">
                        <ImageIcon size={13} aria-hidden="true" />+{additionalImages} {additionalImages === 1 ? "foto" : "fotos"}
                    </span>
                )}
            </div>

            <div className="home-featured-service-content">
                <div className="home-featured-service-title-row">
                    <div className="home-featured-service-title-copy">
                        <span className="home-featured-service-category">{service.category}</span>
                        <h3>{service.title}</h3>
                    </div>
                    <span className="home-featured-service-icon" aria-hidden="true">
                        <CategoryIcon category={service.category} />
                    </span>
                </div>

                {service.description && <p className="home-featured-service-description">{service.description}</p>}

                <div className="home-featured-service-footer">
                    <div className="home-featured-service-meta">
                        <div className="home-featured-service-meta-item">
                            <span>Atendimento</span>
                            <strong>
                                <MapPin size={14} aria-hidden="true" />
                                {location}
                            </strong>
                        </div>
                        <div className="home-featured-service-meta-item">
                            <span>Profissional</span>
                            <strong>
                                
                                {service.professionalId && !service.isDemo ? (
                                    <AppLink to={`/profissionais/${encodeURIComponent(service.professionalId)}`} className="professional-profile-inline-link">
                                        <ProfessionalAvatar photo={service.professionalPhoto} />
                                        <span>{professionalName}</span>
                                    </AppLink>
                                ) : (
                                    professionalName
                                )}
                            </strong>
                        </div>
                    </div>
                    {priceLabel && <p className="home-featured-service-price">{priceLabel}</p>}

                    <InteractiveFillLink to={serviceHref} className="home-featured-service-action pt-8">
                        {service.isDemo ? "Ver catálogo" : "Ver detalhes"}
                        <ArrowUpRight size={16} aria-hidden="true" />
                    </InteractiveFillLink>
                </div>
            </div>
        </article>
    );
}
