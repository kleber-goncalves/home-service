import assert from "node:assert/strict";
import test from "node:test";
import { getPasswordStrength } from "../../src/lib/password-strength.js";

test("senha vazia não recebe nível de força", () => {
    assert.deepEqual(getPasswordStrength(""), { level: 0, label: "Não informada" });
});

test("senha abaixo do mínimo da aplicação permanece fraca", () => {
    assert.deepEqual(getPasswordStrength("Abc123!"), { level: 0, label: "Muito fraca" });
});

test("senha com 15 caracteres e pouca variedade recebe avaliação intermediária", () => {
    assert.deepEqual(getPasswordStrength("morangoverdeazul"), { level: 2, label: "Razoável" });
});

test("comprimento e diversidade elevam a estimativa de força", () => {
    const result = getPasswordStrength("M0rango-verde!2026");
    assert.equal(result.level, 3);
    assert.equal(result.label, "Boa");
});

test("senha longa com quatro grupos de caracteres pode atingir o nível forte", () => {
    const result = getPasswordStrength("Qm7!vR2#kP9@tX4$wB6&nC8");
    assert.deepEqual(result, { level: 4, label: "Forte" });
});

test("sequências previsíveis e repetições reduzem a estimativa", () => {
    const predictable = getPasswordStrength("abcdeFGHIJKL123!");
    const lessPredictable = getPasswordStrength("vaporizaolindoX7!");
    assert.ok(predictable.level < lessPredictable.level);
});
