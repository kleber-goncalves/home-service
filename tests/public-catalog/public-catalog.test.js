import test from "node:test";
import assert from "node:assert/strict";
import { createDemoCategories, createDemoServices, filterPublicServices, getPublicServiceSuggestions, mapPublicProfessional, mapPublicProfessionalServices, mapPublicService } from "../../src/lib/public-catalog.js";
import { selectHomeFeaturedServices } from "../../src/lib/home-featured-services.js";

const imageIds = {
    first: "00000000-0000-4000-8000-000000000001",
    second: "00000000-0000-4000-8000-000000000002",
    third: "00000000-0000-4000-8000-000000000003",
    removed: "00000000-0000-4000-8000-000000000004",
    invalid: "not-a-valid-image-id",
};
const driveImage = (id, order, status = "active") => ({
    id,
    order,
    mimeType: "image/jpeg",
    sizeBytes: 2048,
    status,
    url: `https://drive.google.com/uc?export=view&id=${id}`,
});

function createService({
    id,
    categoryId,
    category,
    title,
    description = "",
    professional = "Profissional de teste",
    cities = [],
}) {
    return mapPublicService({
        id,
        categoryId,
        category,
        title,
        description,
        professional,
        cities,
    });
}

test("mapPublicService preserva modalidades e valores públicos de preço válidos", () => {
    const cases = [
        { priceMode: "fixed", priceCents: 15000 },
        { priceMode: "starting_at", priceCents: 8990 },
        { priceMode: "negotiable", priceCents: null },
        { priceMode: "consultation", priceCents: null },
        { priceMode: "not_informed", priceCents: null },
    ];

    for (const pricing of cases) {
        const service = mapPublicService({
            id: "service-price",
            ...pricing,
        });
        assert.equal(service.priceMode, pricing.priceMode);
        assert.equal(service.priceCents, pricing.priceCents);
    }
});

test("mapPublicService não expõe valor numérico inválido nem modalidade desconhecida", () => {
    const missingAmount = mapPublicService({
        id: "service-price-missing",
        priceMode: "fixed",
        priceCents: null,
    });
    const stringAmount = mapPublicService({
        id: "service-price-string",
        priceMode: "starting_at",
        priceCents: "15000",
    });
    const invalidMode = mapPublicService({
        id: "service-price-mode",
        priceMode: "hourly",
        priceCents: 15000,
    });

    assert.deepEqual(
        [missingAmount, stringAmount, invalidMode].map((service) => [service.priceMode, service.priceCents]),
        [
            ["not_informed", null],
            ["not_informed", null],
            ["not_informed", null],
        ],
    );
});

test("preserva as imagens públicas ativas e ordena pela posição de exibição", () => {
    const service = mapPublicService({
        id: "service-1",
        categoryId: "category-1",
        category: "Elétrica",
        title: "Instalação elétrica",
        description: "Instalações residenciais.",
        professional: "Profissional de teste",
        cityIds: ["city-1"],
        cities: [{ id: "city-1", name: "Capelinha", state: "MG" }],
        images: [driveImage(imageIds.third, 3), driveImage(imageIds.first, 1), driveImage(imageIds.second, 2)],
    });

    assert.equal(service.categoryId, "category-1");
    assert.equal(service.images.length, 3);
    assert.deepEqual(service.images.map((image) => image.order), [1, 2, 3]);
    assert.equal(service.cityLabel, "Capelinha - MG");
    assert.equal(service.isPersisted, true);
});

test("ignora imagens removidas ou com identificador inválido e usa a rota interna de entrega", () => {
    const service = mapPublicService({
        id: "service-2",
        images: [
            driveImage(imageIds.first, 1),
            driveImage(imageIds.removed, 2, "removed"),
            driveImage(imageIds.invalid, 3),
        ],
    });

    assert.equal(service.images.length, 1);
    assert.equal(service.images[0].id, imageIds.first);
    assert.equal(service.images[0].url, "/api/public-images?id=" + imageIds.first);
});

