const PREDICTABLE_PATTERNS = [
    /0123|1234|2345|3456|4567|5678|6789/u,
    /abcd|bcde|cdef|defg|efgh/u,
    /qwerty|asdfgh|zxcvbn/u,
];

export function getPasswordStrength(password) {
    if (typeof password !== "string" || password.length === 0) {
        return { level: 0, label: "Não informada" };
    }

    const normalized = password.normalize("NFC");
    const length = [...normalized].length;
    const characterGroups = [
        /\p{Ll}/u.test(normalized),
        /\p{Lu}/u.test(normalized),
        /\p{N}/u.test(normalized),
        /[^\p{L}\p{N}\s]/u.test(normalized),
    ].filter(Boolean).length;

    let level = 0;

    if (length >= 8) level = 1;
    if (length >= 15) level = 2;
    if (length >= 15 && characterGroups >= 2) level += 1;
    if (length >= 20 && characterGroups >= 3) level += 1;
    if (length >= 24 && characterGroups === 4) level += 1;

    const lowerPassword = normalized.toLowerCase();
    const hasRepeatedRun = /(.)\1{3,}/u.test(normalized);
    const hasPredictableSequence = PREDICTABLE_PATTERNS.some((pattern) => pattern.test(lowerPassword));

    if (hasRepeatedRun || hasPredictableSequence) level -= 1;

    level = Math.max(0, Math.min(4, level));

    const labels = ["Muito fraca", "Fraca", "Razoável", "Boa", "Forte"];
    return { level, label: labels[level] };
}
