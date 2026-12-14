import assert from "node:assert/strict";
import { createHash, createHmac } from "node:crypto";
import test from "node:test";

import { createAppHandler } from "../../server/app-gateway.js";
import { isApplicationRuntimeEnabled } from "../../server/app-runtime-access.js";

const ORIGIN = "https://conecta-local-preview.vercel.app";
const SCRIPT_URL = "https://script.google.com/macros/s/AUTHORIZATION_TEST_DEPLOYMENT/exec";
const SECRET = "b".repeat(64);
const SESSION_TOKEN = Buffer.alloc(32, 7).toString("base64url");
const COOKIE_NAME = "__Host-conecta_local_session";

function csrfToken(sessionToken = SESSION_TOKEN) {
    const csrfKey = createHmac("sha256", Buffer.from(SECRET, "utf8"))
        .update("CONECTA_LOCAL_CSRF_KEY_V1", "utf8")
        .digest();

    return createHmac("sha256", csrfKey)
        .update(["CONECTA_LOCAL_CSRF_V1", sessionToken].join("\n"), "utf8")
        .digest("hex");
}

function buildRequest(action, payload, options = {}) {
    const headers = new Headers({
        Origin: ORIGIN,
        "Sec-Fetch-Site": "same-origin",
        "Content-Type": "application/json",
        Cookie: COOKIE_NAME + "=" + SESSION_TOKEN,
        "X-CSRF-Token": csrfToken(),
        ...(options.headers || {}),
    });

    return new Request(ORIGIN + "/api/app", {
        method: options.method || "POST",
        headers,
        body: options.method === "GET" ? undefined : JSON.stringify({
            action,
            requestId: options.requestId || "authz-request-0001",
            payload,
        }),
    });
}

function createHarness(fetchImpl, options = {}) {
    const { env: envOverrides = {}, ...handlerOptions } = options;
    return createAppHandler({
        env: {
            VERCEL_ENV: "preview",
            CONECTA_LOCAL_ALLOWED_ORIGIN: ORIGIN,
            CONECTA_LOCAL_APPS_SCRIPT_URL: SCRIPT_URL,
            CONECTA_LOCAL_HMAC_SECRET: SECRET,
            ...envOverrides,
        },
        fetchImpl,
        now: () => Date.UTC(2026, 10, 20, 12, 0, 0),
        ...handlerOptions,
    });
}

function upstreamResponse(form, options = {}) {
    const action = form.get("action");
    const requestId = form.get("requestId");
    const output = {
        ok: true,
        action,
        requestId,
        data: Object.hasOwn(options, "data") ? options.data : { accepted: true },
    };
    if (options.internalMetrics) output.internalMetrics = options.internalMetrics;
    return {
        ok: true,
        status: 200,
        redirected: true,
        url: "https://script.googleusercontent.com/macros/echo?authorization-test=1",
        async text() {
            return JSON.stringify(output);
        },
    };
}

function appsScriptMetricsFor(form, overrides = {}) {
    return {
        event: "conecta_request_metrics",
        layer: "apps_script",
        requestId: form.get("requestId"),
        action: form.get("action"),
        outcome: "success",
        errorCode: null,
        durationMs: 27,
        dispatchDurationMs: 22,
        nonceLockWaitMs: 1,
        nonceLockHoldMs: 2,
        nonceLockTimeouts: 0,
        businessLockAcquisitions: 1,
        businessLockTimeouts: 0,
        businessLockWaitMs: 3,
        businessLockHoldMs: 9,
        sheetReadCalls: 2,
        sheetReadDurationMs: 7,
        sheetRowsRead: 14,
        sheetFindCalls: 0,
        sheetFindDurationMs: 0,
        sheetFindMatches: 0,
        sheetWriteCalls: 1,
        sheetWriteDurationMs: 4,
        sheetRowsWritten: 1,
        drivePermissionCalls: 0,
        drivePermissionDurationMs: 0,
        sessionCreateUserLookupMs: 0,
        sessionCreateProfileLookupMs: 0,
        sessionCreateSessionAppendMs: 0,
        sessionCreateUserUpdateMs: 0,
        sessionCreateAuditMs: 0,
        sessionCreateImageIndexMs: 0,
        sessionCreateUserResponseMs: 0,
        serviceStatusSessionAuthorizationMs: 0,
        serviceStatusProfileLookupMs: 0,
        serviceStatusServiceLookupMs: 0,
        serviceStatusImageVisibilityMs: 0,
        serviceStatusRecordUpdateMs: 0,
        serviceStatusAuditMs: 0,
        serviceStatusResponseHydrationMs: 0,
        serviceStatusResponseServiceLookupMs: 0,
        serviceStatusResponseCategoryLookupMs: 0,
        serviceStatusResponseCityRelationsMs: 0,
        serviceStatusResponseCityLookupMs: 0,
        serviceStatusResponseImageLookupMs: 0,
        ...overrides,
    };
}

