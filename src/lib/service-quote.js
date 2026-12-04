export const SERVICE_QUOTE_MAX_NEIGHBORHOOD_LENGTH = 80;
export const SERVICE_QUOTE_MIN_DESCRIPTION_LENGTH = 10;
export const SERVICE_QUOTE_MAX_DESCRIPTION_LENGTH = 600;

export const SERVICE_QUOTE_TIMEFRAME_OPTIONS = [
    { value: "asap", label: "O quanto antes" },
    { value: "days", label: "Nos próximos dias" },
    { value: "weeks", label: "Nas próximas semanas" },
    { value: "flexible", label: "Sem prazo definido" },
];

const TIMEFRAME_LABELS = new Map(
    SERVICE_QUOTE_TIMEFRAME_OPTIONS.map((option) => [option.value, option.label]),
);

function stripControlCharacters(value, preserveNewlines = false) {
    return Array.from(String(value ?? ""))
        .filter((character) => {
            const codePoint = character.codePointAt(0);
            if (preserveNewlines && codePoint === 10) return true;
            return codePoint > 31 && codePoint !== 127;
        })
        .join("");
}

function normalizeSingleLine(value, maxLength = 160) {
    return stripControlCharacters(value)
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, maxLength);
}

function normalizeMultiline(value) {
    return stripControlCharacters(String(value ?? "").replace(/\r\n?/g, "\n"), true)
        .trim();
}

export function normalizeWhatsappPhone(phone) {
    const digits = String(phone ?? "").replace(/\D/g, "");
    return /^55\d{10,11}$/.test(digits) ? digits : "";
}

export function getServiceQuoteCities(service) {
    if (!Array.isArray(service?.cities)) return [];

    const seen = new Set();
    return service.cities.reduce((cities, city) => {
        const id = normalizeSingleLine(city?.id, 80);
        const name = normalizeSingleLine(city?.name, 80);
        const state = normalizeSingleLine(city?.state, 2).toUpperCase();
        const key = id || (name + "|" + state);

        if (!name || !key || seen.has(key)) return cities;
        seen.add(key);
        cities.push({
            id: id || key,
            name,
            state,
            label: [name, state].filter(Boolean).join(" - "),
        });
        return cities;
    }, []);
}

export function validateServiceQuote({ cityId, cities, neighborhood, description } = {}) {
    const options = Array.isArray(cities) ? cities : [];

    if (!options.length) {
        return {
            valid: false,
            field: "city",
            message: "Este serviço não possui uma cidade de atendimento disponível para a solicitação.",
        };
    }

    const selectedCity = options.find((city) => city?.id === String(cityId ?? ""));
    if (!selectedCity) {
        return {
            valid: false,
            field: "city",
            message: "Selecione a cidade onde o serviço será realizado.",
        };
    }

    const cityLabel = normalizeSingleLine(
        selectedCity.label || [selectedCity.name, selectedCity.state].filter(Boolean).join(" - "),
        100,
    );
    if (!cityLabel) {
        return {
            valid: false,
            field: "city",
            message: "A cidade selecionada não possui um nome válido.",
        };
    }

    if (String(neighborhood ?? "").trim().length > SERVICE_QUOTE_MAX_NEIGHBORHOOD_LENGTH) {
        return {
            valid: false,
            field: "neighborhood",
            message: "O bairro ou região deve ter no máximo 80 caracteres.",
        };
    }

    const normalizedDescription = normalizeMultiline(description);
    if (normalizedDescription.length < SERVICE_QUOTE_MIN_DESCRIPTION_LENGTH) {
        return {
            valid: false,
            field: "description",
            message: "Descreva sua necessidade com pelo menos 10 caracteres.",
        };
    }

    if (normalizedDescription.length > SERVICE_QUOTE_MAX_DESCRIPTION_LENGTH) {
        return {
            valid: false,
            field: "description",
            message: "A descrição deve ter no máximo 600 caracteres.",
        };
    }

    return { valid: true, city: { ...selectedCity, label: cityLabel } };
}

export function buildServiceQuoteMessage({
    service,
    city,
    neighborhood = "",
    timeframe = "",
    description = "",
    priceLabel = "",
    serviceUrl = "",
} = {}) {
    if (!service || typeof service !== "object") {
        throw new TypeError("O serviço da solicitação é obrigatório.");
    }

    const title = normalizeSingleLine(service.title, 100);
    const professional = normalizeSingleLine(service.professionalName, 100);
    const cityLabel = normalizeSingleLine(city?.label || [city?.name, city?.state].filter(Boolean).join(" - "), 100);
    const normalizedDescription = normalizeMultiline(description);
    const normalizedNeighborhood = normalizeSingleLine(neighborhood, SERVICE_QUOTE_MAX_NEIGHBORHOOD_LENGTH);
    const normalizedPrice = normalizeSingleLine(priceLabel, 80);
    const validServiceUrl = /^https?:\/\//i.test(String(serviceUrl)) ? String(serviceUrl).trim() : "";

    if (!title || !cityLabel || normalizedDescription.length < SERVICE_QUOTE_MIN_DESCRIPTION_LENGTH
        || normalizedDescription.length > SERVICE_QUOTE_MAX_DESCRIPTION_LENGTH) {
        throw new TypeError("Informe serviço, cidade e uma descrição válida para montar a solicitação.");
    }

    const serviceDetails = [
        "Serviço: " + title,
        professional ? "Profissional: " + professional : "",
        normalizedPrice ? "Preço anunciado: " + normalizedPrice : "",
        "Cidade: " + cityLabel,
        normalizedNeighborhood ? "Bairro/região: " + normalizedNeighborhood : "",
        TIMEFRAME_LABELS.has(timeframe) ? "Prazo desejado: " + TIMEFRAME_LABELS.get(timeframe) : "",
    ].filter(Boolean);

    const sections = [
        "Olá! Encontrei este serviço no Conecta Local e gostaria de solicitar um orçamento.",
        serviceDetails.join("\n"),
        "Descrição:\n" + normalizedDescription,
        validServiceUrl ? "Link do serviço: " + validServiceUrl : "",
        "Obrigado(a)!",
    ].filter(Boolean);

    return sections.join("\n\n");
}

export function createServiceQuoteWhatsappUrl(phone, message) {
    const digits = normalizeWhatsappPhone(phone);
    const text = String(message ?? "").trim();

    if (!digits || !text) return null;
    return "https://wa.me/" + digits + "?text=" + encodeURIComponent(text);
}
