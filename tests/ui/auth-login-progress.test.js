import test from "node:test";
import assert from "node:assert/strict";
import {
    LOGIN_PROGRESS,
    LOGIN_READY_DISPLAY_MS,
    getLoginSubmitLabel,
    shouldShowLoginSubmitArrow,
} from "../../src/lib/auth-login-progress.js";

test("o botão de login apresenta as etapas de progresso em ordem compreensível", () => {
    assert.equal(getLoginSubmitLabel(LOGIN_PROGRESS.IDLE), "Entrar na área profissional");
    assert.equal(getLoginSubmitLabel(LOGIN_PROGRESS.ENTERING), "Entrando...");
    assert.equal(getLoginSubmitLabel(LOGIN_PROGRESS.ALMOST), "Quase lá...");
    assert.equal(getLoginSubmitLabel(LOGIN_PROGRESS.READY), "Pronto!");
});

test("um estado desconhecido retorna ao rótulo padrão sem exibir texto de carregamento incorreto", () => {
    assert.equal(getLoginSubmitLabel("unknown"), "Entrar na área profissional");
    assert.equal(getLoginSubmitLabel(null), "Entrar na área profissional");
});

test("a confirmação visual de sucesso permanece disponível por pelo menos 700 ms", () => {
    assert.equal(LOGIN_READY_DISPLAY_MS, 700);
});

 
test("a seta aparece somente no estado normal e some durante todas as etapas de feedback", () => {
    assert.equal(shouldShowLoginSubmitArrow(LOGIN_PROGRESS.IDLE), true);
    assert.equal(shouldShowLoginSubmitArrow(LOGIN_PROGRESS.ENTERING), false);
    assert.equal(shouldShowLoginSubmitArrow(LOGIN_PROGRESS.ALMOST), false);
    assert.equal(shouldShowLoginSubmitArrow(LOGIN_PROGRESS.READY), false);
});
