import test from "node:test";
import assert from "node:assert/strict";
import { resolvePageMetadata } from "../../src/lib/page-metadata.js";

test("defines unique metadata for stable public routes", () => {
    const routes = ["/", "/servicos", "/categorias", "/profissionais"];
    const metadata = routes.map(resolvePageMetadata);

    assert.equal(new Set(metadata.map((item) => item.title)).size, routes.length);
    assert.ok(metadata.every((item) => item.description.length >= 50));
    assert.ok(metadata.every((item) => item.robots === "index, follow"));
});

test("canonicalizes catalog filters and prevents filtered result pages from indexing", () => {
    const metadata = resolvePageMetadata("/servicos?q=eletricista&cidade=Capelinha");
    assert.equal(metadata.canonical, "/servicos");
    assert.equal(metadata.robots, "noindex, follow");
});

test("marks demo authentication and POC routes as non-indexable", () => {
    assert.equal(resolvePageMetadata("/?auth=demo").robots, "noindex, nofollow");
    assert.equal(resolvePageMetadata("/?poc=01").robots, "noindex, nofollow");
});

test("keeps public detail routes indexable with a clean canonical URL", () => {
    const service = resolvePageMetadata("/servicos/servico-123?utm_source=share");
    const professional = resolvePageMetadata("/profissionais/profissional-123");
    assert.equal(service.robots, "index, follow");
    assert.equal(service.canonical, "/servicos/servico-123");
    assert.equal(professional.robots, "index, follow");
});

test("marks unknown routes as non-indexable", () => {
    assert.equal(resolvePageMetadata("/rota-inexistente").robots, "noindex, nofollow");
});