test("gateway deriva tokenHash do cookie e remove IDs de proprietário enviados em service.setStatus", async () => {
    let forwarded;
    const handler = createHarness(async (_url, options) => {
        const form = new URLSearchParams(options.body);
        forwarded = {
            action: form.get("action"),
            payload: JSON.parse(form.get("payload")),
        };
        return upstreamResponse(form);
    });

    const response = await handler(buildRequest("service.setStatus", {
        serviceId: "service-owned-by-another-user",
        status: "paused",
        tokenHash: "9".repeat(64),
        id_usuario: "user-b",
        id_profissional: "profile-b",
        ownerId: "user-b",
        papel: "admin",
    }));

    assert.equal(response.status, 200);
    assert.equal(forwarded.action, "service.setStatus");
    assert.deepEqual(forwarded.payload, {
        serviceId: "service-owned-by-another-user",
        status: "paused",
        tokenHash: createHash("sha256").update(SESSION_TOKEN, "utf8").digest("hex"),
    });
});

test("gateway encaminha somente os campos editáveis do perfil e deriva a sessão", async () => {
    let forwarded;
    const handler = createHarness(async (_url, options) => {
        const form = new URLSearchParams(options.body);
        forwarded = JSON.parse(form.get("payload"));
        return upstreamResponse(form);
    });

    const response = await handler(buildRequest("profile.update", {
        nome_completo: "Profissional A Atualizado",
        nome_publico: "Equipe A",
        apresentacao: "Perfil fictício atualizado para o teste de autorização.",
        id_cidade_principal: "city-synthetic",
        whatsapp: "34999990001",
        email: "email-forjado@example.test",
        telefone_alternativo: "5534999990000",
        tokenHash: "9".repeat(64),
        id_usuario: "user-b",
        id_profissional: "profile-b",
        papel: "admin",
        status: "suspended",
    }));

    assert.equal(response.status, 200);
    assert.deepEqual(forwarded, {
        nome_completo: "Profissional A Atualizado",
        nome_publico: "Equipe A",
        apresentacao: "Perfil fictício atualizado para o teste de autorização.",
        id_cidade_principal: "city-synthetic",
        whatsapp: "34999990001",
        tokenHash: createHash("sha256").update(SESSION_TOKEN, "utf8").digest("hex"),
    });
});


test("gateway encaminha configurações do perfil público com sessão derivada e campos permitidos", async () => {
    let forwarded;
    const handler = createHarness(async (_url, options) => {
        const form = new URLSearchParams(options.body);
        forwarded = { action: form.get("action"), payload: JSON.parse(form.get("payload")) };
        return upstreamResponse(form);
    });
    const serviceIds = [
        "00000000-0000-4000-8000-0000000000c1",
        "00000000-0000-4000-8000-0000000000c2",
    ];
    const response = await handler(buildRequest("profile.publicSettings.update", {
        mode: "featured",
        featuredServiceIds: serviceIds,
        tokenHash: "9".repeat(64),
        id_usuario: "attacker-user",
        id_profissional: "attacker-profile",
        papel: "admin",
        email: "private@example.test",
    }));
    assert.equal(response.status, 200);
    assert.equal(forwarded.action, "profile.publicSettings.update");
    assert.deepEqual(forwarded.payload, {
        mode: "featured",
        featuredServiceIds: serviceIds,
        tokenHash: createHash("sha256").update(SESSION_TOKEN, "utf8").digest("hex"),
    });
});

test("gateway consulta configurações privadas sem aceitar identidade informada pelo navegador", async () => {
    let forwarded;
    const handler = createHarness(async (_url, options) => {
        const form = new URLSearchParams(options.body);
        forwarded = { action: form.get("action"), payload: JSON.parse(form.get("payload")) };
        return upstreamResponse(form);
    });
    const response = await handler(buildRequest("profile.publicSettings.get", {
        tokenHash: "9".repeat(64),
        id_usuario: "attacker-user",
        id_profissional: "attacker-profile",
        email: "private@example.test",
    }));
    assert.equal(response.status, 200);
    assert.equal(forwarded.action, "profile.publicSettings.get");
    assert.deepEqual(forwarded.payload, {
        tokenHash: createHash("sha256").update(SESSION_TOKEN, "utf8").digest("hex"),
    });
});

test("gateway não expõe session.create nem operações internas na allowlist do navegador", async () => {
    let fetchCalled = false;
    const handler = createHarness(async () => {
        fetchCalled = true;
        throw new Error("O upstream não deveria ser chamado.");
    });

    const response = await handler(buildRequest("session.create", {
        idUsuario: "user-b",
        tokenHash: "8".repeat(64),
    }));
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error.code, "ACTION_NOT_ALLOWED");
    assert.equal(fetchCalled, false);
});

test("gateway não encaminha identidade enviada pelo cliente em service.listMine", async () => {
    let forwarded;
    const handler = createHarness(async (_url, options) => {
        const form = new URLSearchParams(options.body);
        forwarded = JSON.parse(form.get("payload"));
        return upstreamResponse(form);
    });

    const response = await handler(buildRequest("service.listMine", {
        id_usuario: "user-b",
        id_profissional: "profile-b",
        papel: "admin",
        tokenHash: "9".repeat(64),
    }));

    assert.equal(response.status, 200);
    assert.deepEqual(forwarded, {
        tokenHash: createHash("sha256").update(SESSION_TOKEN, "utf8").digest("hex"),
    });
});


