import assert from "node:assert/strict";
import test from "node:test";

import {
    clearCitySearchCache,
    resolveCityByCep,
    searchCitiesByName,
    searchCityByIbgeCode,
} from "../../src/services/city-api.js";

function city(id, name, state, ibgeCode = "") {
    return { id, name, state, ibgeCode };
}

function jsonResponse(payload, { ok = true, status = 200 } = {}) {
    return {
        ok,
        status,
        async json() {
            return payload;
        },
    };
}

test("busca municipal normaliza a entrada e encaminha somente consulta e limite", async () => {
    clearCitySearchCache();
    let request;
    const result = await searchCitiesByName("  João  ", {
        limit: 7,
        requestImpl: async (action, payload) => {
            request = { action, payload };
            return { cities: [city("city-1", "João Monlevade", "MG", "3136207")] };
        },
    });

    assert.equal(request.action, "public.cities.search");
    assert.deepEqual(request.payload, { query: "João", limit: 7 });
    assert.deepEqual(result, [city("city-1", "João Monlevade", "MG", "3136207")]);
});

test("busca municipal não requisita consultas curtas e rejeita limites fora do contrato", async () => {
    let calls = 0;
    const requestImpl = async () => {
        calls += 1;
        return { cities: [] };
    };

    assert.deepEqual(await searchCitiesByName("a", { requestImpl }), []);
    await assert.rejects(searchCitiesByName("Capelinha", { limit: 21, requestImpl }), RangeError);
    assert.equal(calls, 0);
});

test("busca municipal usa cache curto para consultas idênticas", async () => {
    clearCitySearchCache();
    let calls = 0;
    const requestImpl = async () => {
        calls += 1;
        return { cities: [city("city-1", "Capelinha", "MG", "3112307")] };
    };

    const first = await searchCitiesByName("Capelinha", { requestImpl });
    const second = await searchCitiesByName("capelinha", { requestImpl });

    assert.deepEqual(second, first);
    assert.equal(calls, 1);
});

test("busca por código IBGE retorna o município com seu UUID interno", async () => {
    let payload;
    const result = await searchCityByIbgeCode("3112307", {
        requestImpl: async (_action, nextPayload) => {
            payload = nextPayload;
            return { cities: [city("uuid-preservado", "Capelinha", "MG", "3112307")] };
        },
    });

    assert.deepEqual(payload, { ibgeCode: "3112307", limit: 1 });
    assert.equal(result.id, "uuid-preservado");
});

test("resolução por CEP consulta ViaCEP e localiza a cidade pelo código IBGE", async () => {
    let viaCepUrl;
    let searchCode;
    const result = await resolveCityByCep("39680-000", {
        fetchImpl: async (url) => {
            viaCepUrl = url;
            return jsonResponse({
                cep: "39680-000",
                logradouro: "Rua não persistida",
                bairro: "Bairro não persistido",
                localidade: "Capelinha",
                uf: "MG",
                ibge: "3112307",
            });
        },
        searchByCode: async (code) => {
            searchCode = code;
            return city("uuid-capelinha", "Capelinha", "MG", "3112307");
        },
        searchByName: async () => {
            throw new Error("O fallback não deveria ser utilizado.");
        },
    });

    assert.equal(viaCepUrl, "https://viacep.com.br/ws/39680000/json/");
    assert.equal(searchCode, "3112307");
    assert.deepEqual(result, city("uuid-capelinha", "Capelinha", "MG", "3112307"));
});

test("resolução por CEP valida formato antes de consultar a rede", async () => {
    let calls = 0;
    await assert.rejects(
        resolveCityByCep("3968-000", {
            fetchImpl: async () => {
                calls += 1;
                return jsonResponse({});
            },
        }),
        (error) => error.code === "CEP_INVALID",
    );
    assert.equal(calls, 0);
});

test("resolução por CEP trata CEP não encontrado, HTTP inválido e JSON inválido", async () => {
    const scenarios = [
        { fetchImpl: async () => jsonResponse({ erro: true }), code: "CEP_NOT_FOUND" },
        { fetchImpl: async () => jsonResponse({}, { ok: false, status: 503 }), code: "CEP_UPSTREAM_ERROR" },
        { fetchImpl: async () => ({ ok: true, async json() { throw new Error("invalid json"); } }), code: "CEP_INVALID_RESPONSE" },
    ];

    for (const scenario of scenarios) {
        await assert.rejects(
            resolveCityByCep("39680000", scenario),
            (error) => error.code === scenario.code,
        );
    }
});

test("resolução por CEP usa fallback exato por nome e UF quando IBGE não vier", async () => {
    let fallbackQuery;
    const result = await resolveCityByCep("39680000", {
        fetchImpl: async () => jsonResponse({ localidade: "Capelinha", uf: "MG", ibge: "" }),
        searchByCode: async () => null,
        searchByName: async (query, options) => {
            fallbackQuery = { query, options };
            return [
                city("uuid-capelinha", "Capelinha", "MG", ""),
                city("uuid-capela", "Capela", "SE", ""),
            ];
        },
    });

    assert.deepEqual(fallbackQuery, { query: "Capelinha MG", options: { limit: 20 } });
    assert.equal(result.id, "uuid-capelinha");
});

test("resolução por CEP rejeita município ausente ou ambíguo no catálogo", async () => {
    const makeOptions = (cities) => ({
        fetchImpl: async () => jsonResponse({ localidade: "Capelinha", uf: "MG", ibge: "" }),
        searchByCode: async () => null,
        searchByName: async () => cities,
    });

    await assert.rejects(
        resolveCityByCep("39680000", makeOptions([])),
        (error) => error.code === "CITY_NOT_AVAILABLE",
    );
    await assert.rejects(
        resolveCityByCep("39680000", makeOptions([
            city("uuid-a", "Capelinha", "MG"),
            city("uuid-b", "Capelinha", "MG"),
        ])),
        (error) => error.code === "CITY_AMBIGUOUS",
    );
});

test("resolução por CEP trata falha de rede do ViaCEP sem persistir o endereço", async () => {
    await assert.rejects(
        resolveCityByCep("39680000", {
            fetchImpl: async () => {
                throw new Error("offline");
            },
            searchByCode: async () => null,
            searchByName: async () => [],
        }),
        (error) => error.code === "CEP_UNAVAILABLE",
    );
});
