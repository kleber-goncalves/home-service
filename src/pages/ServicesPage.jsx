import { useEffect, useMemo, useState } from "react";
import { Filter, Search, X } from "lucide-react";
import SiteHeader from "@/components/home/site-header";
import SiteFooter from "@/components/public/site-footer";
import HomeFeaturedServiceCard from "@/components/home/featured-service-card";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import usePublicCatalog from "@/hooks/use-public-catalog";
import { filterPublicServices } from "@/lib/public-catalog";
import { FAQSection } from "@/components/home/home-sections";
import ScrollReveal from "@/components/ui/scroll-reveal";
import { CatalogState, CatalogInlineState } from "@/components/public/catalog-state";
import { ServiceCardGridSkeleton } from "@/components/public/catalog-skeletons";
import CityPicker from "@/components/public/city-picker";

function readInitialFilters() {
    const params = new URLSearchParams(window.location.search);
    return {
        query: params.get("q") || "",
        categoryId: params.get("categoria") || "",
        city: params.get("cidade") || "",
    };
}

function formatCount(value) {
    return new Intl.NumberFormat("pt-BR").format(value);
}

function buildServicesHref({ query = "", categoryId = "", city = "" }) {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (categoryId) params.set("categoria", categoryId);
    if (city.trim()) params.set("cidade", city.trim());
    const search = params.toString();
    return search ? `/servicos?${search}` : "/servicos";
}

export default function ServicesPage() {
    const catalog = usePublicCatalog();
    const [filters, setFilters] = useState(readInitialFilters);
    const [cityPickerResetKey, setCityPickerResetKey] = useState(0);
    const filteredServices = useMemo(
        () => filterPublicServices(catalog.services, filters),
        [catalog.services, filters],
    );

    useEffect(() => {
        window.history.replaceState({}, "", buildServicesHref(filters));
    }, [filters]);

    function updateFilter(name, value) {
        setFilters((current) => ({ ...current, [name]: value }));
        if (name === "query") {
            window.dispatchEvent(new CustomEvent("conecta-local:search-query-change", {
                detail: { query: value },
            }));
        }
    }

    function clearFilters() {
        setFilters({ query: "", categoryId: "", city: "" });
        window.dispatchEvent(new CustomEvent("conecta-local:search-query-change", {
            detail: { query: "" },
        }));
        setCityPickerResetKey((current) => current + 1);
    }

    const hasFilters = Boolean(filters.query.trim() || filters.categoryId || filters.city.trim());
    const demoHref = buildServicesHref(filters);

    return (
        <>
            <SiteHeader active="servicos" />
            <main className="public-page services-page" id="conteudo" tabIndex="-1">
                <section className="services-page-hero" aria-labelledby="services-page-title">
                    <div className="w-full px-4 sm:px-6 lg:px-29">
                        <div className="services-page-heading">
                            <ScrollReveal as="div" className="services-page-heading-copy">

                                <h1 id="services-page-title">
                                    Encontre o serviço certo para cada necessidade.
                                </h1>
                            </ScrollReveal>

                            <ScrollReveal as="div" className="services-page-heading-aside" delay={0.06}>
                                <p>
                                    Explore serviços publicados e exemplos ilustrativos. Pesquise por
                                    necessidade, escolha uma categoria ou encontre opções em sua região.
                                </p>
                               
                            </ScrollReveal>
                        </div>
                    </div>
                </section>

                <section className="services-page-content" aria-label="Pesquisar e explorar serviços">
                    <div className=" w-full px-4 sm:px-6 lg:px-29">
                        <ScrollReveal as="form"
                            className="services-page-filter-panel"
                            role="search"
                            onSubmit={(event) => event.preventDefault()}
                        >
                            <div className="services-page-filter-heading">
                                <div>
                                   
                                    <h2>Refine sua busca</h2>
                                    <p>Combine os filtros para chegar mais rápido ao serviço que procura.</p>
                                </div>
                                <Button
                                    type="button"
                                    variant="primary"
                                    onClick={clearFilters}
                                    disabled={!hasFilters}
                                    className="services-page-clear-button"
                                >
                                    <X size={15} aria-hidden="true" />
                                    Limpar filtros
                                </Button>
                            </div>

                            <div className="services-page-filter-grid">
                                <label className="services-page-filter-field services-page-filter-field--search">
                                    <span>O que você procura?</span>
                                    <span className="services-page-filter-input-wrap">
                                        <Search size={18} aria-hidden="true" />
                                        <input
                                            type="search"
                                            value={filters.query}
                                            onChange={(event) => updateFilter("query", event.target.value)}
                                            placeholder="Ex.: instalação elétrica, limpeza..."
                                        />
                                    </span>
                                </label>

                                <label className="services-page-filter-field">
                                    <span>Categoria</span>
                                    <Select value={filters.categoryId} onValueChange={(value) => updateFilter("categoryId", value)}>
                                        <SelectTrigger id="services-category"><SelectValue placeholder="Todas as categorias" /></SelectTrigger>
                                        <SelectContent>{catalog.categories.map((category) => <SelectItem value={category.id} key={category.id}>{category.name}</SelectItem>)}</SelectContent>
                                    </Select>
                                </label>

                                <div className="services-page-filter-field">
                                    <span>Cidade ou região</span>
                                    <CityPicker
                                        key={cityPickerResetKey}
                                        initialQuery={filters.city}
                                        onQueryChange={(value) => updateFilter("city", value)}
                                        placeholder="Pesquise por município ou UF"
                                        ariaLabel="Filtrar serviços por cidade"
                                    />
                                </div>
                            </div>
                        </ScrollReveal>

                        <ScrollReveal as="div" className="services-page-results-heading" delay={0.04}>
                            <div className="services-page-results-copy">
                              
                                <h2>
                                    {catalog.loading
                                        ? "Carregando serviços..."
                                        : `${formatCount(filteredServices.length)} serviço${filteredServices.length === 1 ? "" : "s"} encontrado${filteredServices.length === 1 ? "" : "s"}`}
                                </h2>
                               
                            </div>
                            <span className="services-page-results-note">
                                <Filter size={15} aria-hidden="true" />
                                Resultados atualizados automaticamente
                            </span>
                        </ScrollReveal>

                        {catalog.loading ? (
                            <ServiceCardGridSkeleton count={6} />
                        ) : filteredServices.length ? (
                            <>
                                {catalog.error && (
                                    <CatalogInlineState className="catalog-inline-state--error services-page-inline-error">
                                        Não foi possível atualizar os serviços cadastrados. Os exemplos fictícios locais continuam disponíveis.
                                    </CatalogInlineState>
                                )}
                                <div className="home-featured-service-grid">
                                    {filteredServices.map((service) => (
                                        <HomeFeaturedServiceCard
                                            service={service}
                                            demoHref={demoHref}
                                            key={service.id}
                                        />
                                    ))}
                                </div>
                            </>
                        ) : (
                            <CatalogState className="services-page-state">
                                <h3>Nenhum serviço corresponde aos filtros.</h3>
                                <p>
                                    Experimente outra palavra, remova a localidade ou limpe os filtros.
                                    Os exemplos fictícios não são associados a cidades reais.
                                </p>
                                {hasFilters && (
                                    <Button
                                        variant="primary"
                                        onClick={clearFilters}
                                        className="services-page-empty-action"
                                    >
                                        Limpar filtros
                                    </Button>
                                )}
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
