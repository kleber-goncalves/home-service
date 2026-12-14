import { appRequest } from "./app-api.js";

const MAX_CITY_RESULTS = 20;
const CITY_SEARCH_CACHE_TTL_MS = 30_000;
const citySearchCache = new Map();

function normalizeCityName(value) {
    return String(value || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("pt-BR")
        .replace(/\s+/g, " ")
        .trim();
}

function validateCityResults(result) {
    if (!Array.isArray(result?.cities)) {
        throw new Error("A pesquisa de municípios retornou uma resposta inválida.");
    }

    return result.cities
        .filter((city) => city && typeof city.id === "string" && typeof city.name === "string" && typeof city.state === "string")
        .map((city) => ({
            id: city.id,
            name: city.name,
            state: city.state,
            ibgeCode: String(city.ibgeCode || ""),
        }));
}

async function requestCitySearch(payload, requestImpl) {
    const result = await requestImpl("public.cities.search", payload);
    return validateCityResults(result);
}

export async function searchCitiesByName(query, {
    limit = 10,
    requestImpl = appRequest,
} = {}) {
    const normalizedQuery = String(query || "").trim();
    if (normalizedQuery.length < 2) return [];
    if (normalizedQuery.length > 80) {
        throw new TypeError("A pesquisa deve ter no máximo 80 caracteres.");
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_CITY_RESULTS) {
        throw new RangeError("O limite da pesquisa deve ficar entre 1 e 20.");
    }

    const cacheKey = "query:" + normalizeCityName(normalizedQuery) + ":" + limit;
    const cached = citySearchCache.get(cacheKey);
    if (cached && Date.now() - cached.createdAt < CITY_SEARCH_CACHE_TTL_MS) {
        return cached.cities;
    }

    const cities = await requestCitySearch({ query: normalizedQuery, limit }, requestImpl);
    citySearchCache.set(cacheKey, { createdAt: Date.now(), cities });
    return cities;
}

export async function searchCityByIbgeCode(ibgeCode, {
    requestImpl = appRequest,
} = {}) {
    const code = String(ibgeCode || "").trim();
    if (!/^\d{7}$/.test(code)) {
        throw new TypeError("O código IBGE deve conter sete dígitos.");
    }
    const cities = await requestCitySearch({ ibgeCode: code, limit: 1 }, requestImpl);
    return cities.length === 1 ? cities[0] : null;
}

export async function resolveCityByCep(cep, {
    fetchImpl = (...args) => fetch(...args),
    searchByCode = searchCityByIbgeCode,
    searchByName = searchCitiesByName,
} = {}) {
    const digits = String(cep || "").replace(/\D/g, "");
    if (!/^\d{8}$/.test(digits)) {
        throw Object.assign(new TypeError("Informe um CEP com oito dígitos."), { code: "CEP_INVALID" });
    }

    let response;
    try {
        const options = { headers: { Accept: "application/json" } };
        if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
            options.signal = AbortSignal.timeout(8_000);
        }
        response = await fetchImpl("https://viacep.com.br/ws/" + digits + "/json/", options);
    } catch (error) {
        throw Object.assign(new Error("Não foi possível consultar o CEP. Verifique sua conexão e tente novamente."), {
            code: error?.name === "TimeoutError" || error?.name === "AbortError" ? "CEP_TIMEOUT" : "CEP_UNAVAILABLE",
        });
    }

    if (!response?.ok) {
        throw Object.assign(new Error("O serviço de CEP não respondeu corretamente."), { code: "CEP_UPSTREAM_ERROR" });
    }

    let address;
    try {
        address = await response.json();
    } catch {
        throw Object.assign(new Error("O serviço de CEP retornou uma resposta inválida."), { code: "CEP_INVALID_RESPONSE" });
    }

    if (!address || typeof address !== "object" || Array.isArray(address) || address.erro === true) {
        throw Object.assign(new Error("CEP não encontrado. Confira os números informados."), { code: "CEP_NOT_FOUND" });
    }

    const cityName = typeof address.localidade === "string" ? address.localidade.trim() : "";
    const state = typeof address.uf === "string" ? address.uf.trim().toUpperCase() : "";
    const ibgeCode = String(address.ibge || "").trim();

    if (cityName.length < 2 || !/^[A-Z]{2}$/.test(state)) {
        throw Object.assign(new Error("O CEP não retornou um município válido."), { code: "CEP_INVALID_RESPONSE" });
    }

    if (/^\d{7}$/.test(ibgeCode)) {
        const city = await searchByCode(ibgeCode);
        if (city && normalizeCityName(city.name) === normalizeCityName(cityName) && city.state === state) {
            return city;
        }
    }

    // Fallback controlado: somente uma correspondência exata de município + UF é aceita.
    const candidates = await searchByName(cityName + " " + state, { limit: MAX_CITY_RESULTS });
    const matches = candidates.filter((city) =>
        normalizeCityName(city.name) === normalizeCityName(cityName)
        && city.state === state,
    );

    if (matches.length === 1) return matches[0];
    throw Object.assign(new Error("O município identificado pelo CEP ainda não está disponível no catálogo."), {
        code: matches.length > 1 ? "CITY_AMBIGUOUS" : "CITY_NOT_AVAILABLE",
    });
}

export function clearCitySearchCache() {
    citySearchCache.clear();
}
