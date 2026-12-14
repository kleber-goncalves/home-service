function countDigits(value) {
    return String(value ?? "").replace(/\D/gu, "").length;
}

function getPositionAfterDigit(value, digitCount) {
    if (digitCount <= 0) {
        const firstDigit = value.search(/\d/u);
        return firstDigit < 0 ? value.length : firstDigit;
    }

    let found = 0;
    for (let index = 0; index < value.length; index += 1) {
        if (/\d/u.test(value[index])) {
            found += 1;
            if (found === digitCount) return index + 1;
        }
    }

    return value.length;
}

export function formatBrazilianPhone(value) {
    const rawValue = String(value ?? "");
    let digits = rawValue.replace(/\D/gu, "");

    const hasExplicitCountryCode = /^\s*\+55/u.test(rawValue);
    const hasImplicitCountryCode = digits.startsWith("55") && digits.length > 11;
    const hasCountryCode = digits.startsWith("55") && (hasExplicitCountryCode || hasImplicitCountryCode);
    const prefix = hasCountryCode ? "+55 " : "";

    if (hasCountryCode) digits = digits.slice(2);
    digits = digits.slice(0, 11);

    if (!digits) return prefix.trimEnd();

    if (digits.length <= 2) {
        return prefix + "(" + digits + (digits.length === 2 ? ")" : "");
    }

    const ddd = digits.slice(0, 2);
    const subscriber = digits.slice(2);
    const formattedPrefix = prefix + "(" + ddd + ") ";

    if (subscriber.startsWith("9")) {
        const firstPart = subscriber.slice(0, 5);
        const secondPart = subscriber.slice(5, 9);
        return formattedPrefix + firstPart + (secondPart ? "-" + secondPart : "");
    }

    const firstPart = subscriber.slice(0, 4);
    const secondPart = subscriber.slice(4, 8);
    return formattedPrefix + firstPart + (secondPart ? "-" + secondPart : "");
}

export function formatBrazilianPhoneInput(value, selectionStart = String(value ?? "").length) {
    const rawValue = String(value ?? "");
    const safeSelectionStart = Number.isInteger(selectionStart)
        ? Math.max(0, Math.min(selectionStart, rawValue.length))
        : rawValue.length;
    const digitsBeforeCaret = countDigits(rawValue.slice(0, safeSelectionStart));
    const formattedValue = formatBrazilianPhone(rawValue);

    return {
        value: formattedValue,
        selectionStart: getPositionAfterDigit(formattedValue, digitsBeforeCaret),
    };
}
