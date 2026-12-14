import assert from "node:assert/strict";
import test from "node:test";
import { formatBrazilianPhone, formatBrazilianPhoneInput } from "../../src/lib/phone-mask.js";

test("formata celular brasileiro enquanto o usuário digita", () => {
    assert.equal(formatBrazilianPhone("33999999999"), "(33) 99999-9999");
    assert.equal(formatBrazilianPhone("33999"), "(33) 999");
});

test("formata telefone fixo com quatro dígitos antes do hífen", () => {
    assert.equal(formatBrazilianPhone("3333333333"), "(33) 3333-3333");
});

test("preserva o DDI brasileiro quando informado explicitamente ou colado", () => {
    assert.equal(formatBrazilianPhone("+55 33 99999 9999"), "+55 (33) 99999-9999");
    assert.equal(formatBrazilianPhone("5533999999999"), "+55 (33) 99999-9999");
});

test("limita o número a onze dígitos nacionais", () => {
    assert.equal(formatBrazilianPhone("339999999999999"), "(33) 99999-9999");
});

test("preserva a posição do cursor pela quantidade de dígitos antes dele", () => {
    const result = formatBrazilianPhoneInput("33999999999", 4);

    assert.equal(result.value, "(33) 99999-9999");
    assert.equal(result.selectionStart, 8);
});

test("aceita valor vazio e telefone parcial sem produzir texto extra", () => {
    assert.equal(formatBrazilianPhone(""), "");
    assert.equal(formatBrazilianPhone("3"), "(3");
    assert.equal(formatBrazilianPhone("+55"), "+55");
});