test("gateway permite service.update, mas encaminha apenas os campos editáveis e a sessão derivada", async () => {
    let forwarded;
    const handler = createHarness(async (_url, options) => {
        const form = new URLSearchParams(options.body);
        forwarded = {
            action: form.get("action"),
            payload: JSON.parse(form.get("payload")),
        };
        return upstreamResponse(form);
    });

    const response = await handler(buildRequest("service.update", {
        serviceId: "service-a",
        categoryId: "category-a",
        title: "Serviço atualizado",
        description: "Descrição atualizada no teste do gateway.",
        cityIds: ["city-a", "city-b"],
        priceMode: "starting_at",
        priceCents: 12550,
        tokenHash: "9".repeat(64),
        id_usuario: "user-b",
        id_profissional: "profile-b",
        papel: "admin",
        status: "removed",
        ownerId: "user-b",
    }));

    assert.equal(response.status, 200);
    assert.equal(forwarded.action, "service.update");
    assert.deepEqual(forwarded.payload, {
        serviceId: "service-a",
        categoryId: "category-a",
        title: "Serviço atualizado",
        description: "Descrição atualizada no teste do gateway.",
        cityIds: ["city-a", "city-b"],
        priceMode: "starting_at",
        priceCents: 12550,
        tokenHash: createHash("sha256").update(SESSION_TOKEN, "utf8").digest("hex"),
    });
});


test("gateway não injeta modalidade ou valor em service.update de cliente legado", async () => {
    let forwarded;
    const handler = createHarness(async (_url, options) => {
        const form = new URLSearchParams(options.body);
        forwarded = JSON.parse(form.get("payload"));
        return upstreamResponse(form);
    });

    const response = await handler(buildRequest("service.update", {
        serviceId: "service-a",
        categoryId: "category-a",
        title: "Serviço legado atualizado",
        description: "Atualização antiga sem campos de preço.",
        cityIds: ["city-a"],
    }));

    assert.equal(response.status, 200);
    assert.deepEqual(forwarded, {
        serviceId: "service-a",
        categoryId: "category-a",
        title: "Serviço legado atualizado",
        description: "Atualização antiga sem campos de preço.",
        cityIds: ["city-a"],
        tokenHash: createHash("sha256").update(SESSION_TOKEN, "utf8").digest("hex"),
    });
});

test("gateway encaminha cityIds e remove identidade e estado forjados em service.create", async () => {
    let forwarded;
    const handler = createHarness(async (_url, options) => {
        const form = new URLSearchParams(options.body);
        forwarded = { action: form.get("action"), payload: JSON.parse(form.get("payload")) };
        return upstreamResponse(form);
    });
    const response = await handler(buildRequest("service.create", {
        categoryId: "category-a",
        title: "Serviço em dois municípios",
        description: "Descrição fictícia suficiente para validar o gateway.",
        cityIds: ["city-a", "city-b"],
        priceMode: "fixed",
        priceCents: 19900,
        tokenHash: "9".repeat(64),
        id_usuario: "user-b",
        id_profissional: "profile-b",
        papel: "admin",
        status: "removed",
        ownerId: "user-b",
    }));
    assert.equal(response.status, 200);
    assert.equal(forwarded.action, "service.create");
    assert.deepEqual(forwarded.payload, {
        categoryId: "category-a",
        title: "Serviço em dois municípios",
        description: "Descrição fictícia suficiente para validar o gateway.",
        cityIds: ["city-a", "city-b"],
        priceMode: "fixed",
        priceCents: 19900,
        tokenHash: createHash("sha256").update(SESSION_TOKEN, "utf8").digest("hex"),
    });
});

test("gateway permite service.remove e não encaminha identidade ou estado enviados pelo navegador", async () => {
    let forwarded;
    const handler = createHarness(async (_url, options) => {
        const form = new URLSearchParams(options.body);
        forwarded = {
            action: form.get("action"),
            payload: JSON.parse(form.get("payload")),
        };
        return upstreamResponse(form);
    });

    const response = await handler(buildRequest("service.remove", {
        serviceId: "service-a",
        tokenHash: "9".repeat(64),
        id_usuario: "user-b",
        id_profissional: "profile-b",
        papel: "admin",
        status: "published",
    }));

    assert.equal(response.status, 200);
    assert.equal(forwarded.action, "service.remove");
    assert.deepEqual(forwarded.payload, {
        serviceId: "service-a",
        tokenHash: createHash("sha256").update(SESSION_TOKEN, "utf8").digest("hex"),
    });
});


