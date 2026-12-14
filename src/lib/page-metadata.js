const SITE_NAME = "AgiPerto";
const DEFAULT_IMAGE = "/preview.png";

function normalizePath(pathname) {
    return pathname.replace(/\/+$/, "") || "/";
}

export function resolvePageMetadata(route) {
    const url = new URL(route, "https://agiperto.vercel.app");
    const pathname = normalizePath(url.pathname);
    const hasFilters = pathname === "/servicos" && [...url.searchParams.keys()].some((key) => ["q", "categoria", "cidade"].includes(key));

    if (url.searchParams.has("auth") || url.searchParams.has("poc")) {
        return {
            title: `Acesso demonstrativo | ${SITE_NAME}`,
            description: "Área demonstrativa do projeto acadêmico AgiPerto.",
            canonical: pathname,
            robots: "noindex, nofollow",
        };
    }

    const staticPages = {
        "/": {
            title: "AgiPerto — Encontre serviços na sua região",
            description: "Encontre serviços locais, conheça profissionais autônomos e descubra opções disponíveis na sua região com o AgiPerto.",
        },
        "/servicos": {
            title: "Encontre serviços na sua região | AgiPerto",
            description: "Pesquise serviços locais, explore categorias e encontre opções de atendimento por município no AgiPerto.",
        },
        "/categorias": {
            title: "Categorias de serviços | AgiPerto",
            description: "Explore categorias e descubra serviços locais publicados no catálogo do AgiPerto.",
        },
        "/profissionais": {
            title: "Profissionais com serviços publicados | AgiPerto",
            description: "Conheça profissionais autônomos que possuem serviços publicados no catálogo do AgiPerto.",
        },
    };

    if (staticPages[pathname]) {
        return {
            ...staticPages[pathname],
            canonical: pathname,
            robots: hasFilters ? "noindex, follow" : "index, follow",
        };
    }

    if (pathname.startsWith("/servicos/") && pathname.split("/").length === 3) {
        return {
            title: `Detalhes do serviço | ${SITE_NAME}`,
            description: "Consulte informações, atendimento e detalhes de serviços disponíveis no AgiPerto.",
            canonical: pathname,
            robots: "index, follow",
        };
    }

    if (pathname.startsWith("/profissionais/") && pathname.split("/").length === 3) {
        return {
            title: `Perfil profissional | ${SITE_NAME}`,
            description: "Conheça o perfil, a apresentação e os serviços publicados por este profissional no AgiPerto.",
            canonical: pathname,
            robots: "index, follow",
        };
    }

    return {
        title: `Página não encontrada | ${SITE_NAME}`,
        description: "A página solicitada não foi encontrada no AgiPerto.",
        canonical: pathname,
        robots: "noindex, nofollow",
    };
}

function upsertMeta(attribute, value, content) {
    let element = document.head.querySelector(`meta[${attribute}="${value}"]`);
    if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, value);
        document.head.appendChild(element);
    }
    element.setAttribute("content", content);
}

export function applyPageMetadata(metadata) {
    if (typeof document === "undefined" || !metadata) return;

    const canonicalUrl = new URL(metadata.canonical || window.location.pathname, window.location.origin).href;
    const imageUrl = new URL(metadata.image || DEFAULT_IMAGE, window.location.origin).href;
    const description = String(metadata.description || "").trim().slice(0, 160);
    document.title = metadata.title;

    upsertMeta("name", "description", description);
    upsertMeta("name", "robots", metadata.robots || "index, follow");
    upsertMeta("property", "og:type", "website");
    upsertMeta("property", "og:site_name", SITE_NAME);
    upsertMeta("property", "og:locale", "pt_BR");
    upsertMeta("property", "og:title", metadata.title);
    upsertMeta("property", "og:description", description);
    upsertMeta("property", "og:url", canonicalUrl);
    upsertMeta("property", "og:image", imageUrl);
    upsertMeta("property", "og:image:width", "1848");
    upsertMeta("property", "og:image:height", "910");
    upsertMeta("property", "og:image:type", "image/png");
    upsertMeta("property", "og:image:alt", "Imagem de compartilhamento do AgiPerto");
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", metadata.title);
    upsertMeta("name", "twitter:description", description);
    upsertMeta("name", "twitter:image", imageUrl);

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
        canonical = document.createElement("link");
        canonical.rel = "canonical";
        document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
}
