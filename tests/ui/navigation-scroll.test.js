import test from "node:test";
import assert from "node:assert/strict";
import { APP_NAVIGATION_EVENT, navigateTo } from "../../src/lib/navigation.js";

async function withWindowMock(initialUrl, callback) {
    const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
    const originalPopStateEvent = Object.getOwnPropertyDescriptor(globalThis, "PopStateEvent");
    const originalCustomEvent = Object.getOwnPropertyDescriptor(globalThis, "CustomEvent");
    const events = [];
    const historyCalls = [];

    const mockWindow = {
        location: new URL(initialUrl),
        history: {
            pushState(_state, _title, path) {
                historyCalls.push({ method: "push", path });
                mockWindow.location = new URL(path, mockWindow.location.origin);
            },
            replaceState(_state, _title, path) {
                historyCalls.push({ method: "replace", path });
                mockWindow.location = new URL(path, mockWindow.location.origin);
            },
        },
        dispatchEvent(event) {
            events.push(event);
            return true;
        },
        locationAssignCalls: [],
    };
    mockWindow.location.assign = (url) => mockWindow.locationAssignCalls.push(url.href);

    globalThis.window = mockWindow;
    globalThis.PopStateEvent = class extends Event {};
    globalThis.CustomEvent = class extends Event {
        constructor(type, options = {}) {
            super(type);
            this.detail = options.detail;
        }
    };

    try {
        await callback({ mockWindow, events, historyCalls });
    } finally {
        if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
        else delete globalThis.window;

        if (originalPopStateEvent) Object.defineProperty(globalThis, "PopStateEvent", originalPopStateEvent);
        else delete globalThis.PopStateEvent;

        if (originalCustomEvent) Object.defineProperty(globalThis, "CustomEvent", originalCustomEvent);
        else delete globalThis.CustomEvent;
    }
}

test("a navegação interna atualiza a rota e solicita rolagem suave até o topo", async () => {
    await withWindowMock("https://conecta-local.test/servicos", ({ mockWindow, events, historyCalls }) => {
        navigateTo("/categorias");

        assert.equal(mockWindow.location.pathname, "/categorias");
        assert.deepEqual(historyCalls, [{ method: "push", path: "/categorias" }]);
        assert.deepEqual(events.map((event) => event.type), ["popstate", APP_NAVIGATION_EVENT]);
        assert.deepEqual(events[1].detail, { hash: "" });
    });
});

test("a navegação para uma âncora encaminha o identificador ao sistema de rolagem", async () => {
    await withWindowMock("https://conecta-local.test/", ({ events }) => {
        navigateTo("/servicos#destaques");

        const navigationEvent = events.find((event) => event.type === APP_NAVIGATION_EVENT);
        assert.deepEqual(navigationEvent.detail, { hash: "#destaques" });
    });
});

test("scroll:false mantém a navegação de rota, mas não solicita rolagem", async () => {
    await withWindowMock("https://conecta-local.test/", ({ events, historyCalls }) => {
        navigateTo("/categorias", { scroll: false });

        assert.deepEqual(historyCalls, [{ method: "push", path: "/categorias" }]);
        assert.deepEqual(events.map((event) => event.type), ["popstate"]);
    });
});

test("clicar novamente na rota atual não cria uma entrada duplicada, mas permite voltar ao topo", async () => {
    await withWindowMock("https://conecta-local.test/", ({ events, historyCalls }) => {
        navigateTo("/");

        assert.deepEqual(historyCalls, []);
        assert.deepEqual(events.map((event) => event.type), [APP_NAVIGATION_EVENT]);
    });
});

test("links externos continuam usando a navegação normal do navegador", async () => {
    await withWindowMock("https://conecta-local.test/", ({ mockWindow, events, historyCalls }) => {
        navigateTo("https://example.com");

        assert.deepEqual(mockWindow.locationAssignCalls, ["https://example.com/"]);
        assert.deepEqual(historyCalls, []);
        assert.deepEqual(events, []);
    });
});