test("gateway permite início de upload, mas deriva a sessão e encaminha somente metadados permitidos", async () => {
    let forwarded;
    const handler = createHarness(async (_url, options) => {
        const form = new URLSearchParams(options.body);
        forwarded = {
            action: form.get("action"),
            payload: JSON.parse(form.get("payload")),
        };
        return upstreamResponse(form);
    });

    const response = await handler(buildRequest("image.upload.start", {
        serviceId: "service-a",
        fileSize: 2048,
        mimeType: "image/png",
        tokenHash: "9".repeat(64),
        id_usuario: "user-b",
        id_profissional: "profile-b",
        papel: "admin",
        folderId: "attacker-controlled-folder",
        sessionUri: "https://attacker.example/upload",
    }));

    assert.equal(response.status, 200);
    assert.equal(forwarded.action, "image.upload.start");
    assert.deepEqual(forwarded.payload, {
        serviceId: "service-a",
        fileSize: 2048,
        mimeType: "image/png",
        tokenHash: createHash("sha256").update(SESSION_TOKEN, "utf8").digest("hex"),
    });
});

test("gateway permite remoção de imagem somente com ID e sessão derivados", async () => {
    let forwarded;
    const handler = createHarness(async (_url, options) => {
        const form = new URLSearchParams(options.body);
        forwarded = {
            action: form.get("action"),
            payload: JSON.parse(form.get("payload")),
        };
        return upstreamResponse(form);
    });

    const response = await handler(buildRequest("image.remove", {
        imageId: "image-a",
        tokenHash: "9".repeat(64),
        id_usuario: "user-b",
        ownerId: "user-b",
        papel: "admin",
    }));

    assert.equal(response.status, 200);
    assert.equal(forwarded.action, "image.remove");
    assert.deepEqual(forwarded.payload, {
        imageId: "image-a",
        tokenHash: createHash("sha256").update(SESSION_TOKEN, "utf8").digest("hex"),
    });
});


test("gateway permite iniciar foto de perfil com metadados mínimos e sessão derivada do cookie", async () => {
    let forwarded;
    const handler = createHarness(async (_url, options) => {
        const form = new URLSearchParams(options.body);
        forwarded = {
            action: form.get("action"),
            payload: JSON.parse(form.get("payload")),
        };
        return upstreamResponse(form);
    });

    const response = await handler(buildRequest("profile.photo.upload.start", {
        fileSize: 2048,
        mimeType: "image/png",
        tokenHash: "9".repeat(64),
        id_usuario: "user-b",
        id_profissional: "profile-b",
        papel: "admin",
        serviceId: "attacker-service",
        folderId: "attacker-folder",
        sessionUri: "https://attacker.example/upload",
    }));

    assert.equal(response.status, 200);
    assert.equal(forwarded.action, "profile.photo.upload.start");
    assert.deepEqual(forwarded.payload, {
        fileSize: 2048,
        mimeType: "image/png",
        tokenHash: createHash("sha256").update(SESSION_TOKEN, "utf8").digest("hex"),
    });
});

test("gateway encaminha somente uploadId e sessão para status/cancel da foto de perfil", async () => {
    for (const action of ["profile.photo.upload.status", "profile.photo.upload.cancel"]) {
        let forwarded;
        const handler = createHarness(async (_url, options) => {
            const form = new URLSearchParams(options.body);
            forwarded = {
                action: form.get("action"),
                payload: JSON.parse(form.get("payload")),
            };
            return upstreamResponse(form);
        });

        const response = await handler(buildRequest(action, {
            uploadId: "00000000-0000-4000-8000-000000000001",
            tokenHash: "9".repeat(64),
            id_usuario: "user-b",
            id_profissional: "profile-b",
            papel: "admin",
        }));

        assert.equal(response.status, 200, action);
        assert.equal(forwarded.action, action);
        assert.deepEqual(forwarded.payload, {
            uploadId: "00000000-0000-4000-8000-000000000001",
            tokenHash: createHash("sha256").update(SESSION_TOKEN, "utf8").digest("hex"),
        });
    }
});


