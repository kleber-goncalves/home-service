import {
    createDemoCategories,
    createDemoServices,
    mapPublicService,
} from "../lib/public-catalog.js";
import { appRequest } from "./app-api.js";

const PUBLIC_CATALOG_CACHE_TTL_MS = 15 * 1000;
const PUBLIC_CATALOG_RETRY_DELAY_MS = 30 * 1000;

function createInitialCatalog() {
    return {
        services: [],
        demoServices: [],
        realServices: [],
        categories: [],
        cities: [],
        loading: true,
        error: false,
        spreadsheetAvailable: false,
    };
}

/**
 * Creates an in-memory external store for the public catalog.
 * The factory is exported so the cache lifecycle can be tested without network access.
 */
export function createPublicCatalogStore(
    loadCatalog,
    {
        cacheTtlMs = PUBLIC_CATALOG_CACHE_TTL_MS,
        retryDelayMs = PUBLIC_CATALOG_RETRY_DELAY_MS,
        pollIntervalMs = PUBLIC_CATALOG_CACHE_TTL_MS,
        now = Date.now,
        documentRef = typeof document === "undefined" ? null : document,
        windowRef = typeof window === "undefined" ? null : window,
        setIntervalImpl = globalThis.setInterval?.bind(globalThis),
        clearIntervalImpl = globalThis.clearInterval?.bind(globalThis),
    } = {},
) {
    if (typeof loadCatalog !== "function") {
        throw new TypeError("A função de carregamento do catálogo é obrigatória.");
    }

    let snapshot = createInitialCatalog();
    let hasLoaded = false;
    let lastAttemptAt = null;
    let inFlight = null;
    const listeners = new Set();
    let pollTimer = null;

    function isPageVisible() {
        return !documentRef || documentRef.visibilityState !== "hidden";
    }

    function refreshWhenVisible() {
        if (!isPageVisible()) return Promise.resolve(snapshot);
        return refreshIfStale();
    }

    function handleVisibilityChange() {
        if (isPageVisible()) void refreshIfStale();
    }

    function handleWindowFocus() {
        void refreshIfStale();
    }

    function startSynchronization() {
        if (
            pollIntervalMs > 0
            && typeof setIntervalImpl === "function"
            && pollTimer === null
        ) {
            pollTimer = setIntervalImpl(() => {
                void refreshWhenVisible();
            }, pollIntervalMs);
        }

        documentRef?.addEventListener?.("visibilitychange", handleVisibilityChange);
        windowRef?.addEventListener?.("focus", handleWindowFocus);
    }

    function stopSynchronization() {
        if (pollTimer !== null) {
            clearIntervalImpl?.(pollTimer);
            pollTimer = null;
        }

        documentRef?.removeEventListener?.("visibilitychange", handleVisibilityChange);
        windowRef?.removeEventListener?.("focus", handleWindowFocus);
    }

    function getSnapshot() {
        return snapshot;
    }

    function subscribe(listener) {
        const shouldStartSynchronization = listeners.size === 0;
        listeners.add(listener);

        if (shouldStartSynchronization) startSynchronization();

        return () => {
            listeners.delete(listener);
            if (listeners.size === 0) stopSynchronization();
        };
    }

    function notify() {
        listeners.forEach((listener) => listener());
    }

    function refreshIfStale() {
        const refreshWindow = snapshot.error ? retryDelayMs : cacheTtlMs;

        if (
            hasLoaded
            && lastAttemptAt !== null
            && now() - lastAttemptAt < refreshWindow
        ) {
            return Promise.resolve(snapshot);
        }

        if (inFlight) return inFlight;

        const previousSnapshot = snapshot;
        const hadPreviousSnapshot = hasLoaded;

        inFlight = Promise.resolve()
            .then(() => loadCatalog(previousSnapshot, hadPreviousSnapshot))
            .then((nextSnapshot) => {
                if (!nextSnapshot || typeof nextSnapshot !== "object") {
                    throw new TypeError("O carregamento do catálogo retornou um estado inválido.");
                }

                hasLoaded = true;
                lastAttemptAt = now();
                snapshot = {
                    ...nextSnapshot,
                    loading: false,
                };
                notify();
                return snapshot;
            })
            .catch(() => {
                hasLoaded = true;
                lastAttemptAt = now();
                snapshot = {
                    ...previousSnapshot,
                    loading: false,
                    error: true,
                    spreadsheetAvailable: false,
                };
                notify();
                return snapshot;
            })
            .finally(() => {
                inFlight = null;
            });

        return inFlight;
    }

    return {
        getSnapshot,
        subscribe,
        refreshIfStale,
    };
}

async function loadPublicCatalog(previousSnapshot, hasPreviousSnapshot) {
    const [servicesResult, catalogResult] = await Promise.allSettled([
        appRequest("public.services"),
        appRequest("public.catalog"),
    ]);

    const servicesOk = servicesResult.status === "fulfilled"
        && Array.isArray(servicesResult.value);
    const catalogOk = catalogResult.status === "fulfilled"
        && Boolean(catalogResult.value);

    const categories = catalogOk && Array.isArray(catalogResult.value.categories)
        ? catalogResult.value.categories
        : !catalogOk && hasPreviousSnapshot
            ? previousSnapshot.categories
            : createDemoCategories();

    const demoServices = createDemoServices(categories);
    const realServices = servicesOk
        ? servicesResult.value.map(mapPublicService)
        : hasPreviousSnapshot
            ? previousSnapshot.realServices
            : [];
    const cities = catalogOk && Array.isArray(catalogResult.value.cities)
        ? catalogResult.value.cities
        : !catalogOk && hasPreviousSnapshot
            ? previousSnapshot.cities
            : [];

    return {
        services: [...demoServices, ...realServices],
        demoServices,
        realServices,
        categories,
        cities,
        loading: false,
        error: !servicesOk || !catalogOk,
        spreadsheetAvailable: servicesOk && catalogOk,
    };
}

const publicCatalogStore = createPublicCatalogStore(loadPublicCatalog);

export const getPublicCatalogSnapshot = publicCatalogStore.getSnapshot;
export const subscribeToPublicCatalog = publicCatalogStore.subscribe;
export const refreshPublicCatalogIfStale = publicCatalogStore.refreshIfStale;
