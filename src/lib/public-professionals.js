const PROFESSIONAL_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeLabel(value) {
    return String(value || "")
        .normalize("NFD")
        .replace(/[\\u0300-\\u036f]/g, "")
        .toLocaleLowerCase("pt-BR")
        .replace(/\\s+/g, " ")
        .trim();
}

function cityName(city) {
    return [String(city?.name || "").trim(), String(city?.state || "").trim()]
        .filter(Boolean)
        .join(" - ");
}

function formatLocations(cities, fallbackLocations) {
    const labels = [
        ...Array.from(cities.values()).map(cityName),
        ...fallbackLocations,
    ].filter(Boolean);

    const uniqueLabels = [...new Map(labels.map(label => [normalizeLabel(label), label])).values()];
    if (!uniqueLabels.length) return "Localidade não informada";
    if (uniqueLabels.length === 1) return uniqueLabels[0];

    const additional = uniqueLabels.length - 1;
    return uniqueLabels[0] + " +" + additional + (additional === 1 ? " outra cidade" : " outras cidades");
}

/**
 * Agrupa os serviços públicos por profissional, mantendo apenas perfis
 * identificáveis que tenham ao menos um serviço publicado no catálogo.
 */
export function selectPublicProfessionals(services, { excludeProfessionalId = "" } = {}) {
    if (!Array.isArray(services)) return [];

    const professionals = new Map();

    services.forEach((service, index) => {
        if (
            !service
            || typeof service !== "object"
            || service.isDemo
            || service.isPersisted !== true
            || !PROFESSIONAL_ID_PATTERN.test(String(service.professionalId || ""))
        ) {
            return;
        }

        const id = String(service.professionalId);
        const name = String(service.professionalName || "").trim();
        if (!name || normalizeLabel(name) === "profissional") return;

        let professional = professionals.get(id);
        if (!professional) {
            professional = {
                id,
                name,
                photo: null,
                serviceIds: new Set(),
                categoriesByKey: new Map(),
                citiesByKey: new Map(),
                fallbackLocations: new Set(),
            };
            professionals.set(id, professional);
        }

        professional.serviceIds.add(String(service.id || "service-" + index));

        const category = String(service.category || "").trim();
        if (category) professional.categoriesByKey.set(normalizeLabel(category), category);

        if (!professional.photo && service.professionalPhoto?.url) {
            professional.photo = service.professionalPhoto;
        }

        if (Array.isArray(service.cities) && service.cities.length) {
            service.cities.forEach((city) => {
                const label = cityName(city);
                if (!label) return;
                const key = String(city.id || normalizeLabel(label));
                professional.citiesByKey.set(key, {
                    name: String(city.name || "").trim(),
                    state: String(city.state || "").trim(),
                });
            });
        } else {
            const fallback = String(service.cityLabel || "").trim();
            if (fallback && normalizeLabel(fallback) !== "localidade não informada") {
                professional.fallbackLocations.add(fallback);
            }
        }
    });

    return [...professionals.values()]
        .filter(professional => professional.id !== String(excludeProfessionalId || ""))
        .map(professional => ({
            id: professional.id,
            name: professional.name,
            photo: professional.photo,
            categories: [...professional.categoriesByKey.values()],
            cityLabel: formatLocations(professional.citiesByKey, professional.fallbackLocations),
            serviceCount: professional.serviceIds.size,
        }))
        .sort((first, second) =>
            second.serviceCount - first.serviceCount
            || first.name.localeCompare(second.name, "pt-BR", { sensitivity: "base" }),
        );
}