test("filtra por categoria, cidade e texto usando todos os municípios atendidos", () => {
    const services = [
        createService({
            id: "service-1",
            categoryId: "category-electric",
            category: "Elétrica",
            title: "Instalação de tomadas",
            description: "Manutenção residencial.",
            professional: "Carlos",
            cities: [
                { id: "city-1", name: "Capelinha", state: "MG" },
                { id: "city-2", name: "Turmalina", state: "MG" },
            ],
        }),
        createService({
            id: "service-2",
            categoryId: "category-cleaning",
            category: "Limpeza",
            title: "Limpeza residencial",
            description: "Limpeza de casas.",
            professional: "Ana",
            cities: [{ id: "city-3", name: "Itamarandiba", state: "MG" }],
        }),
    ];

    assert.deepEqual(filterPublicServices(services, { categoryId: "category-electric" }).map((item) => item.id), ["service-1"]);
    assert.deepEqual(filterPublicServices(services, { city: "turmalina" }).map((item) => item.id), ["service-1"]);
    assert.deepEqual(filterPublicServices(services, { city: "Capelinha - MG" }).map((item) => item.id), ["service-1"]);
    assert.deepEqual(filterPublicServices(services, { city: "turmalina - mg", query: "carlos" }).map((item) => item.id), ["service-1"]);
    assert.deepEqual(filterPublicServices(services, { query: "carlos" }).map((item) => item.id), ["service-1"]);
    assert.deepEqual(filterPublicServices(services, { query: "limpeza" }).map((item) => item.id), ["service-2"]);
});

test("expande sinônimos de limpeza para encontrar serviços da categoria Limpeza", () => {
    const services = [
        createService({
            id: "cleaning",
            categoryId: "category-cleaning",
            category: "Limpeza",
            title: "Limpeza residencial",
            description: "Serviços de limpeza para o lar.",
        }),
        createService({
            id: "electric",
            categoryId: "category-electric",
            category: "Elétrica",
            title: "Instalações elétricas",
            description: "Manutenção e instalações.",
        }),
    ];

    for (const query of ["limpar", "limpeza", "faxina", "faxineira", "diarista", "higienizar"]) {
        assert.deepEqual(
            filterPublicServices(services, { query }).map((service) => service.id),
            ["cleaning"],
            `A busca "${query}" deve encontrar o serviço de limpeza.`,
        );
    }
});

test("reconhece termos comuns nas demais categorias de serviço", () => {
    const services = [
        createService({
            id: "electric",
            categoryId: "category-electric",
            category: "Elétrica",
            title: "Instalações elétricas",
        }),
        createService({
            id: "plumbing",
            categoryId: "category-plumbing",
            category: "Hidráulica",
            title: "Reparos hidráulicos",
        }),
        createService({
            id: "painting",
            categoryId: "category-painting",
            category: "Pintura",
            title: "Pintura de ambientes",
        }),
        createService({
            id: "gardening",
            categoryId: "category-gardening",
            category: "Jardinagem",
            title: "Cuidados com jardins",
        }),
        createService({
            id: "renovation",
            categoryId: "category-renovation",
            category: "Reformas",
            title: "Pequenas reformas",
        }),
    ];

    const cases = [
        ["eletricista", "electric"],
        ["vazamento", "plumbing"],
        ["pintar", "painting"],
        ["jardineiro", "gardening"],
        ["pedreiro", "renovation"],
    ];

    for (const [query, expectedId] of cases) {
        assert.deepEqual(
            filterPublicServices(services, { query }).map((service) => service.id),
            [expectedId],
            `A busca "${query}" deve encontrar a categoria relacionada.`,
        );
    }
});

test("aceita prefixos e pequenos erros de digitação sem perder a categoria relacionada", () => {
    const services = [
        createService({
            id: "cleaning",
            categoryId: "category-cleaning",
            category: "Limpeza",
            title: "Limpeza residencial",
            description: "Serviços de limpeza para o lar.",
        }),
    ];

    assert.deepEqual(filterPublicServices(services, { query: "limp" }).map((service) => service.id), ["cleaning"]);
    assert.deepEqual(filterPublicServices(services, { query: "limpr" }).map((service) => service.id), ["cleaning"]);
});

test("prioriza correspondências em título e categoria sobre menções na descrição", () => {
    const services = [
        createService({
            id: "description-match",
            categoryId: "category-other",
            category: "Outros",
            title: "Atendimento residencial",
            description: "Também oferecemos apoio de limpeza sob demanda.",
        }),
        createService({
            id: "title-match",
            categoryId: "category-cleaning",
            category: "Limpeza",
            title: "Limpeza residencial",
            description: "Serviços para o lar.",
        }),
    ];

    assert.deepEqual(
        filterPublicServices(services, { query: "limpar" }).map((service) => service.id),
        ["title-match", "description-match"],
    );
});

