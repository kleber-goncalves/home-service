import { z } from "zod";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/u;

const emailSchema = z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "O e-mail deve ter no máximo 254 caracteres.")
    .refine((value) => EMAIL_PATTERN.test(value), "Informe um e-mail válido.");

const fullNameSchema = z
    .string()
    .trim()
    .min(2, "Informe seu nome completo com pelo menos 2 caracteres.")
    .max(120, "O nome completo deve ter no máximo 120 caracteres.");

const publicNameSchema = z
    .string()
    .trim()
    .min(2, "Informe um nome público com pelo menos 2 caracteres.")
    .max(80, "O nome público deve ter no máximo 80 caracteres.");

const whatsappSchema = z.string().trim().refine((value) => {
    const digits = value.replace(/\D/gu, "");
    const hasLocalBrazilianNumber = digits.length === 10 || digits.length === 11;
    const hasCountryCode = digits.startsWith("55") && (digits.length === 12 || digits.length === 13);
    return hasLocalBrazilianNumber || hasCountryCode;
}, "Informe um WhatsApp brasileiro válido com DDD.");

const presentationSchema = z
    .string()
    .trim()
    .min(10, "A apresentação deve ter pelo menos 10 caracteres.")
    .max(500, "A apresentação deve ter no máximo 500 caracteres.");

const cityIdSchema = z
    .string()
    .trim()
    .min(1, "Pesquise e selecione sua cidade.");

const passwordSchema = z.string().superRefine((value, context) => {
    if (value.length === 0) {
        context.addIssue({ code: "custom", message: "Informe uma senha." });
        return;
    }

    const normalized = value.normalize("NFC");
    const characters = Array.from(normalized);

    if (characters.some((character) => {
        const point = character.codePointAt(0);
        return point >= 0xd800 && point <= 0xdfff;
    })) {
        context.addIssue({ code: "custom", message: "A senha contém Unicode inválido." });
    }

    if (characters.length < 15) {
        context.addIssue({ code: "custom", message: "Use pelo menos 15 caracteres." });
    }

    if (characters.length > 128) {
        context.addIssue({ code: "custom", message: "Use no máximo 128 caracteres." });
    }

    if (new TextEncoder().encode(normalized).byteLength > 512) {
        context.addIssue({ code: "custom", message: "A senha excede o limite de 512 bytes UTF-8." });
    }

    if (characters.some((character) => {
        const point = character.codePointAt(0);
        return point <= 0x1f || (point >= 0x7f && point <= 0x9f);
    })) {
        context.addIssue({ code: "custom", message: "A senha não pode conter caracteres de controle." });
    }
});

const passwordConfirmationSchema = z
    .string()
    .min(1, "Confirme sua senha.");

const loginPasswordSchema = z
    .string()
    .min(1, "Informe sua senha.");

const securityFields = {
    password: passwordSchema,
    passwordConfirmation: passwordConfirmationSchema,
};

const registrationFields = {
    fullName: fullNameSchema,
    publicName: publicNameSchema,
    email: emailSchema,
    whatsapp: whatsappSchema,
    presentation: presentationSchema,
    cityId: cityIdSchema,
    ...securityFields,
};

export const loginSchema = z.object({
    email: emailSchema,
    password: loginPasswordSchema,
});

export const registerPersonalSchema = z.object({
    fullName: fullNameSchema,
    publicName: publicNameSchema,
});

export const registerContactSchema = z.object({
    email: emailSchema,
    whatsapp: whatsappSchema,
    presentation: presentationSchema,
    cityId: cityIdSchema,
});

export const registerSecuritySchema = z
    .object(securityFields)
    .superRefine((values, context) => {
        if (values.password.normalize("NFC") !== values.passwordConfirmation.normalize("NFC")) {
            context.addIssue({
                code: "custom",
                path: ["passwordConfirmation"],
                message: "As senhas não coincidem.",
            });
        }
    });

export const registerSchema = z
    .object(registrationFields)
    .superRefine((values, context) => {
        if (values.password.normalize("NFC") !== values.passwordConfirmation.normalize("NFC")) {
            context.addIssue({
                code: "custom",
                path: ["passwordConfirmation"],
                message: "As senhas não coincidem.",
            });
        }
    });

export const registerStepSchemas = Object.freeze({
    1: registerPersonalSchema,
    2: registerContactSchema,
    3: registerSecuritySchema,
});

export const registerFieldSchemas = Object.freeze({
    fullName: fullNameSchema,
    publicName: publicNameSchema,
    email: emailSchema,
    whatsapp: whatsappSchema,
    presentation: presentationSchema,
    cityId: cityIdSchema,
    password: passwordSchema,
    passwordConfirmation: passwordConfirmationSchema,
});

export const loginFieldSchemas = Object.freeze({
    email: emailSchema,
    password: loginPasswordSchema,
});
