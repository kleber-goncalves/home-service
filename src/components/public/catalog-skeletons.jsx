import Skeleton from "@/components/ui/skeleton";

function LoadingRegion({
    children,
    className = "",
    label = "Carregando conteúdo...",
}) {
    return (
        <div className={className} role="status" aria-live="polite" aria-busy="true">
            <span className="sr-only">{label}</span>
            {children}
        </div>
    );
}

export function ServiceCardSkeleton() {
    return (
        <article className="home-featured-service-card catalog-service-skeleton" aria-hidden="true">
            <div className="home-featured-service-media">
                <Skeleton className="catalog-skeleton-media" />
            </div>

            <div className="home-featured-service-content">
                <div className="home-featured-service-title-row">
                    <div className="home-featured-service-title-copy">
                        <Skeleton className="catalog-skeleton-category" />
                        <Skeleton className="catalog-skeleton-title" />
                    </div>
                    <Skeleton className="catalog-skeleton-icon" />
                </div>

                <div className="catalog-skeleton-description">
                    <Skeleton className="catalog-skeleton-description-line" />
                    <Skeleton className="catalog-skeleton-description-line catalog-skeleton-description-line--short" />
                </div>

                <div className="home-featured-service-footer">
                    <div className="home-featured-service-meta">
                        <div className="home-featured-service-meta-item">
                            <Skeleton className="catalog-skeleton-meta-label" />
                            <Skeleton className="catalog-skeleton-meta-value" />
                        </div>
                        <div className="home-featured-service-meta-item">
                            <Skeleton className="catalog-skeleton-meta-label" />
                            <Skeleton className="catalog-skeleton-meta-value catalog-skeleton-meta-value--short" />
                        </div>
                    </div>
                    <Skeleton className="catalog-skeleton-action" />
                </div>
            </div>
        </article>
    );
}

export function ServiceCardGridSkeleton({ count = 6, className = "home-featured-service-grid" }) {
    return (
        <LoadingRegion className={className} label="Carregando serviços...">
            {Array.from({ length: count }, (_, index) => (
                <ServiceCardSkeleton key={index} />
            ))}
        </LoadingRegion>
    );
}

export function CategoryCardGridSkeleton({ count = 9 }) {
    return (
        <LoadingRegion className="categories-page-grid" label="Carregando categorias...">
            {Array.from({ length: count }, (_, index) => (
                <article className="categories-page-card catalog-category-skeleton" aria-hidden="true" key={index}>
                    <div className="categories-page-card-top">
                        <Skeleton className="catalog-skeleton-category-icon" />
                    </div>
                    <div className="categories-page-card-copy">
                        <Skeleton className="catalog-skeleton-category-title" />
                        <Skeleton className="catalog-skeleton-category-copy" />
                        <Skeleton className="catalog-skeleton-category-copy catalog-skeleton-category-copy--short" />
                    </div>
                    <Skeleton className="catalog-skeleton-category-link" />
                </article>
            ))}
        </LoadingRegion>
    );
}

export function CategoryFeaturedSkeleton() {
    return (
        <LoadingRegion className="category-featured-loading" label="Carregando categorias e serviços...">
            <div className="category-featured-tabs category-featured-tabs--skeleton" aria-hidden="true">
                <Skeleton className="catalog-skeleton-tab catalog-skeleton-tab--wide" />
                <Skeleton className="catalog-skeleton-tab" />
                <Skeleton className="catalog-skeleton-tab catalog-skeleton-tab--short" />
                <Skeleton className="catalog-skeleton-tab" />
            </div>

            <div className="category-featured-grid" aria-hidden="true">
                <aside className="category-featured-card category-featured-facts">
                    <Skeleton className="catalog-skeleton-featured-heading" />
                    <div className="catalog-skeleton-tags">
                        <Skeleton className="catalog-skeleton-tag" />
                        <Skeleton className="catalog-skeleton-tag catalog-skeleton-tag--wide" />
                        <Skeleton className="catalog-skeleton-tag" />
                        <Skeleton className="catalog-skeleton-tag catalog-skeleton-tag--short" />
                    </div>
                </aside>

                <figure className="category-featured-card category-featured-media">
                    <Skeleton className="catalog-skeleton-featured-image" />
                </figure>

                <aside className="category-featured-card category-featured-summary">
                    <Skeleton className="catalog-skeleton-summary-title" />
                    <Skeleton className="catalog-skeleton-summary-copy" />
                    <Skeleton className="catalog-skeleton-summary-copy" />
                    <Skeleton className="catalog-skeleton-summary-copy catalog-skeleton-summary-copy--short" />
                    <div className="catalog-skeleton-summary-divider" />
                    <Skeleton className="catalog-skeleton-summary-meta" />
                    <Skeleton className="catalog-skeleton-summary-meta catalog-skeleton-summary-meta--short" />
                    <Skeleton className="catalog-skeleton-summary-action" />
                </aside>
            </div>
        </LoadingRegion>
    );
}

export function ServiceDetailSkeleton() {
    return (
        <LoadingRegion className="service-detail-layout service-detail-skeleton" label="Carregando detalhes do serviço...">
            <section className="service-detail-gallery" aria-hidden="true">
                <div className="service-detail-main-image">
                    <Skeleton className="service-detail-skeleton-main-image" />
                </div>
                <div className="service-gallery-thumbnails">
                    {Array.from({ length: 4 }, (_, index) => (
                        <Skeleton className="service-detail-skeleton-thumbnail" key={index} />
                    ))}
                </div>
            </section>

            <section className="service-detail-copy" aria-hidden="true">
                <Skeleton className="service-detail-skeleton-category" />
                <Skeleton className="service-detail-skeleton-title" />
                <Skeleton className="service-detail-skeleton-description" />
                <Skeleton className="service-detail-skeleton-description" />
                <Skeleton className="service-detail-skeleton-description service-detail-skeleton-description--short" />
                <div className="service-detail-meta service-detail-skeleton-meta">
                    <div>
                        <Skeleton className="service-detail-skeleton-meta-icon" />
                        <span>
                            <Skeleton className="service-detail-skeleton-meta-label" />
                            <Skeleton className="service-detail-skeleton-meta-value" />
                        </span>
                    </div>
                    <div>
                        <Skeleton className="service-detail-skeleton-meta-icon" />
                        <span>
                            <Skeleton className="service-detail-skeleton-meta-label" />
                            <Skeleton className="service-detail-skeleton-meta-value service-detail-skeleton-meta-value--short" />
                        </span>
                    </div>
                </div>
                <Skeleton className="service-detail-skeleton-contact" />
                <Skeleton className="service-detail-skeleton-note" />
            </section>
        </LoadingRegion>
    );
}


export function PublicProfessionalSkeleton() {
    return (
        <LoadingRegion className="professional-public-skeleton" label="Carregando perfil profissional...">
            <div className="professional-public-profile-card" aria-hidden="true">
                <Skeleton className="professional-public-skeleton-photo" />
                <div className="professional-public-skeleton-copy">
                    <Skeleton className="catalog-skeleton-category" />
                    <Skeleton className="professional-public-skeleton-title" />
                    <Skeleton className="professional-public-skeleton-line" />
                    <Skeleton className="professional-public-skeleton-line professional-public-skeleton-line--short" />
                    <Skeleton className="professional-public-skeleton-button" />
                </div>
            </div>
            <div className="home-featured-service-grid" aria-hidden="true">
                <ServiceCardSkeleton />
                <ServiceCardSkeleton />
                <ServiceCardSkeleton />
            </div>
        </LoadingRegion>
    );
}
