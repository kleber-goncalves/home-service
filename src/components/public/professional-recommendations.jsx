import { ArrowRight } from "lucide-react";
import AppLink from "@/components/public/app-link";
import ProfessionalDirectoryCard from "@/components/public/professional-directory-card";

export default function ProfessionalRecommendations({ professionals }) {
    if (!Array.isArray(professionals) || professionals.length === 0) return null;

    return (
        <section className="professional-recommendations-section" aria-labelledby="professional-recommendations-title">
            <div className="w-full px-4 sm:px-6 lg:px-29">
                <div className="professional-recommendations-heading">
                    <div>
                        <span className="professional-recommendations-eyebrow">Conheça outros perfis</span>
                        <h2 id="professional-recommendations-title">Outros profissionais</h2>
                        <p>Veja outros profissionais que possuem serviços publicados no AgiPerto.</p>
                    </div>
                </div>

                <div className="professional-directory-grid professional-directory-grid--preview">
                    {professionals.map((professional) => (
                        <ProfessionalDirectoryCard professional={professional} key={professional.id} />
                    ))}
                </div>

                <div className="professional-recommendations-action">
                    <AppLink to="/profissionais" className="professional-directory-all-link">
                        Ver todos os profissionais <ArrowRight size={16} aria-hidden="true" />
                    </AppLink>
                </div>
            </div>
        </section>
    );
}