test("combina termos em ordem diferente e mantém os filtros explícitos", () => {
    const services = [
        createService({
            id: "cleaning",
            categoryId: "category-cleaning",
            category: "Limpeza",
            title: "Limpeza residencial",
            description: "Serviços para o lar.",
            cities: [{ id: "city-1", name: "Capelinha", state: "MG" }],
        }),
        createService({
            id: "electric",
            categoryId: "category-electric",
            category: "Elétrica",
            title: "Instalação elétrica residencial",
            description: "Serviços para casas.",
            cities: [{ id: "city-1", name: "Capelinha", state: "MG" }],
        }),
    ];

    assert.deepEqual(
        filterPublicServices(services, { query: "residencial limpar" }).map((service) => service.id),
        ["cleaning"],
    );
    assert.deepEqual(
        filterPublicServices(services, {
            query: "limpar",
            categoryId: "category-cleaning",
            city: "Capelinha - MG",
        }).map((service) => service.id),
        ["cleaning"],
    );
    assert.deepEqual(
        filterPublicServices(services, {
            query: "limpar",
            categoryId: "category-electric",
        }),
        [],
    );
});

test("não retorna resultados para consultas sem termos úteis ou sem correspondência", () => {
    const services = [
        createService({
            id: "cleaning",
            categoryId: "category-cleaning",
            category: "Limpeza",
            title: "Limpeza residencial",
        }),
    ];

    assert.deepEqual(filterPublicServices(services, { query: "de para uma" }), []);
    assert.deepEqual(filterPublicServices(services, { query: "biologia molecular" }), []);
});

test("mantém exemplos fictícios junto aos serviços cadastrados e os associa às categorias ativas", () => {
    const categories = [
        { id: "category-cleaning", name: "Limpeza" },
        { id: "category-electric", name: "Elétrica" },
    ];
    const demoServices = createDemoServices(categories);

    assert.ok(demoServices.length > 0);
    assert.ok(demoServices.every((service) => service.isDemo === true && service.isPersisted === false));
    assert.ok(demoServices.some((service) => service.categoryId === "category-cleaning"));
    assert.ok(demoServices.some((service) => service.categoryId === "category-electric"));
    assert.ok(demoServices.every((service) => service.whatsapp === ""));
    assert.ok(demoServices.every((service) => service.cities.length === 0));
    assert.ok(demoServices.every((service) => service.images[0].url.startsWith("https://")));
});

test("cria categorias locais de demonstração quando o catálogo remoto não está disponível", () => {
    const demoCategories = createDemoCategories();

    assert.ok(demoCategories.length > 0);
    assert.ok(demoCategories.every((category) => category.isDemo === true));
    assert.ok(demoCategories.every((category) => category.id.startsWith("demo-category-")));
});

test("mantém exemplos na busca textual e por categoria, mas nunca os associa a uma cidade real", () => {
    const demoServices = createDemoServices([
        { id: "category-cleaning", name: "Limpeza" },
        { id: "category-electric", name: "Elétrica" },
    ]);
    const cleaningDemo = demoServices.find((service) => service.category === "Limpeza");

    assert.ok(cleaningDemo);
    assert.deepEqual(
        filterPublicServices(demoServices, { categoryId: "category-cleaning" }).map((service) => service.id),
        [cleaningDemo.id],
    );
    assert.deepEqual(
        filterPublicServices(demoServices, { query: "limpeza residencial" }).map((service) => service.id),
        [cleaningDemo.id],
    );
    assert.deepEqual(
        filterPublicServices(demoServices, { query: "limpar" }).map((service) => service.id),
        [cleaningDemo.id],
    );
    assert.deepEqual(
        filterPublicServices(demoServices, { city: "Capelinha - MG" }),
        [],
    );
});


test("mapPublicService preserva o UUID público do profissional e ignora identificadores inválidos", () => {
    const valid = mapPublicService({
        id: "service-profile",
        professionalId: "00000000-0000-4000-8000-0000000000a1",
        professional: "Equipe de teste",
    });
    const invalid = mapPublicService({
        id: "service-profile-invalid",
        professionalId: "id-interno-forjado",
    });

    assert.equal(valid.professionalId, "00000000-0000-4000-8000-0000000000a1");
    assert.equal(invalid.professionalId, "");
});

