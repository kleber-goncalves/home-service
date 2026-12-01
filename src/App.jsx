import { lazy, Suspense, useEffect, useRef, useState } from "react";
import usePublicPageEntrance from "@/hooks/use-public-page-entrance";
import { getCurrentRoute } from "@/lib/navigation";

const AuthDemoPage = lazy(() => import("@/pages/AuthDemoPage"));
const CategoriesPage = lazy(() => import("@/pages/CategoriesPage"));
const HomePage = lazy(() => import("@/pages/HomePage"));
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage"));
const Poc01Page = lazy(() => import("@/pages/Poc01Page"));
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

    const currentUrl = new URL(route, window.location.origin);
    const params = currentUrl.searchParams;
    const pathname = currentUrl.pathname.replace(/\/+$/, "") || "/";
    const pageEntranceRef = useRef(null);
    const pageEntranceEnabled = !params.get("auth") && params.get("poc") !== "01";
    usePublicPageEntrance(pageEntranceRef, pageEntranceEnabled, route);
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
    } else {
        const serviceMatch = pathname.match(/^\/servicos\/([^/]+)$/);
        if (serviceMatch) {
            const serviceId = decodeRouteSegment(serviceMatch[1]);
            page = serviceId
                ? <ServiceDetailPage key={serviceId} serviceId={serviceId} />
                : <NotFoundPage />;
        } else {
            page = <NotFoundPage />;
        }
    }

    return (
        <div ref={pageEntranceRef}>
            <Suspense fallback={<RouteLoadingFallback />}>{page}</Suspense>
        </div>
    );
}
