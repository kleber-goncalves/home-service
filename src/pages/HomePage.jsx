import { ArrowRight } from "lucide-react";
import { useState } from "react";
import SiteHeader from "@/components/home/site-header";
import HeroSearch from "@/components/home/hero-search";
import CategoryFeaturedServices from "@/components/home/category-featured-services";
import LocalServiceOverview from "@/components/home/local-service-overview";
import { FAQSection } from "@/components/home/home-sections";
import AppLink from "@/components/public/app-link";
import HomeFeaturedServiceCard from "@/components/home/featured-service-card";
import SiteFooter from "@/components/public/site-footer";
import usePublicCatalog from "@/hooks/use-public-catalog";
import { navigateTo } from "@/lib/navigation";
import ScrollReveal from "@/components/ui/scroll-reveal";
import { CatalogInlineState } from "@/components/public/catalog-state";
import { ServiceCardGridSkeleton } from "@/components/public/catalog-skeletons";
import { selectHomeFeaturedServices } from "@/lib/home-featured-services";

export default function HomePage() {
    const catalog = usePublicCatalog();
    const [query, setQuery] = useState("");
    const [city, setCity] = useState("");
    const featuredServices = selectHomeFeaturedServices({
        hasSpreadsheetAccess: catalog.spreadsheetAvailable,
        realServices: catalog.realServices,
        demoServices: catalog.demoServices,
    });

    function submitSearch(event, queryOverride = query) {
        event?.preventDefault();
        const params = new URLSearchParams();
        const searchQuery = String(queryOverride || "").trim();
        if (searchQuery) params.set("q", searchQuery);
        if (city.trim()) params.set("cidade", city.trim());
        navigateTo(params.toString() ? `/servicos?${params.toString()}` : "/servicos");
    }

    function selectHeroSuggestion(service) {
        if (service.isDemo) {
            submitSearch(undefined, service.title);
            return;
        }
        navigateTo(`/servicos/${encodeURIComponent(service.id)}`);
    }

    return (
        <>
            <SiteHeader active="inicio" />
            <main id="conteudo" tabIndex="-1">
                <section className="hero-section" id="inicio" aria-labelledby="hero-title">
                    <HeroSearch
                        query={query}
                        city={city}
                        services={catalog.services}
                        loading={catalog.loading}
                        onQueryChange={setQuery}
                        onCityChange={setCity}
                        onSubmit={submitSearch}
                        onSelectService={selectHeroSuggestion}
                        onViewAll={() => submitSearch()}
                    />
                </section>

                <CategoryFeaturedServices categories={catalog.categories} services={catalog.services} loading={catalog.loading} error={catalog.error} />

                <LocalServiceOverview realServices={catalog.realServices} demoServices={catalog.demoServices} categories={catalog.categories} loading={catalog.loading} error={catalog.error} />

                <section className="public-home-section public-home-services" id="servicos" aria-labelledby="home-services-title">
                    <div className=" w-full px-4 sm:px-6 lg:px-29">
                        <ScrollReveal y="24" start="top 92%" duration="0.92" as="div" className="home-featured-services-heading">
                            <h2 id="home-services-title">Serviços para conhecer</h2>
                            <p>Explore serviços publicados e exemplos ilustrativos do AgiPerto.</p>
                        </ScrollReveal>

                        {!catalog.loading && catalog.error && <CatalogInlineState className="catalog-inline-state--error">Não foi possível atualizar os cadastros reais agora; os exemplos fictícios continuam disponíveis.</CatalogInlineState>}

                        {catalog.loading ? (
                            <ServiceCardGridSkeleton count={3} />
                        ) : featuredServices.length ? (
                            <div className="home-featured-service-grid">
                                {featuredServices.map((service) => (
                                    <HomeFeaturedServiceCard service={service} key={service.id} />
                                ))}
                            </div>
                        ) : (
                            <div className="catalog-state">
                                <h3>Não há serviços disponíveis para exibir.</h3>
                                <p>{catalog.error ? "Não foi possível carregar os cadastros e os exemplos locais estão indisponíveis." : "Os serviços e exemplos aparecerão aqui quando estiverem disponíveis."}</p>
                            </div>
                        )}

                        <div className="home-featured-services-all">
                            <AppLink to="/servicos" className="category-featured-contact">
                                <p>Ver todos os serviços</p> <ArrowRight size={16} aria-hidden="true" />
                            </AppLink>
                        </div>
                    </div>
                </section>

                <FAQSection />
            </main>
            <SiteFooter />
        </>
    );
}
