import Skeleton from "@/components/ui/skeleton";

const KPI_ITEMS = [0, 1, 2, 3];
const CHART_ITEMS = [0, 1, 2, 3];

function LoadingNavItem({ active = false }) {
    return (
        <div className={"professional-dashboard-nav-item" + (active ? " is-active" : "")} aria-hidden="true">
            <Skeleton style={{ width: 18, height: 18, borderRadius: 5 }} />
            <Skeleton style={{ width: active ? 112 : 94, height: 10 }} />
        </div>
    );
}

function LoadingChart({ index }) {
    return (
        <div className={"ui-card pro-dashboard-chart-card professional-dashboard-loading-chart professional-dashboard-loading-chart--" + index} aria-hidden="true">
            <div className="professional-dashboard-loading-chart-heading">
                <Skeleton style={{ width: 94, height: 8 }} />
                <Skeleton style={{ width: 172, maxWidth: "90%", height: 16 }} />
                <Skeleton style={{ width: 218, maxWidth: "100%", height: 8 }} />
            </div>
            {index === 0 || index === 3 ? (
                <div className="professional-dashboard-loading-donut">
                    <Skeleton style={{ width: 138, height: 138, borderRadius: "50%" }} />
                </div>
            ) : (
                <div className="professional-dashboard-loading-bars">
                    {[0, 1, 2, 3].map((item) => (
                        <div key={item}>
                            <Skeleton style={{ width: item === 1 ? "38%" : "54%", height: 8 }} />
                            <Skeleton style={{ width: [ "92%", "70%", "84%", "57%" ][item], height: 11 }} />
                        </div>
                    ))}
                </div>
            )}
            {index === 0 || index === 3 ? (
                <div className="professional-dashboard-loading-chart-footer">
                    <Skeleton style={{ width: 110, height: 8 }} />
                    <Skeleton style={{ width: 34, height: 15 }} />
                </div>
            ) : null}
        </div>
    );
}

export default function ProfessionalDashboardSkeleton() {
    return (
        <main className="professional-dashboard professional-dashboard-loading" role="status" aria-live="polite" aria-busy="true">
            <span className="sr-only">Carregando sua área profissional...</span>

            <aside className="professional-dashboard-sidebar" aria-hidden="true">
                <div className="professional-dashboard-brand">
                    <span className="professional-dashboard-brand-mark">
                        <Skeleton style={{ width: 19, height: 19, borderRadius: 5 }} />
                    </span>
                    <Skeleton style={{ width: 112, height: 14 }} />
                </div>

                <div className="professional-dashboard-nav-heading">
                    <Skeleton style={{ width: 105, height: 8 }} />
                </div>
                <nav className="professional-dashboard-nav">
                    <LoadingNavItem active />
                    <LoadingNavItem />
                    <LoadingNavItem />
                    <LoadingNavItem />
                </nav>

                <div className="professional-dashboard-sidebar-spacer" />
                <div className="professional-dashboard-user">
                    <Skeleton style={{ width: 38, height: 38, borderRadius: 12, flex: "0 0 auto" }} />
                    <div className="professional-dashboard-user-copy">
                        <Skeleton style={{ width: 102, height: 10 }} />
                        <Skeleton style={{ width: 130, height: 8 }} />
                    </div>
                </div>
                <div className="professional-dashboard-loading-logout">
                    <Skeleton style={{ width: 16, height: 16, borderRadius: 4 }} />
                    <Skeleton style={{ width: 82, height: 9 }} />
                </div>
            </aside>

            <div className="professional-dashboard-main">
                <div className="professional-dashboard-content">
                    <header className="professional-dashboard-page-heading" aria-hidden="true">
                        <div className="professional-dashboard-loading-heading-copy">
                            <Skeleton style={{ width: 126, height: 9 }} />
                            <Skeleton style={{ width: 228, maxWidth: "80vw", height: 31, marginTop: 11 }} />
                            <Skeleton style={{ width: 318, maxWidth: "85vw", height: 9, marginTop: 12 }} />
                        </div>
                        <div className="professional-dashboard-loading-heading-actions">
                            <Skeleton style={{ width: 118, height: 39, borderRadius: 9 }} />
                            <Skeleton style={{ width: 126, height: 39, borderRadius: 9 }} />
                        </div>
                    </header>

                    <section className="professional-dashboard-overview" aria-hidden="true">
                        <div className="professional-dashboard-kpis">
                            {KPI_ITEMS.map((item) => (
                                <article className="professional-dashboard-kpi" key={item}>
                                    <div className="professional-dashboard-kpi-header">
                                        <Skeleton style={{ width: "66%", height: 12 }} />
                                    </div>
                                    <div className="professional-dashboard-kpi-conteudo professional-dashboard-loading-kpi-content">
                                        <Skeleton style={{ width: 74, height: 43 }} />
                                        <Skeleton style={{ width: "88%", height: 9 }} />
                                    </div>
                                </article>
                            ))}
                        </div>

                        <div className="professional-dashboard-analytics-grid">
                            {CHART_ITEMS.map((item) => <LoadingChart index={item} key={item} />)}
                            <div className="pro-dashboard-analytics-note professional-dashboard-loading-note">
                                <Skeleton style={{ width: 36, height: 36, borderRadius: 10 }} />
                                <div>
                                    <Skeleton style={{ width: 190, maxWidth: "100%", height: 12 }} />
                                    <Skeleton style={{ width: 280, maxWidth: "100%", height: 8 }} />
                                    <Skeleton style={{ width: 236, maxWidth: "85%", height: 8 }} />
                                </div>
                            </div>
                        </div>

                        <section className="professional-dashboard-card professional-dashboard-services-summary professional-dashboard-loading-summary">
                            <div className="professional-dashboard-card-heading">
                                <div>
                                    <Skeleton style={{ width: 103, height: 8 }} />
                                    <Skeleton style={{ width: 142, height: 17, marginTop: 9 }} />
                                    <Skeleton style={{ width: 224, maxWidth: "100%", height: 8, marginTop: 9 }} />
                                </div>
                                <Skeleton style={{ width: 64, height: 10 }} />
                            </div>
                            <div className="professional-dashboard-service-preview">
                                {[0, 1, 2].map((item) => (
                                    <div className="professional-dashboard-service-preview-item professional-dashboard-loading-preview-item" key={item}>
                                        <Skeleton style={{ width: 36, height: 36, borderRadius: 10, flex: "0 0 auto" }} />
                                        <div>
                                            <Skeleton style={{ width: 136, height: 10 }} />
                                            <Skeleton style={{ width: 88, height: 8, marginTop: 7 }} />
                                        </div>
                                        <Skeleton style={{ width: 75, height: 21, borderRadius: 999 }} />
                                    </div>
                                ))}
                            </div>
                        </section>
                    </section>
                </div>
            </div>
        </main>
    );
}
