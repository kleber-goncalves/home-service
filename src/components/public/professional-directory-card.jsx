import { useState } from "react";
import { ArrowUpRight, BriefcaseBusiness, MapPin, UserRound } from "lucide-react";
import AppLink from "@/components/public/app-link";

function getCategoryLabel(categories = []) {
    if (!categories.length) return "Não informada";
    const visible = categories.slice(0, 2).join(" · ");
    return categories.length > 2 ? visible + " +" + (categories.length - 2) : visible;
}

export default function ProfessionalDirectoryCard({ professional }) {
    const [failedPhotoUrl, setFailedPhotoUrl] = useState("");
    const photoUrl = professional.photo?.url || "";
    const serviceCount = new Intl.NumberFormat("pt-BR").format(professional.serviceCount);
    const categoryLabel = getCategoryLabel(professional.categories);

    return (
        <article className="professional-directory-card">
            <div className="professional-directory-card-top">
                <div className="professional-directory-identity">
                    <span className="professional-directory-avatar" aria-hidden="true">
                        {photoUrl && failedPhotoUrl !== photoUrl ? (
                            <img
                                src={photoUrl}
                                alt=""
                                loading="lazy"
                                decoding="async"
                                onError={() => setFailedPhotoUrl(photoUrl)}
                            />
                        ) : (
                            <UserRound size={27} strokeWidth={1.7} />
                        )}
                    </span>
                    <div className="professional-directory-person">
                        <h3>{professional.name}</h3>
                        <p><MapPin size={14} aria-hidden="true" />{professional.cityLabel}</p>
                    </div>
                </div>

                <AppLink
                    to={"/profissionais/" + encodeURIComponent(professional.id)}
                    className="professional-directory-card-action"
                    aria-label={"Ver perfil de " + professional.name}
                >
                    Ver perfil <ArrowUpRight size={15} aria-hidden="true" />
                </AppLink>
            </div>

            <div className="professional-directory-card-meta">
                <div>
                    <span>Categoria</span>
                    <strong><BriefcaseBusiness size={14} aria-hidden="true" />{categoryLabel}</strong>
                </div>
                <div>
                    <span>Serviços publicados</span>
                    <strong>{serviceCount}</strong>
                </div>
            </div>
        </article>
    );
}
