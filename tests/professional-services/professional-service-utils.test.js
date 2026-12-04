import test from "node:test";
import assert from "node:assert/strict";
import {
    filterProfessionalServices,
    getServiceActiveImages,
    getServiceLocationLabel,
    getServiceStatusCounts,
} from "../../src/components/professional/services/professional-service-utils.js";

test("getServiceActiveImages mantém apenas imagens ativas e ordena pela ordem de exibição", () => {
    const images = getServiceActiveImages({
        images: [
            { id: "c", status: "active", order: 3 },
            { id: "removed", status: "removed", order: 1 },
            { id: "a", status: "active", order: 1 },
            { id: "b", status: "active", order: 2 },
        ],
    });

    assert.deepEqual(images.map((image) => image.id), ["a", "b", "c"]);
});

test("getServiceActiveImages retorna array vazio quando não há imagens", () => {
    assert.deepEqual(getServiceActiveImages({ images: null }), []);
});

test("getServiceLocationLabel combina cidades e estados sem duplicar entradas", () => {
    assert.equal(
        getServiceLocationLabel({
            cities: [
                { name: "Uberaba", state: "MG" },
                { name: "Uberaba", state: "MG" },
                { name: "Delta", state: "MG" },
            ],
            city: "Campo fallback",
        }),
        "Uberaba - MG, Delta - MG",
    );
});

test("getServiceLocationLabel usa o fallback quando cidades não estão disponíveis", () => {
    assert.equal(getServiceLocationLabel({ city: "Uberaba, Delta" }), "Uberaba, Delta");
    assert.equal(getServiceLocationLabel({}), "Localidade não informada");
});

test("filterProfessionalServices seleciona somente o estado solicitado", () => {
    const services = [
        { id: "1", status: "published" },
        { id: "2", status: "paused" },
        { id: "3", status: "draft" },
    ];

    assert.deepEqual(
        filterProfessionalServices(services, "paused").map((service) => service.id),
        ["2"],
    );
    assert.equal(filterProfessionalServices(services, "all").length, 3);
});

test("getServiceStatusCounts contabiliza todos os estados conhecidos", () => {
    const counts = getServiceStatusCounts([
        { status: "published" },
        { status: "published" },
        { status: "paused" },
        { status: "draft" },
        { status: "suspended" },
        { status: "removed" },
    ]);

    assert.deepEqual(counts, {
        all: 6,
        published: 2,
        paused: 1,
        draft: 1,
        suspended: 1,
        removed: 1,
    });
});


test("searchProfessionalServices encontra por título e ignora maiúsculas e acentos", async () => {
    const { searchProfessionalServices } = await import("../../src/components/professional/services/professional-service-utils.js");
    const services = [
        { id: "1", title: "Instalação hidráulica", category: "Hidráulica" },
        { id: "2", title: "Pintura residencial", category: "Pintura" },
    ];

    assert.deepEqual(
        searchProfessionalServices(services, "HIDRAULICA").map((service) => service.id),
        ["1"],
    );
});

test("searchProfessionalServices combina termos em campos diferentes e pesquisa localidade", async () => {
    const { searchProfessionalServices } = await import("../../src/components/professional/services/professional-service-utils.js");
    const services = [
        {
            id: "1",
            title: "Reparo de tubulação",
            category: "Hidráulica",
            description: "Manutenção residencial",
            cities: [{ name: "Uberaba", state: "MG" }],
        },
        {
            id: "2",
            title: "Pintura residencial",
            category: "Pintura",
            cities: [{ name: "Uberlândia", state: "MG" }],
        },
    ];

    assert.deepEqual(
        searchProfessionalServices(services, "hidraulica uberaba").map((service) => service.id),
        ["1"],
    );
});

test("searchProfessionalServices pesquisa descrição e situação em português", async () => {
    const { searchProfessionalServices } = await import("../../src/components/professional/services/professional-service-utils.js");
    const services = [
        { id: "1", title: "Serviço residencial", description: "Limpeza pós-obra", status: "published" },
        { id: "2", title: "Serviço comercial", description: "Pintura de fachada", status: "paused" },
    ];

    assert.deepEqual(
        searchProfessionalServices(services, "pos obra publicado").map((service) => service.id),
        ["1"],
    );
});

test("filterProfessionalServices combina a busca local com o filtro de situação", () => {
    const services = [
        { id: "1", title: "Limpeza residencial", status: "published" },
        { id: "2", title: "Limpeza comercial", status: "paused" },
        { id: "3", title: "Pintura residencial", status: "published" },
    ];

    assert.deepEqual(
        filterProfessionalServices(services, "published", "limpeza").map((service) => service.id),
        ["1"],
    );
    assert.deepEqual(
        filterProfessionalServices(services, "all", "").map((service) => service.id),
        ["1", "2", "3"],
    );
});

test("searchProfessionalServices retorna vazio sem exigir consulta quando a lista é inválida", async () => {
    const { searchProfessionalServices } = await import("../../src/components/professional/services/professional-service-utils.js");

    assert.deepEqual(searchProfessionalServices(null, "serviço"), []);
});
