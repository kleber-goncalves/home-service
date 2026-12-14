import assert from "node:assert/strict";
import test from "node:test";
import {
    loginSchema,
    registerContactSchema,
    registerFieldSchemas,
    registerPersonalSchema,
    registerSchema,
    registerSecuritySchema,
} from "../../src/schemas/auth-schema.js";

const validSecurity = {
    password: "SenhaExtremamenteForte123!",
    passwordConfirmation: "SenhaExtremamenteForte123!",
};

const validRegistration = {
    fullName: "Alex Silva",
    publicName: "Alex Reformas",
    email: "ALEX@EXAMPLE.COM",
    whatsapp: "(33) 99999-9999",
    presentation: "Atuo com reformas residenciais e pequenos reparos.",
    cityId: "cidade-001",
    ...validSecurity,
};

test("login normaliza o e-mail e exige os dois campos", () => {
    const parsed = loginSchema.safeParse({
        email: "  USER@EXAMPLE.COM ",
        password: "senha-antiga",
    });

    assert.equal(parsed.success, true);
    assert.equal(parsed.data.email, "user@example.com");
    assert.equal(loginSchema.safeParse({ email: "", password: "" }).success, false);
});

test("login rejeita e-mail inválido sem impor a regra de criação de senha", () => {
    assert.equal(loginSchema.safeParse({ email: "sem-email", password: "123" }).success, false);
    assert.equal(loginSchema.safeParse({ email: "user@example.com", password: "123" }).success, true);
});

test("dados pessoais respeitam os limites do backend e removem espaços externos", () => {
    const parsed = registerPersonalSchema.safeParse({
        fullName: "  Alex Silva  ",
        publicName: " Alex Reformas ",
    });

    assert.equal(parsed.success, true);
    assert.equal(parsed.data.fullName, "Alex Silva");
    assert.equal(parsed.data.publicName, "Alex Reformas");
    assert.equal(registerPersonalSchema.safeParse({ fullName: "A", publicName: "AB" }).success, false);
    assert.equal(registerPersonalSchema.safeParse({ fullName: "A".repeat(121), publicName: "AB" }).success, false);
});

test("contato aceita telefone brasileiro com DDD e exige cidade selecionada", () => {
    assert.equal(registerContactSchema.safeParse({
        email: "user@example.com",
        whatsapp: "(33) 99999-9999",
        presentation: "Atuo com reformas residenciais.",
        cityId: "cidade-001",
    }).success, true);

    assert.equal(registerContactSchema.safeParse({
        email: "user@example.com",
        whatsapp: "9999-9999",
        presentation: "Atuo com reformas residenciais.",
        cityId: "",
    }).success, false);
});

test("telefone brasileiro com código do país também é aceito", () => {
    assert.equal(registerContactSchema.safeParse({
        email: "user@example.com",
        whatsapp: "+55 (33) 99999-9999",
        presentation: "Atuo com reformas residenciais.",
        cityId: "cidade-001",
    }).success, true);
});

test("o campo de cidade usa o mesmo schema de cadastro ao validar individualmente", () => {
    assert.equal(registerFieldSchemas.cityId.safeParse("cidade-001").success, true);
    assert.equal(registerFieldSchemas.cityId.safeParse("").success, false);
});

test("cadastro exige apresentação entre 10 e 500 caracteres", () => {
    assert.equal(registerContactSchema.safeParse({
        email: "user@example.com",
        whatsapp: "(33) 99999-9999",
        presentation: "curta",
        cityId: "cidade-001",
    }).success, false);
});

test("cadastro aplica a política de senha do gateway", () => {
    assert.equal(registerSecuritySchema.safeParse(validSecurity).success, true);
    assert.equal(registerSecuritySchema.safeParse({
        password: "curta",
        passwordConfirmation: "curta",
    }).success, false);
    assert.equal(registerSecuritySchema.safeParse({
        password: "Senha com controle\u0001 e muitos caracteres!",
        passwordConfirmation: "Senha com controle\u0001 e muitos caracteres!",
    }).success, false);
    assert.equal(registerSecuritySchema.safeParse({
        password: "A".repeat(129),
        passwordConfirmation: "A".repeat(129),
    }).success, false);
});

test("confirmação compara senhas após normalização NFC", () => {
    const decomposed = "SenhaCafe\u0301 muito forte 123!";
    const composed = "SenhaCafé muito forte 123!";

    assert.equal(registerSecuritySchema.safeParse({
        password: decomposed,
        passwordConfirmation: composed,
    }).success, true);
    assert.equal(registerSecuritySchema.safeParse({
        password: validSecurity.password,
        passwordConfirmation: "Outra senha extremamente forte 123!",
    }).success, false);
});

test("schema completo valida todos os dados usados no cadastro", () => {
    const parsed = registerSchema.safeParse(validRegistration);
    assert.equal(parsed.success, true);
    assert.equal(parsed.data.email, "alex@example.com");
    assert.equal(registerSchema.safeParse({ ...validRegistration, cityId: "" }).success, false);
});