test("gateway reautentica a conta, não encaminha a senha ao Apps Script e só então inicia a troca de e-mail", async () => {
    const forwarded = [];
    const handler = createHarness(async (_url, options) => {
        const form = new URLSearchParams(options.body);
        const action = form.get("action");
        const payload = JSON.parse(form.get("payload"));
        forwarded.push({ action, payload });

        const data = action === "auth.reauth.lookup"
            ? {
                idUsuario: "user-synthetic",
                status: "active",
                algoritmo: "argon2id$v=19$m=19456,t=2,p=1",
                salt: "a".repeat(32),
                hash: "b".repeat(64),
            }
            : action === "auth.reauth.success"
                ? { reauthenticated: true }
                : {
                    requested: true,
                    pendingEmail: "new-address@example.test",
                    expiresAt: "2026-11-20T12:10:00.000Z",
                };

        return {
            ok: true,
            status: 200,
            redirected: true,
            url: "https://script.googleusercontent.com/macros/echo?authorization-test=1",
            async text() {
                return JSON.stringify({ ok: true, action, requestId: form.get("requestId"), data });
            },
        };
    }, {
        derivePasswordHashImpl: async (password, salt) => {
            assert.equal(password, "synthetic-current-password");
            assert.equal(salt, "a".repeat(32));
            return Buffer.from("b".repeat(64), "hex");
        },
        randomIntImpl: () => 123456,
    });

    const response = await handler(buildRequest("auth.email.change.start", {
        currentPassword: "synthetic-current-password",
        newEmail: " New-Address@Example.Test ",
        id_usuario: "attacker-user",
        tokenHash: "9".repeat(64),
        email_destino: "attacker@example.test",
        verificationCode: "999999",
    }));
    const body = await response.json();
    const expectedTokenHash = createHash("sha256").update(SESSION_TOKEN, "utf8").digest("hex");

    assert.equal(response.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.data.pendingEmail, "new-address@example.test");
    assert.equal(body.data.verificationCode, "123456");
    assert.deepEqual(forwarded.map((item) => item.action), [
        "auth.reauth.lookup",
        "auth.reauth.success",
        "email.change.start",
    ]);
    assert.deepEqual(forwarded[0].payload, { tokenHash: expectedTokenHash });
    assert.deepEqual(forwarded[1].payload, { tokenHash: expectedTokenHash });
    assert.deepEqual(forwarded[2].payload, {
        tokenHash: expectedTokenHash,
        newEmail: " New-Address@Example.Test ",
        verificationCode: "123456",
    });
    assert.equal(JSON.stringify(forwarded).includes("synthetic-current-password"), false);
    assert.equal(JSON.stringify(forwarded).includes("attacker-user"), false);
    assert.ok((response.headers.get("set-cookie") || "").startsWith(COOKIE_NAME + "=" + SESSION_TOKEN));
    assert.match(response.headers.get("set-cookie") || "", /HttpOnly/);
});

test("gateway permite consulta pública de profissional e encaminha somente parâmetros permitidos", async () => {
    let forwarded;
    const handler = createHarness(async (_url, options) => {
        const form = new URLSearchParams(options.body);
        forwarded = {
            action: form.get("action"),
            payload: JSON.parse(form.get("payload")),
        };
        return upstreamResponse(form);
    });

    const response = await handler(buildRequest("public.professional", {
        professionalId: "00000000-0000-4000-8000-0000000000a1",
        offset: 12,
        limit: 12,
        tokenHash: "9".repeat(64),
        id_usuario: "attacker-user",
        email: "private@example.test",
    }));

    assert.equal(response.status, 200);
    assert.equal(forwarded.action, "public.professional");
    assert.deepEqual(forwarded.payload, {
        professionalId: "00000000-0000-4000-8000-0000000000a1",
        offset: 12,
        limit: 12,
    });
});

test("gateway não cria solicitação de troca de e-mail quando a senha atual está incorreta", async () => {
    const actions = [];
    const handler = createHarness(async (_url, options) => {
        const form = new URLSearchParams(options.body);
        const action = form.get("action");
        actions.push(action);
        const data = {
            idUsuario: "user-synthetic",
            status: "active",
            algoritmo: "argon2id$v=19$m=19456,t=2,p=1",
            salt: "a".repeat(32),
            hash: "b".repeat(64),
        };
        return {
            ok: true,
            status: 200,
            redirected: true,
            url: "https://script.googleusercontent.com/macros/echo?authorization-test=1",
            async text() {
                return JSON.stringify({ ok: true, action, requestId: form.get("requestId"), data });
            },
        };
    }, {
        derivePasswordHashImpl: async () => Buffer.alloc(32, 0xCC),
        randomIntImpl: () => 123456,
    });

    const response = await handler(buildRequest("auth.email.change.start", {
        currentPassword: "wrong-password-value",
        newEmail: "new-address@example.test",
    }));
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.equal(body.error.code, "INVALID_CURRENT_PASSWORD");
    assert.deepEqual(actions, ["auth.reauth.lookup"]);
    assert.equal(response.headers.get("set-cookie"), null);
});

test("gateway encaminha somente código e sessão na confirmação e remove cookie após revogação", async () => {
    let forwarded;
    const handler = createHarness(async (_url, options) => {
        const form = new URLSearchParams(options.body);
        forwarded = {
            action: form.get("action"),
            payload: JSON.parse(form.get("payload")),
        };
        return {
            ok: true,
            status: 200,
            redirected: true,
            url: "https://script.googleusercontent.com/macros/echo?authorization-test=1",
            async text() {
                return JSON.stringify({
                    ok: true,
                    action: form.get("action"),
                    requestId: form.get("requestId"),
                    data: { changed: true, email: "new-address@example.test", requiresLogin: true },
                });
            },
        };
    });

    const response = await handler(buildRequest("auth.email.change.confirm", {
        code: "123456",
        email: "attacker@example.test",
        id_usuario: "attacker-user",
        tokenHash: "9".repeat(64),
        papel: "admin",
    }));
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data.changed, true);
    assert.equal(forwarded.action, "email.change.confirm");
    assert.deepEqual(forwarded.payload, {
        code: "123456",
        tokenHash: createHash("sha256").update(SESSION_TOKEN, "utf8").digest("hex"),
    });
    assert.match(response.headers.get("set-cookie") || "", /Max-Age=0/);
    assert.match(response.headers.get("set-cookie") || "", /HttpOnly/);
});

