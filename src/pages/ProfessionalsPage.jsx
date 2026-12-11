import { useMemo } from "react";
import { ArrowLeft, Users } from "lucide-react";
import SiteHeader from "@/components/home/site-header";
import SiteFooter from "@/components/public/site-footer";
import AppLink from "@/components/public/app-link";
import ProfessionalDirectoryCard from "@/components/public/professional-directory-card";
import { CatalogInlineState, CatalogState } from "@/components/public/catalog-state";
import { FAQSection } from "@/components/home/home-sections";
import usePublicCatalog from "@/hooks/use-public-catalog";
import { selectPublicProfessionals } from "@/lib/public-professionals";

function formatCount(value) {
    return new Intl.NumberFormat("pt-BR").format(value);
}

export default function ProfessionalsPage() {
    const catalog = usePublicCatalog();
    const professionals = useMemo(
        () => selectPublicProfessionals(catalog.realServices),
        [catalog.realServices],
    );

    return (
        <>
            <SiteHeader active="profissionais" />
            <main className="public-page professional-directory-page" id="conteudo" tabIndex="-1">
                <section className="professional-directory-hero" aria-labelledby="professional-directory-title">
                    <div className="w-full px-4 sm:px-6 lg:px-29">
                        <AppLink to="/servicos" className="catalog-back-link">
                            <ArrowLeft size={16} aria-hidden="true" /> Voltar para serviços
                        </AppLink>
                        <div className="professional-directory-heading">
                            <div>
                                <span className="professional-recommendations-eyebrow">Encontre quem pode ajudar</span>
                                <h1 id="professional-directory-title">Profissionais disponíveis no AgiPerto.</h1>
                            </div>
                            <p>Conheça os perfis que possuem serviços publicados no catálogo e acesse as informações de cada profissional.</p>
                        </div>
                    </div>
                </section>

                <section className="professional-directory-content" aria-label="Profissionais com serviços publicados">
                    <div className="w-full px-4 sm:px-6 lg:px-29">
                        {catalog.loading ? (
                            <div className="professional-directory-loading" role="status" aria-live="polite">
                                <span className="professional-directory-loading-icon"><Users size={18} aria-hidden="true" /></span>
                                Carregando profissionais...
                            </div>
                        ) : professionals.length ? (
                            <>
                                {catalog.error && (
                                    <CatalogInlineState className="catalog-inline-state--error">
                                        Não foi possível atualizar o catálogo. Os últimos dados disponíveis continuam sendo exibidos.
                                    </CatalogInlineState>
                                )}
                                <div className="professional-directory-results-heading">
                                    <h2>{formatCount(professionals.length)} profissional{professionals.length === 1 ? "" : "is"}</h2>
                                    <span>Com serviços publicados</span>
                                </div>
                                <div className="professional-directory-grid">
                                    {professionals.map((professional) => (
                                        <ProfessionalDirectoryCard professional={professional} key={professional.id} />
                                    ))}
                                </div>
                                <p className="professional-directory-note">
                                    A lista reúne perfis públicos identificados nos serviços publicados. Perfis sem serviços publicados não aparecem neste catálogo.
                                </p>
                            </>
                        ) : (
                            <CatalogState className={catalog.error ? "catalog-state--error" : ""} role={catalog.error ? "alert" : undefined}>
                                <h2>{catalog.error ? "Não foi possível carregar os profissionais." : "Ainda não há profissionais disponíveis."}</h2>
                                <p>
                                    {catalog.error
                                        ? "Verifique sua conexão e atualize a página para tentar novamente."
                                        : "Quando houver profissionais com serviços publicados, os perfis aparecerão nesta página."}
                                </p>
                            </CatalogState>
                        )}
                    </div>
                </section>

                <FAQSection />
            </main>
            <SiteFooter />
        </>
    );
}

