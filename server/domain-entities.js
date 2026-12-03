const SERVICE_STATUS = Object.freeze({
    PUBLISHED: "published",
    PAUSED: "paused",
});

export class Usuario {
    constructor({ email }) {
        this.email = email;
    }

    toAccountPayload({ passwordHash, passwordSalt, passwordAlgorithm }) {
        return {
            email: this.email,
            senha_hash: passwordHash,
            senha_salt: passwordSalt,
            senha_algoritmo: passwordAlgorithm,
        };
    }
}

export class Profissional extends Usuario {
    constructor({
        email,
        fullName,
        publicName,
        whatsapp,
        presentation,
        cityId,
    }) {
        super({ email });
        this.fullName = fullName;
        this.publicName = publicName;
        this.whatsapp = whatsapp;
        this.presentation = presentation;
        this.cityId = cityId;
    }

    toRegistrationPayload(credentials) {
        const { verificationCode, ...accountCredentials } = credentials;

        return {
            ...super.toAccountPayload(accountCredentials),
            nome_completo: this.fullName,
            nome_publico: this.publicName,
            whatsapp: this.whatsapp,
            apresentacao: this.presentation,
            id_cidade_principal: this.cityId,
            verificationCode,
        };
    }
}

export class Servico {
    constructor({
        serviceId = null,
        categoryId = null,
        title = null,
        description = null,
        cityIds = [],
        priceMode = undefined,
        priceCents = undefined,
        status = null,
    } = {}) {
        this.serviceId = serviceId;
        this.categoryId = categoryId;
        this.title = title;
        this.description = description;
        this.cityIds = Array.isArray(cityIds) ? cityIds.slice() : [];
        this.priceMode = priceMode;
        this.priceCents = priceCents;
        this.status = status;
    }

    toCreatePayload() {
        return {
            categoryId: this.categoryId,
            title: this.title,
            description: this.description,
            cityIds: this.cityIds.slice(),
            ...(this.priceMode !== undefined ? { priceMode: this.priceMode } : {}),
            ...(this.priceCents !== undefined ? { priceCents: this.priceCents } : {}),
        };
    }

    toUpdatePayload() {
        return {
            serviceId: this.serviceId,
            categoryId: this.categoryId,
            title: this.title,
            description: this.description,
            cityIds: this.cityIds.slice(),
            ...(this.priceMode !== undefined ? { priceMode: this.priceMode } : {}),
            ...(this.priceCents !== undefined ? { priceCents: this.priceCents } : {}),
        };
    }

    remover() {
        this.status = "removed";
        return this;
    }

    toRemovalPayload() {
        return { serviceId: this.serviceId };
    }

    publicar() {
        this.status = SERVICE_STATUS.PUBLISHED;
        return this;
    }

    pausar() {
        this.status = SERVICE_STATUS.PAUSED;
        return this;
    }

    toStatusPayload() {
        return {
            serviceId: this.serviceId,
            status: this.status,
        };
    }
}