test("gateway exige CSRF para as ações de alteração de e-mail", async () => {
    let fetchCalled = false;
    const handler = createHarness(async () => {
        fetchCalled = true;
        throw new Error("O upstream não deveria ser chamado.");
    });

    const response = await handler(buildRequest("auth.email.change.confirm", {
        code: "123456",
    }, { headers: { "X-CSRF-Token": "0".repeat(64) } }));
    const body = await response.json();

    assert.equal(response.status, 403);
    assert.equal(body.error.code, "CSRF_REJECTED");
    assert.equal(fetchCalled, false);
});

test("gateway permite remover foto de perfil apenas com imageId e sessão derivada", async () => {
    let forwarded;
    const handler = createHarness(async (_url, options) => {
        const form = new URLSearchParams(options.body);
        forwarded = {
            action: form.get("action"),
            payload: JSON.parse(form.get("payload")),
        };
        return upstreamResponse(form);
    });

    const response = await handler(buildRequest("profile.photo.remove", {
        imageId: "00000000-0000-4000-8000-000000000001",
        tokenHash: "9".repeat(64),
        id_usuario: "user-b",
        id_profissional: "profile-b",
        papel: "admin",
        ownerId: "user-b",
    }));

    assert.equal(response.status, 200);
    assert.equal(forwarded.action, "profile.photo.remove");
    assert.deepEqual(forwarded.payload, {
        imageId: "00000000-0000-4000-8000-000000000001",
        tokenHash: createHash("sha256").update(SESSION_TOKEN, "utf8").digest("hex"),
    });
});

test("gateway encaminha busca pública de municípios somente com os parâmetros permitidos", async () => {
    let forwarded;
    const handler = createHarness(async (_url, options) => {
        const form = new URLSearchParams(options.body);
        forwarded = {
            action: form.get("action"),
            payload: JSON.parse(form.get("payload")),
        };
        return upstreamResponse(form);
    });

    const response = await handler(buildRequest("public.cities.search", {
        query: "  João  ",
        limit: 8,
    }));
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.ok, true);
    assert.equal(forwarded.action, "public.cities.search");
    assert.deepEqual(forwarded.payload, { query: "João", limit: 8 });
});

test("gateway rejeita payloads inválidos de busca municipal antes de chamar o Apps Script", async () => {
    let fetchCalls = 0;
    const handler = createHarness(async () => {
        fetchCalls += 1;
        throw new Error("O Apps Script não deveria ser chamado.");
    });
    const invalidPayloads = [
        { query: "a" },
        { query: "Capelinha", ibgeCode: "3112307" },
        { query: "Capelinha", extra: "campo" },
        { ibgeCode: "123" },
        { ibgeCode: "3112307", limit: 21 },
        { query: "Capelinha", limit: "10" },
    ];

    for (const payload of invalidPayloads) {
        const response = await handler(buildRequest("public.cities.search", payload));
        const body = await response.json();
        assert.equal(response.status, 400);
        assert.equal(body.error.code, "INVALID_INPUT");
    }

    assert.equal(fetchCalls, 0);
});



