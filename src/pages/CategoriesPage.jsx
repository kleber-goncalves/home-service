import SiteHeader from "@/components/home/site-header";
import SiteFooter from "@/components/public/site-footer";
import CategoryCard from "@/components/categories/category-card";
import ScrollReveal from "@/components/ui/scroll-reveal";
import { CatalogState } from "@/components/public/catalog-state";
import usePublicCatalog from "@/hooks/use-public-catalog";
import { FAQSection } from "@/components/home/home-sections";

export default function CategoriesPage() {
    const catalog = usePublicCatalog();

    return (
        <>
            <SiteHeader active="categorias" />
            <main className="public-page categories-page" id="conteudo" tabIndex="-1">
                <section className="categories-page-hero" aria-labelledby="categories-page-title">
                    <div className="w-full px-4 sm:px-6 lg:px-29">
                        <div className="categories-page-heading">
                            <ScrollReveal as="div" className="categories-page-heading-copy">
                                <h1 id="categories-page-title">
                                    Encontre o serviço certo para o que você precisa.
                                </h1>
                            </ScrollReveal>
                            <ScrollReveal as="div" className="categories-page-heading-aside" delay={0.06}>
                                <p>
                                    Escolha uma categoria e descubra serviços publicados e exemplos
                                    ilustrativos reunidos no Conecta Local.
                                </p>
                            </ScrollReveal>
                        </div>
                    </div>
                </section>

                <section className="categories-page-content" aria-label="Categorias disponíveis">
                    <div className="w-full px-4 sm:px-6 lg:px-29">
                        {catalog.loading ? (
                            <CatalogState className="categories-page-state" role="status">
                                Carregando categorias e exemplos...
                            </CatalogState>
                        ) : catalog.error && catalog.categories.length === 0 ? (
                            <CatalogState className="catalog-state--error categories-page-state" role="alert">
                                <h3>Não foi possível carregar as categorias.</h3>
                                <p>Atualize a página para tentar novamente.</p>
                            </CatalogState>
                        ) : catalog.categories.length ? (
                            <div className="categories-page-grid">
                                {catalog.categories.map((category) => (
                                    <CategoryCard category={category} key={category.id} />
                                ))}
                            </div>
                        ) : (
                            <CatalogState className="categories-page-state">
                                <h3>Nenhuma categoria ativa encontrada.</h3>
                                <p>As categorias disponíveis aparecerão aqui quando estiverem disponíveis.</p>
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
