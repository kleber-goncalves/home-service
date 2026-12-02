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

test("Motion controla a expansão e a retração radial sem fallback de hover", async () => {
    const hook = await readFile(new URL("../../src/hooks/use-interactive-fill.js", import.meta.url), "utf8");
    const css = await readFile(new URL("../../src/index.css", import.meta.url), "utf8");

    assert.match(hook, /import \{ animate \} from "framer-motion"/);
    assert.match(hook, /animate\(/);
    assert.match(hook, /const radius = active \? size \/ 2 : 0/);
    assert.match(hook, /querySelector\("\.ui-interactive-fill-circle"\)/);
    assert.match(hook, /if \(!fill\) return/);
    assert.match(hook, /clipPath: "circle\("/);
    assert.match(hook, /prefers-reduced-motion: reduce/);
    assert.match(css, /ui-button\[data-fill-active="true"\]/);
    assert.match(css, /\.ui-interactive-fill-link \.ui-interactive-fill-position/);
    assert.match(css, /\.ui-interactive-fill-link > \.ui-interactive-fill-content\s*\{\s*display: contents;/);
    assert.doesNotMatch(css, /\.ui-interactive-fill-link::before/);
    assert.doesNotMatch(css, /@property --ui-fill-radius/);
    assert.doesNotMatch(css, /@media \(hover: hover\) and \(pointer: fine\)/);
    assert.doesNotMatch(css, /transition:\s*clip-path/);
});

test("Button e AppLink expõem opções de cor e duração por instância", async () => {
    const button = await readFile(new URL("../../src/components/ui/button.jsx", import.meta.url), "utf8");
    const link = await readFile(new URL("../../src/components/public/app-link.jsx", import.meta.url), "utf8");

    for (const source of [button, link]) {
        assert.match(source, /fillColor/);
        assert.match(source, /fillTextColor/);
        assert.match(source, /fillDuration/);
        assert.match(source, /fillEase/);
    }
});

test("AppLink usa a mesma camada radial do Button e mantém o wrapper de conteúdo sem caixa", async () => {
    const appLink = await readFile(new URL("../../src/components/public/app-link.jsx", import.meta.url), "utf8");
    const compatibilityLink = await readFile(new URL("../../src/components/ui/interactive-fill-link.jsx", import.meta.url), "utf8");

    assert.match(appLink, /useInteractiveFill/);
    assert.match(appLink, /ui-interactive-fill-link/);
    assert.match(appLink, /ui-interactive-fill-position/);
    assert.match(appLink, /ui-interactive-fill-circle/);
    assert.match(appLink, /ui-interactive-fill-content/);
    assert.match(appLink, /\{children\}/);
    assert.match(compatibilityLink, /export default AppLink/);
    assert.match(compatibilityLink, /export default AppLink/);
});
