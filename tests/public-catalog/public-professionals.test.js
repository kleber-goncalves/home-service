import test from "node:test";
import assert from "node:assert/strict";
import { selectPublicProfessionals } from "../../src/lib/public-professionals.js";

const firstId = "00000000-0000-4000-8000-000000000001";
const secondId = "00000000-0000-4000-8000-000000000002";
const demoId = "00000000-0000-4000-8000-000000000003";

function service({
    id,
    professionalId = firstId,
    professionalName = "Ana Silva",
    category = "Limpeza",
    city = { id: "city-1", name: "Capelinha", state: "MG" },
    professionalPhoto = null,
    isDemo = false,
    isPersisted = true,
} = {}) {
    return {
        id,
        professionalId,
        professionalName,
        category,
        cities: city ? [city] : [],
        cityLabel: city ? [city.name, city.state].filter(Boolean).join(" - ") : "Localidade não informada",
        professionalPhoto,
        isDemo,
        isPersisted,
    };
}

test("agrupa serviços do mesmo perfil e reúne categorias, cidades, foto e quantidade", () => {
    const services = [
        service({
            id: "service-1",
            professionalPhoto: { url: "/api/public-images?id=profile-1" },
        }),
        service({
            id: "service-2",
            category: "Jardinagem",
            city: { id: "city-2", name: "Turmalina", state: "MG" },
        }),
    ];

    const [professional] = selectPublicProfessionals(services);

    assert.equal(selectPublicProfessionals(services).length, 1);
    assert.equal(professional.id, firstId);
    assert.equal(professional.name, "Ana Silva");
    assert.deepEqual(professional.categories, ["Limpeza", "Jardinagem"]);
    assert.equal(professional.cityLabel, "Capelinha - MG +1 outra cidade");
    assert.equal(professional.serviceCount, 2);
    assert.equal(professional.photo.url, "/api/public-images?id=profile-1");
});

test("não mistura serviços demonstrativos, não persistidos ou perfis sem ID válido", () => {
    const services = [
        service({ id: "real-service" }),
        service({ id: "demo-service", professionalId: demoId, isDemo: true }),
        service({ id: "not-persisted", professionalId: secondId, isPersisted: false }),
        service({ id: "invalid-id", professionalId: "profile-invalid" }),
    ];

    const professionals = selectPublicProfessionals(services);

    assert.equal(professionals.length, 1);
    assert.equal(professionals[0].id, firstId);
});

test("permite excluir o perfil atual das recomendações", () => {
    const services = [
        service({ id: "service-ana", professionalId: firstId, professionalName: "Ana Silva" }),
        service({ id: "service-bruno", professionalId: secondId, professionalName: "Bruno Souza" }),
    ];

    const professionals = selectPublicProfessionals(services, { excludeProfessionalId: firstId });

    assert.deepEqual(professionals.map(item => item.id), [secondId]);
});

test("ordena os profissionais pela quantidade de serviços e depois pelo nome", () => {
    const services = [
        service({ id: "service-ana", professionalId: firstId, professionalName: "Ana Silva" }),
        service({ id: "service-bruno-1", professionalId: secondId, professionalName: "Bruno Souza" }),
        service({ id: "service-bruno-2", professionalId: secondId, professionalName: "Bruno Souza", category: "Pintura" }),
    ];

    const professionals = selectPublicProfessionals(services);

    assert.deepEqual(professionals.map(item => item.id), [secondId, firstId]);
});

test("retorna lista vazia quando o catálogo não possui serviços públicos", () => {
    assert.deepEqual(selectPublicProfessionals([]), []);
    assert.deepEqual(selectPublicProfessionals(null), []);
});
