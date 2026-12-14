export const SERVICE_PRICE_MODE_OPTIONS = [
    { value: "fixed", label: "Preço fixo" },
    { value: "starting_at", label: "A partir de" },
    { value: "negotiable", label: "Preço a combinar" },
    { value: "consultation", label: "Sob consulta" },
    { value: "not_informed", label: "Não informar preço" },
];

export const SERVICE_PRICE_MAX_CENTS = 9_999_999_999;

const VALUE_PRICE_MODES = new Set(["fixed", "starting_at"]);
const VALID_PRICE_MODES = new Set(SERVICE_PRICE_MODE_OPTIONS.map((option) => option.value));
const BRL_FORMATTER = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
});

export function isServicePriceModeWithValue(priceMode) {
    return VALUE_PRICE_MODES.has(priceMode);
}

export function parseServicePriceInput(value) {
    const normalized = String(value ?? "").trim();
    if (!normalized) return { valid: true, cents: null };

    // O campo usa vírgula decimal no padrão brasileiro. Ponto também é aceito,
    // mas separadores de milhar não são aceitos para evitar interpretações ambíguas.
    if (!/^\d{1,8}(?:[,.]\d{1,2})?$/.test(normalized)) {
        return {
            valid: false,
            cents: null,
            message: "Informe um valor válido, com até duas casas decimais. Ex.: 150,00.",
        };
    }

    const [wholePart, fractionPart = ""] = normalized.replace(",", ".").split(".");
    const cents = Number(wholePart) * 100 + Number(fractionPart.padEnd(2, "0"));

    if (!Number.isSafeInteger(cents) || cents < 0 || cents > SERVICE_PRICE_MAX_CENTS) {
        return {
            valid: false,
            cents: null,
            message: "O valor deve estar entre R$ 0,00 e R$ 99.999.999,99.",
        };
    }

    return { valid: true, cents };
}

export function formatServicePriceInput(priceCents) {
    if (!Number.isSafeInteger(priceCents) || priceCents < 0 || priceCents > SERVICE_PRICE_MAX_CENTS) {
        return "";
    }

    const whole = Math.floor(priceCents / 100);
    const fraction = String(priceCents % 100).padStart(2, "0");
    return String(whole) + "," + fraction;
}

export function getServicePriceLabel(priceMode, priceCents) {
    if (!VALID_PRICE_MODES.has(priceMode)) return "";

    if (priceMode === "fixed" || priceMode === "starting_at") {
        if (!Number.isSafeInteger(priceCents)
            || priceCents < 0
            || priceCents > SERVICE_PRICE_MAX_CENTS) return "";

        const amount = BRL_FORMATTER.format(priceCents / 100);
        return priceMode === "starting_at" ? "A partir de " + amount : amount;
    }

    if (priceMode === "negotiable") return "Preço a combinar";
    if (priceMode === "consultation") return "Sob consulta";
    return "";
}
