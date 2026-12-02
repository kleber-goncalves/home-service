import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { getInteractiveFillGeometry } from "../../src/lib/interactive-fill.js";

test("calcula um círculo que cobre os quatro cantos a partir do centro", () => {
    const result = getInteractiveFillGeometry(100, 40, 50, 20);

    assert.deepEqual(result, { x: 50, y: 20, size: 108 });
    assert.ok(result.size / 2 >= Math.hypot(50, 20));
});

test("aumenta o diâmetro quando a origem está próxima de um canto", () => {
    const result = getInteractiveFillGeometry(100, 40, 0, 0);

    assert.deepEqual(result, { x: 0, y: 0, size: 216 });
    assert.ok(result.size / 2 >= Math.hypot(100, 40));
});

test("limita coordenadas à área do botão", () => {
    const result = getInteractiveFillGeometry(100, 40, -12, 58);

    assert.deepEqual(result, { x: 0, y: 40, size: 216 });
});

test("usa o centro quando as coordenadas não são números válidos", () => {
    const result = getInteractiveFillGeometry(100, 40, Number.NaN, Number.POSITIVE_INFINITY);

    assert.deepEqual(result, { x: 50, y: 20, size: 108 });
});

test("retorna geometria vazia para dimensões inválidas", () => {
    assert.deepEqual(getInteractiveFillGeometry(0, 40, 10, 10), { x: 0, y: 0, size: 0 });
    assert.deepEqual(getInteractiveFillGeometry(Number.NaN, 40, 10, 10), { x: 0, y: 0, size: 0 });
});


test("CSS mostra o preenchimento radial em hover e foco como fallback visual", async () => {
    const css = await readFile(new URL("../../src/index.css", import.meta.url), "utf8");

    assert.match(css, /@media \\(hover: hover\\) and \\(pointer: fine\\)/);
    assert.match(css, /:focus-visible:not\\(:disabled\\)/);
    assert.match(css, /clip-path: circle\\(var\\(--ui-fill-radius/);
    assert.match(css, /ui-button\\[data-fill-active="true"\\]/);
});