test("gateway registra durações por requisição sem expor dados da sessão ou payload", async () => {
    const metrics = [];
    let clock = 0;
    const handler = createHarness(async (_url, options) => {
        const form = new URLSearchParams(options.body);
        return upstreamResponse(form, {
            internalMetrics: appsScriptMetricsFor(form, {
                serviceStatusSessionAuthorizationMs: 2,
                serviceStatusProfileLookupMs: 3,
                serviceStatusServiceLookupMs: 5,
                serviceStatusImageVisibilityMs: 7,
                serviceStatusRecordUpdateMs: 11,
                serviceStatusAuditMs: 13,
                serviceStatusResponseHydrationMs: 17,
                sheetFindCalls: 5,
                sheetFindDurationMs: 23,
                sheetFindMatches: 7,
                serviceStatusResponseServiceLookupMs: 1,
                serviceStatusResponseCategoryLookupMs: 2,
                serviceStatusResponseCityRelationsMs: 3,
                serviceStatusResponseCityLookupMs: 4,
                serviceStatusResponseImageLookupMs: 5,
            }),
        });
    }, {
        logger: { info: (line) => metrics.push(JSON.parse(line)) },
        monotonicNow: () => {
            clock += 5;
            return clock;
        },
    });

    const response = await handler(buildRequest("service.setStatus", {
        serviceId: "sensitive-service-id-for-test",
        status: "paused",
    }, { requestId: "metrics-request-01" }));

    assert.equal(response.status, 200);
    assert.equal(metrics.length, 1);
    assert.deepEqual(metrics[0], {
        event: "conecta_request_metrics",
        layer: "vercel_gateway",
        requestId: "metrics-request-01",
        action: "service.setStatus",
        outcome: "success",
        statusCode: 200,
        errorCode: null,
        gatewayDurationMs: 15,
        upstreamCalls: 1,
        upstreamDurationMs: 5,
        appsScriptCalls: [{
            action: "service.setStatus",
            outcome: "success",
            errorCode: null,
            durationMs: 27,
            dispatchDurationMs: 22,
            nonceLockWaitMs: 1,
            nonceLockHoldMs: 2,
            nonceLockTimeouts: 0,
            businessLockAcquisitions: 1,
            businessLockTimeouts: 0,
            businessLockWaitMs: 3,
            businessLockHoldMs: 9,
            sheetReadCalls: 2,
            sheetReadDurationMs: 7,
            sheetRowsRead: 14,
            sheetFindCalls: 5,
            sheetFindDurationMs: 23,
            sheetFindMatches: 7,
            sheetWriteCalls: 1,
            sheetWriteDurationMs: 4,
            sheetRowsWritten: 1,
            drivePermissionCalls: 0,
            drivePermissionDurationMs: 0,
            sessionCreateUserLookupMs: 0,
            sessionCreateProfileLookupMs: 0,
            sessionCreateSessionAppendMs: 0,
            sessionCreateUserUpdateMs: 0,
            sessionCreateAuditMs: 0,
            sessionCreateImageIndexMs: 0,
            sessionCreateUserResponseMs: 0,
            serviceStatusSessionAuthorizationMs: 2,
            serviceStatusProfileLookupMs: 3,
            serviceStatusServiceLookupMs: 5,
            serviceStatusImageVisibilityMs: 7,
            serviceStatusRecordUpdateMs: 11,
            serviceStatusAuditMs: 13,
            serviceStatusResponseHydrationMs: 17,
            serviceStatusResponseServiceLookupMs: 1,
            serviceStatusResponseCategoryLookupMs: 2,
            serviceStatusResponseCityRelationsMs: 3,
            serviceStatusResponseCityLookupMs: 4,
            serviceStatusResponseImageLookupMs: 5,
        }],
    });

    const publicBody = await response.json();
    assert.equal(publicBody.ok, true);
    assert.deepEqual(publicBody.data, { accepted: true });
    assert.equal(Object.hasOwn(publicBody, "internalMetrics"), false);

    const serialized = JSON.stringify(metrics[0]);
    for (const sensitiveValue of [
        SECRET,
        SESSION_TOKEN,
        csrfToken(),
        "sensitive-service-id-for-test",
    ]) {
        assert.equal(serialized.includes(sensitiveValue), false);
    }
    assert.equal(Object.hasOwn(metrics[0], "payload"), false);
    assert.equal(Object.hasOwn(metrics[0], "cookie"), false);
});

test("gateway agrega métricas de cada chamada Apps Script em operações compostas", async () => {
    const records = [];
    const handler = createHarness(async (_url, options) => {
        const form = new URLSearchParams(options.body);
        const action = form.get("action");
        if (action === "auth.lookup") {
            return upstreamResponse(form, {
                data: {
                    algoritmo: "argon2id$v=19$m=19456,t=2,p=1",
                    salt: "a".repeat(32),
                    hash: Buffer.from("m".repeat(32), "utf8").toString("hex"),
                    idUsuario: "synthetic-user",
                },
                internalMetrics: appsScriptMetricsFor(form, { durationMs: 31 }),
            });
        }
        return upstreamResponse(form, {
            data: { created: true },
            internalMetrics: appsScriptMetricsFor(form, {
                durationMs: 19,
                sessionCreateUserLookupMs: 3,
                sessionCreateProfileLookupMs: 7,
                sessionCreateSessionAppendMs: 11,
                sessionCreateUserUpdateMs: 13,
                sessionCreateAuditMs: 17,
                sessionCreateImageIndexMs: 19,
                sessionCreateUserResponseMs: 23,
            }),
        });
    }, {
        derivePasswordHashImpl: async () => Buffer.from("m".repeat(32), "utf8"),
        logger: { info: (line) => records.push(JSON.parse(line)) },
    });

    const response = await handler(buildRequest("auth.login", {
        email: "synthetic@example.test",
        password: "synthetic-password",
    }, { requestId: "metrics-login-01" }));
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.ok, true);
    assert.equal(Object.hasOwn(body, "internalMetrics"), false);
    assert.deepEqual(records[0].appsScriptCalls.map((call) => ({
        action: call.action,
        durationMs: call.durationMs,
        sessionCreateUserLookupMs: call.sessionCreateUserLookupMs,
        sessionCreateProfileLookupMs: call.sessionCreateProfileLookupMs,
        sessionCreateSessionAppendMs: call.sessionCreateSessionAppendMs,
        sessionCreateUserUpdateMs: call.sessionCreateUserUpdateMs,
        sessionCreateAuditMs: call.sessionCreateAuditMs,
        sessionCreateImageIndexMs: call.sessionCreateImageIndexMs,
        sessionCreateUserResponseMs: call.sessionCreateUserResponseMs,
    })), [
        {
            action: "auth.lookup",
            durationMs: 31,
            sessionCreateUserLookupMs: 0,
            sessionCreateProfileLookupMs: 0,
            sessionCreateSessionAppendMs: 0,
            sessionCreateUserUpdateMs: 0,
            sessionCreateAuditMs: 0,
            sessionCreateImageIndexMs: 0,
            sessionCreateUserResponseMs: 0,
        },
        {
            action: "session.create",
            durationMs: 19,
            sessionCreateUserLookupMs: 3,
            sessionCreateProfileLookupMs: 7,
            sessionCreateSessionAppendMs: 11,
            sessionCreateUserUpdateMs: 13,
            sessionCreateAuditMs: 17,
            sessionCreateImageIndexMs: 19,
            sessionCreateUserResponseMs: 23,
        },
    ]);
});

