import test from "node:test";
import assert from "node:assert/strict";
import {
    formatServicePriceInput,
    getServicePriceLabel,
    parseServicePriceInput,
} from "../../src/lib/service-pricing.js";

test("parseServicePriceInput converte reais em centavos sem ponto flutuante", () => {
    assert.deepEqual(parseServicePriceInput("150,00"), { valid: true, cents: 15000 });
    assert.deepEqual(parseServicePriceInput("150.5"), { valid: true, cents: 15050 });
    assert.deepEqual(parseServicePriceInput("0"), { valid: true, cents: 0 });
    assert.deepEqual(parseServicePriceInput("00012,3"), { valid: true, cents: 1230 });
});

test("parseServicePriceInput permite campo vazio para modalidades sem valor", () => {
    assert.deepEqual(parseServicePriceInput(""), { valid: true, cents: null });
    assert.deepEqual(parseServicePriceInput("   "), { valid: true, cents: null });
});

test("parseServicePriceInput rejeita valores ambíguos, negativos e acima do limite", () => {
    for (const value of ["-1", "1.234,56", "10,123", "100000000,00", "R$ 150,00", "abc"]) {
        assert.equal(parseServicePriceInput(value).valid, false, value);
    }
});

test("formatServicePriceInput restaura o valor salvo em centavos para edição", () => {
    assert.equal(formatServicePriceInput(15000), "150,00");
    assert.equal(formatServicePriceInput(5), "0,05");
    assert.equal(formatServicePriceInput(0), "0,00");
    assert.equal(formatServicePriceInput(null), "");
});

test("getServicePriceLabel apresenta as cinco modalidades corretamente", () => {
    assert.equal(getServicePriceLabel("fixed", 15000), "R$ 150,00");
    assert.equal(getServicePriceLabel("starting_at", 15000), "A partir de R$ 150,00");
    assert.equal(getServicePriceLabel("negotiable", null), "Preço a combinar");
    assert.equal(getServicePriceLabel("consultation", null), "Sob consulta");
    assert.equal(getServicePriceLabel("not_informed", null), "");
});

test("getServicePriceLabel não exibe valor numérico inválido", () => {
    assert.equal(getServicePriceLabel("fixed", null), "");
    assert.equal(getServicePriceLabel("starting_at", -1), "");
    assert.equal(getServicePriceLabel("invalid", 15000), "");
});
