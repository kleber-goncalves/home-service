import test from "node:test";
import assert from "node:assert/strict";
import { createPublicCatalogStore } from "../../src/services/public-catalog-store.js";

function catalogSnapshot(services, error = false) {
    return {
        services,
        demoServices: [],
        realServices: services,
        categories: [],
        cities: [],
        loading: false,
        error,
        spreadsheetAvailable: !error,
    };
}

test("carrega o catálogo uma vez e reutiliza o mesmo snapshot durante o TTL", async () => {
    let calls = 0;
    let currentTime = 1_000;
    const store = createPublicCatalogStore(
        async () => {
            calls += 1;
            return catalogSnapshot(["serviço inicial"]);
        },
        {
            cacheTtlMs: 120_000,
            now: () => currentTime,
        },
    );

    assert.equal(store.getSnapshot().loading, true);

    const firstRequest = store.refreshIfStale();
    const concurrentRequest = store.refreshIfStale();
    assert.strictEqual(firstRequest, concurrentRequest);

    const loaded = await firstRequest;
    assert.equal(calls, 1);
    assert.equal(loaded.loading, false);
    assert.equal(loaded.spreadsheetAvailable, true);
    assert.deepEqual(loaded.services, ["serviço inicial"]);

    currentTime += 60_000;
    const revisited = await store.refreshIfStale();

    assert.equal(calls, 1);
    assert.strictEqual(revisited, loaded);
    assert.equal(store.getSnapshot().loading, false);
});

test("mantém o conteúdo visível durante a revalidação de um cache expirado", async () => {
    let calls = 0;
    let currentTime = 1_000;
    let finishRefresh;
    const store = createPublicCatalogStore(
        () => {
            calls += 1;
            if (calls === 1) return Promise.resolve(catalogSnapshot(["versão em cache"]));
            return new Promise((resolve) => {
                finishRefresh = resolve;
            });
        },
        {
            cacheTtlMs: 100,
            now: () => currentTime,
        },
    );

    await store.refreshIfStale();
    const cachedSnapshot = store.getSnapshot();
    currentTime += 101;

    const refreshRequest = store.refreshIfStale();
    await Promise.resolve();

    assert.equal(calls, 2);
    assert.strictEqual(store.getSnapshot(), cachedSnapshot);
    assert.equal(store.getSnapshot().loading, false);
    assert.deepEqual(store.getSnapshot().services, ["versão em cache"]);

    finishRefresh(catalogSnapshot(["versão atualizada"]));
    const refreshed = await refreshRequest;

    assert.equal(refreshed.loading, false);
    assert.deepEqual(refreshed.services, ["versão atualizada"]);
    assert.equal(refreshed.error, false);
});

test("preserva os últimos dados quando a revalidação falha e tenta novamente após o intervalo curto", async () => {
    let calls = 0;
    let currentTime = 1_000;
    const store = createPublicCatalogStore(
        async () => {
            calls += 1;
            if (calls === 2) throw new Error("Falha temporária");
            return catalogSnapshot(calls === 1 ? ["dados válidos"] : ["dados recuperados"]);
        },
        {
            cacheTtlMs: 100,
            retryDelayMs: 30,
            now: () => currentTime,
        },
    );

    await store.refreshIfStale();
    currentTime += 101;

    const failedRefresh = await store.refreshIfStale();
    assert.equal(calls, 2);
    assert.equal(failedRefresh.loading, false);
    assert.equal(failedRefresh.error, true);
    assert.equal(failedRefresh.spreadsheetAvailable, false);
    assert.deepEqual(failedRefresh.services, ["dados válidos"]);

    currentTime += 29;
    await store.refreshIfStale();
    assert.equal(calls, 2);

    currentTime += 1;
    const recovered = await store.refreshIfStale();
    assert.equal(calls, 3);
    assert.equal(recovered.error, false);
    assert.deepEqual(recovered.services, ["dados recuperados"]);
});
