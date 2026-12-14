export const SERVICE_STATUS_FILTERS = [
    { value: "all", label: "Todos" },
    { value: "published", label: "Publicados" },
    { value: "paused", label: "Em pausa" },
    { value: "draft", label: "Rascunhos" },
    { value: "suspended", label: "Suspensos" },
    { value: "removed", label: "Removidos" },
];

const TRACKED_STATUSES = SERVICE_STATUS_FILTERS
    .filter((filter) => filter.value !== "all")
    .map((filter) => filter.value);

const SERVICE_STATUS_LABELS = {
    draft: "Rascunho",
    published: "Publicado",
    paused: "Em pausa",
    suspended: "Suspenso",
    removed: "Removido",
};

export function getServiceActiveImages(service) {
    if (!Array.isArray(service?.images)) return [];

    return service.images
        .filter((image) => image && image.status === "active")
        .slice()
        .sort((left, right) => Number(left.order || 0) - Number(right.order || 0));
}

export function getServiceLocationLabel(service) {
    if (Array.isArray(service?.cities) && service.cities.length) {
        const labels = service.cities
            .map((city) => [city?.name, city?.state].filter(Boolean).join(" - ").trim())
            .filter(Boolean);
        if (labels.length) return [...new Set(labels)].join(", ");
    }

    const fallback = String(service?.city || "").trim();
    return fallback || "Localidade não informada";
}

function getServiceSearchLocation(service) {
    if (Array.isArray(service?.cities) && service.cities.length) {
        return service.cities
            .flatMap((city) => [city?.name, city?.state])
            .filter(Boolean)
            .join(" ");
    }

    return String(service?.city || "");
}

function normalizeSearchText(value) {
    return String(value ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("pt-BR")
        .trim();
}

export function searchProfessionalServices(services, query = "") {
    const list = Array.isArray(services) ? services : [];
    const searchTerms = normalizeSearchText(query).split(/\s+/).filter(Boolean);

    if (!searchTerms.length) return list;

    return list.filter((service) => {
        const searchableText = normalizeSearchText([
            service?.title,
            service?.category,
            service?.description,
            getServiceSearchLocation(service),
            SERVICE_STATUS_LABELS[service?.status] || service?.status,
        ].filter(Boolean).join(" "));

        return searchTerms.every((term) => searchableText.includes(term));
    });
}

export function getServiceStatusCounts(services) {
    const list = Array.isArray(services) ? services : [];
    const counts = { all: list.length };

    TRACKED_STATUSES.forEach((status) => {
        counts[status] = list.filter((service) => service?.status === status).length;
    });

    return counts;
}

export function filterProfessionalServices(services, status = "all", query = "") {
    const list = Array.isArray(services) ? services : [];
    const statusFiltered = status === "all" || !TRACKED_STATUSES.includes(status)
        ? list
        : list.filter((service) => service?.status === status);

    return searchProfessionalServices(statusFiltered, query);
}