test("mapPublicService converte a foto pública do profissional para o gateway interno", () => {
    const service = mapPublicService({
        id: "service-with-professional-photo",
        professionalId: "00000000-0000-4000-8000-0000000000a1",
        professional: "Equipe de teste",
        professionalPhoto: driveImage(imageIds.first, 1),
    });
    const withoutPhoto = mapPublicService({
        id: "service-without-professional-photo",
        professionalPhoto: driveImage(imageIds.removed, 1, "removed"),
    });
    const invalidPhoto = mapPublicService({
        id: "service-invalid-professional-photo",
        professionalPhoto: {
            ...driveImage(imageIds.invalid, 1),
            mimeType: "image/svg+xml",
        },
    });

    assert.deepEqual(service.professionalPhoto, {
        id: imageIds.first,
        order: 1,
        mimeType: "image/jpeg",
        sizeBytes: 2048,
        url: "/api/public-images?id=" + imageIds.first,
    });
    assert.equal(withoutPhoto.professionalPhoto, null);
    assert.equal(invalidPhoto.professionalPhoto, null);
});

test("mapPublicProfessional retorna apenas campos públicos e converte foto para o gateway interno", () => {
    const professional = mapPublicProfessional({
        id: "00000000-0000-4000-8000-0000000000a1",
        serviceDisplayMode: "all",
        name: "Equipe de teste",
        presentation: "Apresentação pública do profissional.",
        neighborhoods: "Centro e região norte",
        whatsapp: "5534999990001",
        city: { name: "Uberaba", state: "MG" },
        photo: {
            id: imageIds.first,
            order: 1,
            mimeType: "image/jpeg",
            sizeBytes: 2048,
            status: "active",
        },
        email: "nao-deve-ser-exposto@example.test",
        fullName: "Nome privado",
    });

    assert.deepEqual(professional, {
        id: "00000000-0000-4000-8000-0000000000a1",
        serviceDisplayMode: "all",
        name: "Equipe de teste",
        presentation: "Apresentação pública do profissional.",
        neighborhoods: "Centro e região norte",
        whatsapp: "5534999990001",
        city: { name: "Uberaba", state: "MG" },
        photo: {
            id: imageIds.first,
            order: 1,
            mimeType: "image/jpeg",
            sizeBytes: 2048,
            url: "/api/public-images?id=" + imageIds.first,
        },
    });
    assert.equal(Object.hasOwn(professional, "email"), false);
    assert.equal(Object.hasOwn(professional, "fullName"), false);
});

test("mapPublicProfessionalServices aplica a foto pública já mapeada aos cards do perfil", () => {
    const professional = mapPublicProfessional({
        id: "00000000-0000-4000-8000-0000000000a1",
        name: "Equipe de teste",
        photo: {
            id: imageIds.first,
            order: 1,
            mimeType: "image/jpeg",
            sizeBytes: 2048,
            status: "active",
        },
    });
    const services = mapPublicProfessionalServices([
        { id: "service-profile-a", professional: "Equipe de teste" },
        { id: "service-profile-b", professional: "Equipe de teste" },
    ], professional);
    const withoutPhoto = mapPublicProfessional({
        id: "00000000-0000-4000-8000-0000000000a1",
        name: "Equipe sem foto",
    });
    const servicesWithoutPhoto = mapPublicProfessionalServices([
        { id: "service-profile-c", professional: "Equipe sem foto" },
    ], withoutPhoto);

    assert.equal(services.length, 2);
    assert.equal(services.every((service) => service.professionalPhoto?.id === imageIds.first), true);
    assert.equal(servicesWithoutPhoto[0].professionalPhoto, null);
});

test("mapPublicProfessional reconhece o modo featured e mantém all como padrão seguro", () => {
    const id = "00000000-0000-4000-8000-0000000000a1";
    assert.equal(mapPublicProfessional({ id, serviceDisplayMode: "featured" }).serviceDisplayMode, "featured");
    assert.equal(mapPublicProfessional({ id, serviceDisplayMode: "unknown" }).serviceDisplayMode, "all");
    assert.equal(mapPublicProfessional({ id }).serviceDisplayMode, "all");
});

test("mapPublicProfessional retorna null para dados ou UUID inválidos", () => {
    assert.equal(mapPublicProfessional(null), null);
    assert.equal(mapPublicProfessional({ id: "not-a-uuid", name: "Perfil inválido" }), null);
});


