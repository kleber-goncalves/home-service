import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
    buildServiceQuoteMessage,
    createServiceQuoteWhatsappUrl,
    getServiceQuoteCities,
    normalizeWhatsappPhone,
    validateServiceQuote,
} from "../../src/lib/service-quote.js";

const cities = [
    { id: "city-uberaba", name: "Uberaba", state: "MG" },
    { id: "city-uberlandia", name: "Uberlândia", state: "MG" },
];

const service = {
    id: "service-123",
    title: "Instalação de chuveiro elétrico",
    professionalName: "Kleber Serviços",
};

test("normaliza WhatsApp brasileiro e rejeita números inválidos", () => {
    assert.equal(normalizeWhatsappPhone("(34) 99999-0001"), "");
    assert.equal(normalizeWhatsappPhone("+55 (34) 99999-0001"), "5534999990001");
    assert.equal(normalizeWhatsappPhone("5534999990001"), "5534999990001");
    assert.equal(normalizeWhatsappPhone("553499990001"), "553499990001");
    assert.equal(normalizeWhatsappPhone("123"), "");
    assert.equal(normalizeWhatsappPhone(""), "");
});

test("obtém cidades do serviço e elimina relações duplicadas ou incompletas", () => {
    const result = getServiceQuoteCities({
        cities: [cities[0], cities[0], { id: "city-invalid", name: "", state: "MG" }, cities[1]],
    });

    assert.deepEqual(result, [
        { id: "city-uberaba", name: "Uberaba", state: "MG", label: "Uberaba - MG" },
        { id: "city-uberlandia", name: "Uberlândia", state: "MG", label: "Uberlândia - MG" },
    ]);
});

test("valida cidade obrigatória e descrição mínima", () => {
    assert.equal(validateServiceQuote({ cityId: "", cities, description: "Preciso instalar chuveiro." }).field, "city");
    assert.equal(validateServiceQuote({ cityId: "unknown", cities, description: "Preciso instalar chuveiro." }).valid, false);
    assert.equal(validateServiceQuote({ cityId: cities[0].id, cities, description: "curto" }).field, "description");

    const valid = validateServiceQuote({
        cityId: cities[0].id,
        cities,
        neighborhood: "Centro",
        description: "Preciso instalar um chuveiro novo.",
    });

    assert.equal(valid.valid, true);
    assert.equal(valid.city.label, "Uberaba - MG");
});

test("valida limites de bairro e descrição", () => {
    assert.equal(validateServiceQuote({
        cityId: cities[0].id,
        cities,
        neighborhood: "B".repeat(81),
        description: "Descrição suficientemente longa.",
    }).field, "neighborhood");

    assert.equal(validateServiceQuote({
        cityId: cities[0].id,
        cities,
        description: "D".repeat(601),
    }).field, "description");

    assert.equal(validateServiceQuote({
        cityId: cities[0].id,
        cities,
        description: "D".repeat(600),
    }).valid, true);
});

test("impede solicitação sem cidade de atendimento cadastrada", () => {
    const result = validateServiceQuote({
        cityId: "",
        cities: [],
        description: "Preciso de uma instalação elétrica.",
    });

    assert.equal(result.valid, false);
    assert.equal(result.field, "city");
});

test("monta mensagem com dados do serviço e omite campos opcionais vazios", () => {
    const message = buildServiceQuoteMessage({
        service,
        city: cities[0],
        description: "Preciso instalar um chuveiro novo.",
        serviceUrl: "https://conecta-local.example/servicos/service-123",
    });

    assert.match(message, /Serviço: Instalação de chuveiro elétrico/);
    assert.match(message, /Profissional: Kleber Serviços/);
    assert.match(message, /Cidade: Uberaba - MG/);
    assert.match(message, /Descrição:\nPreciso instalar um chuveiro novo\./);
    assert.match(message, /Link do serviço: https:\/\/conecta-local\.example\/servicos\/service-123/);
    assert.doesNotMatch(message, /Bairro\/região:/);
    assert.doesNotMatch(message, /Prazo desejado:/);
    assert.doesNotMatch(message, /Preço anunciado:/);
});

test("inclui bairro, prazo e preço quando informados", () => {
    const message = buildServiceQuoteMessage({
        service,
        city: cities[1],
        neighborhood: "Santa Mônica",
        timeframe: "days",
        description: "Preciso revisar a instalação existente.",
        priceLabel: "A partir de R$ 120,00",
    });

    assert.match(message, /Bairro\/região: Santa Mônica/);
    assert.match(message, /Prazo desejado: Nos próximos dias/);
    assert.match(message, /Preço anunciado: A partir de R\$ 120,00/);
    assert.match(message, /Cidade: Uberlândia - MG/);
});

test("não aceita serviço, cidade ou descrição ausentes ao montar a mensagem", () => {
    assert.throws(() => buildServiceQuoteMessage({ city: cities[0], description: "Descrição válida." }), TypeError);
    assert.throws(() => buildServiceQuoteMessage({ service, description: "Descrição válida." }), TypeError);
    assert.throws(() => buildServiceQuoteMessage({ service, city: cities[0], description: "curto" }), TypeError);
});

test("gera link wa.me com texto codificado e não gera link para telefone inválido", () => {
    const message = "Olá! Preciso de ajuda.\nCidade: Uberaba - MG.";
    const url = createServiceQuoteWhatsappUrl("+55 (34) 99999-0001", message);

    assert.ok(url);
    const parsed = new URL(url);
    assert.equal(parsed.origin, "https://wa.me");
    assert.equal(parsed.pathname, "/5534999990001");
    assert.equal(parsed.searchParams.get("text"), message);
    assert.equal(createServiceQuoteWhatsappUrl("123", message), null);
    assert.equal(createServiceQuoteWhatsappUrl("5534999990001", " "), null);
});

test("interface oferece revisão editável e não persiste nem transmite dados à plataforma", async () => {
    const componentSource = await readFile(new URL("../../src/components/public/service-quote-dialog.jsx", import.meta.url), "utf8");
    const pageSource = await readFile(new URL("../../src/pages/ServiceDetailPage.jsx", import.meta.url), "utf8");

    assert.match(componentSource, /Revise sua mensagem/);
    assert.match(componentSource, /value=\{message\}/);
    assert.match(componentSource, /setMessage\(event\.target\.value\)/);
    assert.match(componentSource, /target="_blank"/);
    assert.match(componentSource, /não salva a solicitação/i);
    assert.doesNotMatch(componentSource, /localStorage|sessionStorage|appRequest|fetch\(/);
    assert.match(pageSource, /ServiceQuoteDialog/);
});
