import { professionals as demoServiceDefinitions } from "../data/homepage.js";

function normalizeSearch(value) {
    return String(value || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("pt-BR")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

const SEARCH_STOP_WORDS = new Set([
    "a", "ao", "aos", "as", "da", "das", "de", "do", "dos", "e", "em",
    "na", "nas", "no", "nos", "o", "os", "ou", "para", "por", "pra",
    "um", "uma", "uns", "umas", "quero", "queria", "preciso", "precisa",
    "procuro", "buscar", "busco", "gostaria", "servico", "servicos",
]);

// Vocabulário controlado do domínio. Sinônimos são explícitos para evitar
// inferências amplas que poderiam misturar categorias diferentes.
const SEARCH_SYNONYM_GROUPS = [
    [
        "limpeza", "limpar", "limpa", "limpo", "faxina", "faxinar",
        "faxineira", "faxineiro", "diarista", "higienizar", "higienizacao",
    ],
    ["eletrica", "eletrico", "eletricista", "eletricidade", "tomada", "tomadas", "fiação", "fios"],
    [
        "hidraulica", "hidraulico", "encanador", "encanadora", "encanamento",
        "vazamento", "vazamentos", "torneira", "cano", "canos", "tubulacao",
    ],
    ["pintura", "pintar", "pintor", "pintora", "tinta", "tintas"],
    ["jardinagem", "jardineiro", "jardineira", "jardim", "poda", "podar", "gramado"],
    [
        "reforma", "reformas", "reformar", "pedreiro", "construcao",
        "construir", "construtor", "obra", "obras",
    ],
];

const SEARCH_SYNONYMS = new Map(
    SEARCH_SYNONYM_GROUPS.flatMap((group) => {
        const normalizedGroup = group.map(normalizeSearch);
        return normalizedGroup.map((term) => [term, normalizedGroup]);
    }),
);

const SEARCH_FIELD_WEIGHTS = {
    title: 12,
    category: 10,
    description: 6,
    professionalName: 3,
    city: 2,
};

function isOneEditApart(first, second) {
    if (first === second || Math.abs(first.length - second.length) > 1) {
        return false;
    }

    let firstIndex = 0;
    let secondIndex = 0;
    let edits = 0;

    while (firstIndex < first.length && secondIndex < second.length) {
        if (first[firstIndex] === second[secondIndex]) {
            firstIndex += 1;
            secondIndex += 1;
            continue;
        }

        edits += 1;
        if (edits > 1) return false;

        if (first.length === second.length) {
            firstIndex += 1;
            secondIndex += 1;
        } else if (first.length < second.length) {
            secondIndex += 1;
        } else {
            firstIndex += 1;
        }
    }

    if (firstIndex < first.length || secondIndex < second.length) {
        edits += 1;
    }

    return edits === 1;
}

function getSearchAliases(queryWord) {
    const exactGroup = SEARCH_SYNONYMS.get(queryWord);
    if (exactGroup) return exactGroup;

    // Também reconhece um erro de digitação dentro do vocabulário conhecido.
    if (queryWord.length >= 4) {
        const approximateGroup = SEARCH_SYNONYM_GROUPS.find((group) =>
            group.some((term) => isOneEditApart(queryWord, normalizeSearch(term))),
        );
        if (approximateGroup) return approximateGroup.map(normalizeSearch);
    }

    return [queryWord];
}

function getMatchStrength(queryWord, candidateWord) {
    if (queryWord === candidateWord) return 3;

    if (queryWord.length >= 3 && candidateWord.startsWith(queryWord)) {
        return 2;
    }

    if (
        queryWord.length >= 4
        && candidateWord.length >= 4
        && isOneEditApart(queryWord, candidateWord)
    ) {
        return 1;
    }

    return 0;
}

function scoreSearchWord(queryWord, fields) {
    const aliases = getSearchAliases(queryWord);
    let score = 0;

    for (const field of fields) {
        let bestMatch = 0;

        for (const alias of aliases) {
            if (alias.includes(" ")) {
                if (field.text.includes(alias)) bestMatch = Math.max(bestMatch, 3);
                continue;
            }

            for (const candidateWord of field.words) {
                bestMatch = Math.max(
                    bestMatch,
                    getMatchStrength(alias, candidateWord),
                );
                if (bestMatch === 3) break;
            }

            if (bestMatch === 3) break;
        }

        if (bestMatch > 0) {
            score += bestMatch * field.weight;
        }
    }

    return score;
}

function categoryFallbackId(name) {
    return "demo-category-" + normalizeSearch(name).replace(/\s+/g, "-");
}

export function createDemoCategories() {
    const seen = new Set();

    return demoServiceDefinitions.reduce((result, service) => {
        const normalizedName = normalizeSearch(service.category);
        if (seen.has(normalizedName)) return result;
        seen.add(normalizedName);
        result.push({
            id: categoryFallbackId(service.category),
            name: service.category,
            isDemo: true,
        });
        return result;
    }, []);
}

export function createDemoServices(categories = []) {
    return demoServiceDefinitions.map((service) => {
        const normalizedCategory = normalizeSearch(service.category);
        const matchingCategory = categories.find(
            (category) => normalizeSearch(category.name) === normalizedCategory,
        );

        return {
            id: "demo-" + service.id,
            categoryId: matchingCategory?.id || categoryFallbackId(service.category),
            category: service.category,
            title: service.title,
            description: service.description,
            professionalName: "Perfil fictício de demonstração",
            cityIds: [],
            cities: [],
            cityLabel: "Sem localidade real (exemplo)",
            whatsapp: "",
            images: [{
                id: "demo-image-" + service.id,
                url: service.image,
                alt: service.imageAlt,
            }],
            isPersisted: false,
            isDemo: true,
        };
    });
}

const IMAGE_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PROFESSIONAL_ID_PATTERN = IMAGE_ID_PATTERN;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const PUBLIC_PRICE_MODES = new Set(["fixed", "starting_at", "negotiable", "consultation", "not_informed"]);
const MAX_PUBLIC_PRICE_CENTS = 9_999_999_999;

function mapPublicImage(image) {
    const id = String(image?.id || "");
    const mimeType = String(image?.mimeType || "").toLowerCase();
    const sizeBytes = Number(image?.sizeBytes);
    if (!image || image.status !== "active" || !IMAGE_ID_PATTERN.test(id)
        || !IMAGE_TYPES.has(mimeType)
        || !Number.isSafeInteger(sizeBytes) || sizeBytes < 12 || sizeBytes > 5_000_000) return null;

    return {
        id,
        order: Number(image.order || 0),
        mimeType,
        sizeBytes,
        url: "/api/public-images?id=" + encodeURIComponent(id),
    };
}

function cityLabel(cities) {
    if (!cities.length) return "Localidade não informada";
    const first = [cities[0].name, cities[0].state].filter(Boolean).join(" - ");
    if (cities.length === 1) return first;
    return first + " +" + (cities.length - 1) + (cities.length === 2 ? " outra cidade" : " outras cidades");
}

export function mapPublicService(service) {
    if (!service || typeof service !== "object" || Array.isArray(service)) {
        throw new TypeError("O serviço público precisa ser um objeto.");
    }

    const cities = Array.isArray(service.cities)
        ? service.cities
            .filter((city) => city && typeof city === "object")
            .map((city) => ({
                id: String(city.id || ""),
                name: String(city.name || ""),
                state: String(city.state || ""),
            }))
        : [];
    const images = Array.isArray(service.images)
        ? service.images.map(mapPublicImage).filter(Boolean).sort((left, right) => left.order - right.order)
        : [];
    const professionalPhoto = mapPublicImage(service.professionalPhoto);
    let priceMode = String(service.priceMode || "not_informed");
    let priceCents = null;
    if (!PUBLIC_PRICE_MODES.has(priceMode)) {
        priceMode = "not_informed";
    } else if (priceMode === "fixed" || priceMode === "starting_at") {
        if (typeof service.priceCents === "number"
            && Number.isSafeInteger(service.priceCents)
            && service.priceCents >= 0
            && service.priceCents <= MAX_PUBLIC_PRICE_CENTS) {
            priceCents = service.priceCents;
        } else {
            priceMode = "not_informed";
        }
    }

    return {
        id: String(service.id || ""),
        professionalId: PROFESSIONAL_ID_PATTERN.test(String(service.professionalId || "")) ? String(service.professionalId) : "",
        categoryId: String(service.categoryId || ""),
        category: String(service.category || "Outros"),
        title: String(service.title || "Serviço sem título"),
        description: String(service.description || ""),
        professionalName: String(service.professional || "Profissional"),
        professionalPhoto,
        cityIds: Array.isArray(service.cityIds) ? service.cityIds.map(String) : [],
        cities,
        cityLabel: cities.length ? cityLabel(cities) : String(service.city || "Localidade não informada"),
        whatsapp: String(service.whatsapp || ""),
        priceMode,
        priceCents,
        images,
        isPersisted: true,
        isDemo: false,
    };
}

export function mapPublicProfessional(professional) {
    if (!professional || typeof professional !== "object" || Array.isArray(professional)) return null;
    const id = String(professional.id || "");
    if (!PROFESSIONAL_ID_PATTERN.test(id)) return null;

    const city = professional.city && typeof professional.city === "object"
        ? {
            name: String(professional.city.name || ""),
            state: String(professional.city.state || ""),
        }
        : null;
    const photo = professional.photo && typeof professional.photo === "object"
        ? mapPublicImage(professional.photo)
        : null;

    return {
        id,
        serviceDisplayMode: professional.serviceDisplayMode === "featured" ? "featured" : "all",
        name: String(professional.name || "Profissional"),
        presentation: String(professional.presentation || ""),
        neighborhoods: String(professional.neighborhoods || ""),
        whatsapp: String(professional.whatsapp || ""),
        city,
        photo,
    };
}

export function mapPublicProfessionalServices(services, professional) {
    const professionalPhoto = professional?.photo
        ? mapPublicImage({ ...professional.photo, status: "active" })
        : null;

    if (!Array.isArray(services)) return [];
    return services.map((service) => ({
        ...mapPublicService(service),
        professionalPhoto,
    }));
}

function getServiceSearchFields(service, serviceCities) {
    return [
        { text: normalizeSearch(service.title), weight: SEARCH_FIELD_WEIGHTS.title },
        { text: normalizeSearch(service.category), weight: SEARCH_FIELD_WEIGHTS.category },
        { text: normalizeSearch(service.description), weight: SEARCH_FIELD_WEIGHTS.description },
        { text: normalizeSearch(service.professionalName), weight: SEARCH_FIELD_WEIGHTS.professionalName },
        { text: normalizeSearch(serviceCities), weight: SEARCH_FIELD_WEIGHTS.city },
    ]
        .filter((field) => field.text)
        .map((field) => ({ ...field, words: field.text.split(/\s+/) }));
}

function scorePublicService(fields, queryWords, normalizedQuery) {
    if (queryWords.length === 0) return 0;

    let score = 0;
    let matchedWords = 0;

    for (const queryWord of queryWords) {
        const wordScore = scoreSearchWord(queryWord, fields);
        if (wordScore > 0) {
            matchedWords += 1;
            score += wordScore;
        }
    }

    const minimumCoverage = Math.ceil(queryWords.length * 2 / 3);
    if (matchedWords < minimumCoverage) return 0;

    if (matchedWords === queryWords.length && queryWords.length > 1) {
        score += 6;
    }

    if (normalizedQuery && fields.some((field) =>
        field.text === normalizedQuery
        || field.text.startsWith(normalizedQuery + " ")
        || field.text.endsWith(" " + normalizedQuery)
        || field.text.includes(" " + normalizedQuery + " ")
    )) {
        score += 12;
    }

    return score;
}

export function filterPublicServices(services, { query = "", categoryId = "", city = "" } = {}) {
    const normalizedQuery = normalizeSearch(query);
    const queryWords = [...new Set(
        normalizedQuery.split(/\s+/).filter((word) => word && !SEARCH_STOP_WORDS.has(word)),
    )];
    const normalizedCity = normalizeSearch(city);

    if (normalizedQuery && queryWords.length === 0) return [];

    return services
        .map((service, index) => {
            const matchesCategory = !categoryId || service.categoryId === String(categoryId);
            const serviceCities = [
                ...(Array.isArray(service.cities) ? service.cities : [])
                    .map((item) => [item.name, item.state].filter(Boolean).join(" ")),
                service.isDemo ? "" : (service.cityLabel || ""),
            ].filter(Boolean).map(normalizeSearch).join(" ");
            const matchesCity = !normalizedCity || (!service.isDemo && serviceCities.includes(normalizedCity));

            const searchFields = getServiceSearchFields(service, serviceCities);
            const searchScore = normalizedQuery
                ? scorePublicService(searchFields, queryWords, normalizedQuery)
                : 0;

            return {
                service,
                index,
                matchesCategory,
                matchesCity,
                searchScore,
            };
        })
        .filter((entry) =>
            entry.matchesCategory
            && entry.matchesCity
            && (!normalizedQuery || entry.searchScore > 0)
        )
        .sort((first, second) =>
            second.searchScore - first.searchScore || first.index - second.index,
        )
        .map((entry) => entry.service);
}


/**
 * Returns a short, relevance-ranked list for the public service autocomplete.
 * Suggestions use the same lexical rules as the full catalog filter.
 */
export function getPublicServiceSuggestions(
    services,
    query,
    { categoryId = "", city = "", limit = 5 } = {},
) {
    if (!Array.isArray(services) || normalizeSearch(query).length < 2) return [];

    const safeLimit = Math.max(0, Math.min(8, Math.floor(Number(limit) || 0)));
    if (safeLimit === 0) return [];

    return filterPublicServices(services, { query, categoryId, city }).slice(0, safeLimit);
}