test("gateway registra timeout do upstream sem registrar a mensagem original do erro", async () => {
    const metrics = [];
    const timeoutError = new Error("sensitive upstream diagnostic text");
    timeoutError.name = "TimeoutError";
    const handler = createHarness(async () => {
        throw timeoutError;
    }, {
        logger: { info: (line) => metrics.push(JSON.parse(line)) },
        monotonicNow: (() => {
            let clock = 0;
            return () => {
                clock += 3;
                return clock;
            };
        })(),
    });

    const response = await handler(buildRequest("service.setStatus", {
        serviceId: "service-a",
        status: "paused",
    }, { requestId: "metrics-timeout-01" }));

    assert.equal(response.status, 502);
    assert.equal(metrics.length, 1);
    assert.equal(metrics[0].errorCode, "UPSTREAM_TIMEOUT");
    assert.equal(metrics[0].upstreamCalls, 1);
    assert.equal(metrics[0].outcome, "error");
    assert.equal(JSON.stringify(metrics[0]).includes("sensitive upstream diagnostic text"), false);
    assert.equal(JSON.stringify(metrics[0]).includes(SECRET), false);
});


test("acesso ao backend permanece fechado por padrão e exige opt-in explícito em Production", () => {
    assert.equal(isApplicationRuntimeEnabled({ VERCEL_ENV: "preview" }), true);
    assert.equal(isApplicationRuntimeEnabled({ VERCEL_ENV: "production" }), false);
    assert.equal(isApplicationRuntimeEnabled({
        VERCEL_ENV: "production",
        CONECTA_LOCAL_PRODUCTION_ENABLED: "false",
    }), false);
    assert.equal(isApplicationRuntimeEnabled({
        VERCEL_ENV: "production",
        CONECTA_LOCAL_PRODUCTION_ENABLED: "TRUE",
    }), false);
    assert.equal(isApplicationRuntimeEnabled({
        VERCEL_ENV: "production",
        CONECTA_LOCAL_PRODUCTION_ENABLED: "true",
    }), true);
    assert.equal(isApplicationRuntimeEnabled({
        VERCEL_ENV: "development",
        CONECTA_LOCAL_PRODUCTION_ENABLED: "true",
    }), false);
});

test("gateway só encaminha chamadas de Production após opt-in e valida a assinatura com a chave própria", async () => {
    const productionSecret = "f".repeat(64);
    let upstreamCalled = false;
    const handler = createHarness(async (_url, options) => {
        upstreamCalled = true;
        const form = new URLSearchParams(options.body);
        const serializedPayload = form.get("payload");
        const canonical = [
            "CONECTA_LOCAL_APP_GATEWAY",
            "v1",
            "POST",
            form.get("timestamp"),
            form.get("nonce"),
            form.get("action"),
            form.get("requestId"),
            createHash("sha256").update(serializedPayload, "utf8").digest("hex"),
        ].join("\n");
        const expectedSignature = createHmac("sha256", Buffer.from(productionSecret, "utf8"))
            .update(canonical, "utf8")
            .digest("hex");
        assert.equal(form.get("signature"), expectedSignature);
        return upstreamResponse(form);
    }, {
        env: {
            VERCEL_ENV: "production",
            CONECTA_LOCAL_PRODUCTION_ENABLED: "true",
            CONECTA_LOCAL_HMAC_SECRET: productionSecret,
        },
    });

    const response = await handler(buildRequest("public.catalog", {}));
    assert.equal(response.status, 200);
    assert.equal(upstreamCalled, true);
});

test("gateway mantém Production bloqueado quando o opt-in explícito não existe", async () => {
    let upstreamCalled = false;
    const handler = createHarness(async () => {
        upstreamCalled = true;
        throw new Error("O Apps Script não deveria ser chamado.");
    }, {
        env: {
            VERCEL_ENV: "production",
            CONECTA_LOCAL_PRODUCTION_ENABLED: undefined,
        },
    });

    const response = await handler(buildRequest("public.catalog", {}));
    const body = await response.json();
    assert.equal(response.status, 404);
    assert.equal(body.error.code, "APP_DEMO_DISABLED");
    assert.equal(upstreamCalled, false);
});
