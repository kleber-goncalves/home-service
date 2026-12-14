import { lazy, Suspense, useEffect, useState } from "react";
import { getCurrentRoute } from "@/lib/navigation";
import { applyPageMetadata, resolvePageMetadata } from "@/lib/page-metadata";

const AuthDemoPage = lazy(() => import("@/pages/AuthDemoPage"));
const CategoriesPage = lazy(() => import("@/pages/CategoriesPage"));
const HomePage = lazy(() => import("@/pages/HomePage"));
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage"));
const Poc01Page = lazy(() => import("@/pages/Poc01Page"));
const PublicProfessionalPage = lazy(() => import("@/pages/PublicProfessionalPage"));
const ProfessionalsPage = lazy(() => import("@/pages/ProfessionalsPage"));
const ServiceDetailPage = lazy(() => import("@/pages/ServiceDetailPage"));
const ServicesPage = lazy(() => import("@/pages/ServicesPage"));

function decodeRouteSegment(segment) {
    try {
        return decodeURIComponent(segment);
    } catch {
        return null;
    }
}

function RouteLoadingFallback() {
    return (
        <main className="route-loading" role="status" aria-live="polite">
            <span>Carregando página...</span>
        </main>
    );
}

export default function App() {
    const [route, setRoute] = useState(getCurrentRoute);

    useEffect(() => {
        function handlePopState() {
            setRoute(getCurrentRoute());
        }
        window.addEventListener("popstate", handlePopState);
        return () => window.removeEventListener("popstate", handlePopState);
    }, []);

    useEffect(() => {
        applyPageMetadata(resolvePageMetadata(route));
    }, [route]);

    const currentUrl = new URL(route, window.location.origin);
    const params = currentUrl.searchParams;
    const pathname = currentUrl.pathname.replace(/\/+$/, "") || "/";
    let page;

    if (params.get("poc") === "01") {
        page = <Poc01Page />;
    } else if (params.get("auth") === "demo") {
        page = <AuthDemoPage initialMode={params.get("mode")} />;
    } else if (pathname === "/") {
        page = <HomePage />;
    } else if (pathname === "/servicos") {
        page = <ServicesPage key={route} />;
    } else if (pathname === "/categorias") {
        page = <CategoriesPage />;
    } else if (pathname === "/profissionais") {
        page = <ProfessionalsPage />;
    } else {
        const professionalMatch = pathname.match(/^\/profissionais\/([^/]+)$/);
        const serviceMatch = pathname.match(/^\/servicos\/([^/]+)$/);
        if (professionalMatch) {
            const professionalId = decodeRouteSegment(professionalMatch[1]);
            page = professionalId
                ? <PublicProfessionalPage key={professionalId} professionalId={professionalId} />
                : <NotFoundPage />;
        } else if (serviceMatch) {
            const serviceId = decodeRouteSegment(serviceMatch[1]);
            page = serviceId
                ? <ServiceDetailPage key={serviceId} serviceId={serviceId} />
                : <NotFoundPage />;
        } else {
            page = <NotFoundPage />;
        }
    }

    return (
        <Suspense fallback={<RouteLoadingFallback />}>{page}</Suspense>
    );
}