test("a Home seleciona no máximo três serviços reais quando a planilha está acessível", () => {
    const realServices = [
        { id: "real-1", isDemo: false },
        { id: "real-2", isDemo: false },
        { id: "real-3", isDemo: false },
        { id: "real-4", isDemo: false },
    ];
    const demoServices = [
        { id: "demo-1", isDemo: true },
        { id: "demo-2", isDemo: true },
        { id: "demo-3", isDemo: true },
    ];

    const selected = selectHomeFeaturedServices({
        hasSpreadsheetAccess: true,
        realServices,
        demoServices,
    });

    assert.deepEqual(selected.map((service) => service.id), ["real-1", "real-2", "real-3"]);
    assert.ok(selected.every((service) => service.isDemo === false));
});

test("a Home usa somente três exemplos fictícios quando a planilha não está acessível", () => {
    const realServices = [
        { id: "real-1", isDemo: false },
        { id: "real-2", isDemo: false },
    ];
    const demoServices = [
        { id: "demo-1", isDemo: true },
        { id: "demo-2", isDemo: true },
        { id: "demo-3", isDemo: true },
        { id: "demo-4", isDemo: true },
    ];

    const selected = selectHomeFeaturedServices({
        hasSpreadsheetAccess: false,
        realServices,
        demoServices,
    });

    assert.deepEqual(selected.map((service) => service.id), ["demo-1", "demo-2", "demo-3"]);
    assert.ok(selected.every((service) => service.isDemo === true));
});

test("a Home não completa com exemplos quando a planilha retorna menos de três serviços", () => {
    const selected = selectHomeFeaturedServices({
        hasSpreadsheetAccess: true,
        realServices: [{ id: "real-1", isDemo: false }],
        demoServices: [
            { id: "demo-1", isDemo: true },
            { id: "demo-2", isDemo: true },
            { id: "demo-3", isDemo: true },
        ],
    });

    assert.deepEqual(selected.map((service) => service.id), ["real-1"]);
});

test("a Home mantém a grade vazia quando a origem escolhida não tem serviços", () => {
    assert.deepEqual(selectHomeFeaturedServices({
        hasSpreadsheetAccess: true,
        realServices: [],
        demoServices: [{ id: "demo-1", isDemo: true }],
    }), []);

    assert.deepEqual(selectHomeFeaturedServices({
        hasSpreadsheetAccess: false,
        realServices: [{ id: "real-1", isDemo: false }],
        demoServices: [],
    }), []);
});


test("gera até cinco sugestões usando a mesma ordenação por relevância do catálogo", () => {
    const services = Array.from({ length: 7 }, (_, index) => createService({
        id: `cleaning-${index}`,
        categoryId: "category-cleaning",
        category: "Limpeza",
        title: `Limpeza residencial ${index + 1}`,
        description: "Serviços de limpeza para o lar.",
    }));

    const suggestions = getPublicServiceSuggestions(services, "limpeza");
    assert.equal(suggestions.length, 5);
    assert.deepEqual(
        suggestions.map((service) => service.id),
        filterPublicServices(services, { query: "limpeza" }).slice(0, 5).map((service) => service.id),
    );
    assert.equal(getPublicServiceSuggestions(services, "li").length, 0);
    assert.equal(getPublicServiceSuggestions(services, "limpeza", { limit: 3 }).length, 3);
});

test("aplica cidade e categoria às sugestões e preserva exemplos como exemplos", () => {
    const services = [
        createService({
            id: "cleaning-capelinha",
            categoryId: "category-cleaning",
            category: "Limpeza",
            title: "Limpeza residencial",
            cities: [{ id: "city-1", name: "Capelinha", state: "MG" }],
        }),
        createService({
            id: "cleaning-ita",
            categoryId: "category-cleaning",
            category: "Limpeza",
            title: "Limpeza comercial",
            cities: [{ id: "city-2", name: "Itamarandiba", state: "MG" }],
        }),
    ];

    assert.deepEqual(
        getPublicServiceSuggestions(services, "limpeza", {
            categoryId: "category-cleaning",
            city: "Capelinha - MG",
        }).map((service) => service.id),
        ["cleaning-capelinha"],
    );

    const demoServices = createDemoServices([{ id: "category-cleaning", name: "Limpeza" }]);
    const demoSuggestions = getPublicServiceSuggestions(demoServices, "limpar");
    assert.ok(demoSuggestions.length > 0);
    assert.ok(demoSuggestions.every((service) => service.isDemo === true));
});
