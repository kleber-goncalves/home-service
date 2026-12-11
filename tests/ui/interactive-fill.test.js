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

test("o preenchimento radial usa transições curtas em interações touch", async () => {
    const hook = await readFile(new URL("../../src/hooks/use-interactive-fill.js", import.meta.url), "utf8");

    assert.match(hook, /event\.pointerType === "touch" \? 0\.14 : undefined/);
    assert.match(hook, /setActive\(focusActiveRef\.current, 0\.12\)/);
    assert.match(hook, /durationOverride \?\? duration/);
});

test("controles mobile recebem feedback de pressionamento e áreas de toque ampliadas", async () => {
    const css = await readFile(new URL("../../src/index.css", import.meta.url), "utf8");

    assert.match(css, /@media \(hover: none\), \(pointer: coarse\), \(max-width: 760px\)/);
    assert.match(css, /\):active\s*\{\s*filter: brightness\(0\.94\)/);
    assert.match(css, /\.professional-service-filter\s*\{\s*min-height: 44px/);
    assert.match(css, /\.professional-service-search-clear\s*\{\s*right: 0;\s*width: 44px;\s*height: 44px/);
    assert.match(css, /\.public-profile-selected-actions button\s*\{\s*width: 44px;\s*height: 44px/);
    assert.match(css, /\.image-editor-aspect-button\s*\{\s*min-height: 44px/);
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


test("painel profissional disponibiliza um botão mobile conectado à navegação lateral", async () => {
    const page = await readFile(new URL("../../src/pages/ProfessionalDashboardPage.jsx", import.meta.url), "utf8");
    const css = await readFile(new URL("../../src/index.css", import.meta.url), "utf8");

    assert.match(page, /professional-dashboard-menu-toggle/);
    assert.match(page, /aria-controls="professional-dashboard-navigation"/);
    assert.match(page, /aria-expanded={mobileMenuOpen}/);
    assert.ok(page.includes("onClick={() => setMobileMenuOpen((open) => !open)}"));
    assert.match(page, /role={mobileMenuOpen \? "dialog" : undefined}/);
    assert.match(page, /aria-modal={mobileMenuOpen \? "true" : undefined}/);
    assert.match(page, /className="professional-dashboard-page-heading-top"[\s\S]*?className="professional-dashboard-menu-toggle"[\s\S]*?className="professional-dashboard-page-heading-copy"/);
    assert.equal(page.includes("professional-dashboard-topbar"), false);
    assert.match(css, /\.professional-dashboard-menu-toggle\s*\{\s*display: none;/);
    assert.match(css, /@media \(max-width: 780px\)[\s\S]*?\.professional-dashboard-menu-toggle\s*\{[\s\S]*?display: grid/);
    assert.match(css, /\.professional-dashboard-page-heading-top\s*\{\s*min-width: 0;/);
    assert.match(css, /@media \(max-width: 780px\)[\s\S]*?\.professional-dashboard-page-heading-top\s*\{[\s\S]*?display: flex;[\s\S]*?width: 100%/);
    assert.match(css, /\.professional-dashboard-menu-toggle\s*\{[\s\S]*?width: 44px;[\s\S]*?height: 44px;/);
});

test("navegação lateral profissional usa Button secondary e preserva alinhamento e estados", async () => {
    const page = await readFile(new URL("../../src/pages/ProfessionalDashboardPage.jsx", import.meta.url), "utf8");
    const button = await readFile(new URL("../../src/components/ui/button.jsx", import.meta.url), "utf8");
    const css = await readFile(new URL("../../src/index.css", import.meta.url), "utf8");

    assert.match(page, /<Button[\s\S]*?variant="secondary"[\s\S]*?className=\{["']professional-dashboard-nav-item/);
    assert.match(page, /aria-current=\{activeSection === item\.id \? "page" : undefined\}/);
    assert.match(page, /onClick=\{\(\) => navigateTo\(item\.id\)\}/);
    assert.match(button, /secondary: "ui-button--secondary"/);
    assert.match(css, /\.professional-dashboard-nav-item\s*\{[\s\S]*?width: 100%;[\s\S]*?justify-content: flex-start;/);
    assert.match(css, /\.professional-dashboard-nav-item > \.ui-button-content\s*\{[\s\S]*?flex: 1;[\s\S]*?justify-content: flex-start;/);
    assert.match(css, /\.ui-button--secondary,\s*\.ui-button--outline\s*\{[\s\S]*?--ui-fill-background: #1558d6;[\s\S]*?--ui-fill-foreground: #ffffff;/);
    assert.match(css, /\.professional-dashboard-nav-item\.is-active\s*\{[\s\S]*?color: #fff;[\s\S]*?background: #1558d6;[\s\S]*?font-weight: 800;/);
});

test("tela de carregamento usa morph AgiPerto e mensagens acompanham as etapas reais", async () => {
    const page = await readFile(new URL("../../src/pages/AuthDemoPage.jsx", import.meta.url), "utf8");
    const morph = await readFile(new URL("../../src/components/ui/morph-loading.jsx", import.meta.url), "utf8");
    const css = await readFile(new URL("../../src/index.css", import.meta.url), "utf8");

    assert.match(page, /import MorphLoading from "@\/components\/ui\/morph-loading"/);
    assert.match(page, /src="\/Logo AgiPerto com Ícone de Localização-sm-fund-soz\.png"/);
    assert.match(page, /<MorphLoading size="lg" className="auth-loading-morph" \/>/);
    assert.match(page, /pageLoading !== authLoading/);
    assert.match(page, /title: "Carregando\.\.\."/);
    assert.match(page, /title: "Quase lá\.\.\."/);
    assert.match(page, /title: "Pronto!"/);
    assert.match(page, /setTimeout\(\(\) => setShowReadyTransition\(false\), 560\)/);
    assert.match(page, /role="status" aria-live="polite" aria-atomic="true"/);
    assert.match(page, /authLoading \? "is-pending" : "is-complete"/);
    assert.match(page, /pageLoading \? "is-pending" : "is-complete"/);

    assert.match(morph, /const SHAPES = \[0, 1, 2, 3\]/);
    assert.match(morph, /animationDelay: `\$\{shape \* 0\.18\}s`/);
    assert.match(morph, /aria-hidden="true"/);
    for (const index of [0, 1, 2, 3]) {
        assert.match(css, new RegExp(`@keyframes morph-${index}\\s*\\{`));
    }
    assert.match(css, /\.auth-loading-page\s*\{[\s\S]*?min-height: 100svh;/);
    assert.match(css, /\.auth-loading-brand-mark\s*\{[\s\S]*?object-fit: contain;/);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.morph-loading__shape/);
});

test("menu mobile controla Escape, ciclo de foco e ocultação quando fechado", async () => {
    const page = await readFile(new URL("../../src/pages/ProfessionalDashboardPage.jsx", import.meta.url), "utf8");
    const css = await readFile(new URL("../../src/index.css", import.meta.url), "utf8");

    assert.match(page, /event\.key === "Escape"/);
    assert.match(page, /event\.key !== "Tab"/);
    assert.match(page, /document\.body\.style\.overflow = "hidden"/);
    assert.match(page, /mobileMenuToggleRef\.current\?\.focus\(\)/);
    assert.match(css, /\.professional-dashboard-sidebar\s*\{[\s\S]*?visibility: hidden;[\s\S]*?transition:\s*transform 190ms ease,\s*visibility 0s linear 190ms;/);
    assert.match(css, /\.professional-dashboard-sidebar\.is-open\s*\{[\s\S]*?visibility: visible;/);
});

test("filtros de serviços aparecem em duas colunas no mobile sem rolagem horizontal", async () => {
    const css = await readFile(new URL("../../src/index.css", import.meta.url), "utf8");
    const desktopStart = css.indexOf(".professional-service-filters {");
    const desktopEnd = css.indexOf(".professional-service-filter {", desktopStart);
    const mobileStart = css.indexOf("@media (max-width: 620px) {", desktopStart);
    const mobileEnd = css.indexOf(".professional-service-list-heading {", mobileStart);
    const desktopFilters = css.slice(desktopStart, desktopEnd);
    const mobileFilters = css.slice(
        mobileStart + "@media (max-width: 620px) {".length,
        mobileEnd,
    );
    const mobileGroupStart = mobileFilters.indexOf(".professional-service-filters {");
    const mobileButtonStart = mobileFilters.indexOf(".professional-service-filter {");
    const mobileGroup = mobileFilters.slice(mobileGroupStart, mobileButtonStart);
    const mobileButton = mobileFilters.slice(mobileButtonStart);

    assert.ok(desktopFilters.includes("display: flex;"));
    assert.ok(mobileGroup.includes("display: grid;"));
    assert.ok(mobileGroup.includes("grid-template-columns: repeat(2, minmax(0, 1fr));"));
    assert.ok(mobileGroup.includes("overflow: visible;"));
    assert.equal(mobileGroup.includes("overflow-x: auto;"), false);
    assert.ok(mobileButton.includes("width: 100%;"));
    assert.ok(mobileButton.includes("min-height: 44px;"));
    assert.ok(mobileButton.includes("justify-content: space-between;"));
});

test("categorias da homepage quebram em novas linhas no mobile sem rolagem horizontal", async () => {
    const css = await readFile(new URL("../../src/index.css", import.meta.url), "utf8");
    const component = await readFile(new URL("../../src/components/home/category-featured-services.jsx", import.meta.url), "utf8");
    const desktopStart = css.indexOf(".category-featured-tabs {");
    const mobileStart = css.indexOf("@media (max-width: 640px) {", desktopStart);
    const mobileEnd = css.indexOf(".category-featured-grid {", mobileStart);
    const desktopTabs = css.slice(desktopStart, css.indexOf(".category-featured-tab {", desktopStart));
    const mobileTabs = css.slice(mobileStart, mobileEnd);
    const mobileGroupStart = mobileTabs.indexOf(".category-featured-tabs {");
    const mobileButtonStart = mobileTabs.indexOf(".category-featured-tab {", mobileGroupStart);
    const mobileIconStart = mobileTabs.indexOf(".category-featured-tab > svg", mobileButtonStart);
    const mobileLabelStart = mobileTabs.indexOf(".category-featured-tab > span", mobileIconStart);
    const mobileGroup = mobileTabs.slice(mobileGroupStart, mobileButtonStart);
    const mobileButton = mobileTabs.slice(mobileButtonStart, mobileIconStart);
    const mobileIcon = mobileTabs.slice(mobileIconStart, mobileLabelStart);

    assert.ok(desktopTabs.includes("display: flex;"));
    assert.ok(mobileGroup.includes("display: flex;"));
    assert.ok(mobileGroup.includes("flex-wrap: wrap;"));
    assert.ok(mobileGroup.includes("overflow: visible;"));
    assert.ok(mobileGroup.includes("margin-right: 0;"));
    assert.equal(mobileGroup.includes("overflow-x: auto;"), false);
    assert.ok(mobileButton.includes("flex: 0 1 auto;"));
    assert.ok(mobileButton.includes("min-height: 44px;"));
    assert.ok(mobileButton.includes("white-space: normal;"));
    assert.ok(mobileIcon.includes("width: 19px;"));
    assert.ok(mobileIcon.includes("height: 19px;"));
    assert.match(component, /role="tablist"/);
    assert.match(component, /role="tab"/);
    assert.match(component, /aria-selected={isSelected}/);
});

test("links do menu mobile de serviços usam a configuração azul do preenchimento radial", async () => {
    const header = await readFile(new URL("../../src/components/home/site-header.jsx", import.meta.url), "utf8");
    const css = await readFile(new URL("../../src/index.css", import.meta.url), "utf8");
    const dropdownStart = header.indexOf('<div className="mobile-services-dropdown">');

    assert.notEqual(dropdownStart, -1, "O submenu mobile de serviços deve existir.");

    const dropdownEnd = header.indexOf("</div>", dropdownStart);
    assert.ok(dropdownEnd > dropdownStart, "O submenu mobile deve estar corretamente fechado.");

    const dropdownMarkup = header.slice(dropdownStart, dropdownEnd);
    const links = dropdownMarkup.split("<AppLink ").slice(1).map((markup) => markup.split(">")[0]);
    assert.equal(links.length, 2, "O submenu deve oferecer os dois links esperados.");

    for (const props of links) {
        assert.ok(props.includes('className="service-mobile"'));
        assert.equal(props.split("className=").length - 1, 1, "Cada link deve ter apenas um className.");
    }

    const fillRuleStart = css.indexOf(".ui-interactive-fill-link.service-mobile");
    assert.notEqual(fillRuleStart, -1, "A classe mobile deve ter uma regra própria para o efeito radial.");

    const fillRuleEnd = css.indexOf("}", fillRuleStart);
    const fillRule = css.slice(fillRuleStart, fillRuleEnd);

    assert.ok(fillRule.includes("--ui-fill-background: #1558d6;"));
    assert.ok(fillRule.includes("--ui-fill-foreground: #fff;"));
});

test("header adapta contraste quando o footer cruza a área da navegação", async () => {
    const header = await readFile(new URL("../../src/components/home/site-header.jsx", import.meta.url), "utf8");
    const footer = await readFile(new URL("../../src/components/public/site-footer.jsx", import.meta.url), "utf8");
    const css = await readFile(new URL("../../src/index.css", import.meta.url), "utf8");

    assert.ok(header.includes('document.querySelector(".site-footer")'));
    assert.ok(header.includes("new IntersectionObserver(([entry]) =>"));
    assert.ok(header.includes("new ResizeObserver(syncFooterObserver)"));
    assert.ok(header.includes("rootMargin: `0px 0px -${bottomMargin}px 0px`"));
    assert.ok(header.includes('data-over-footer={isOverFooter ? "true" : undefined}'));
    assert.ok(footer.includes('className="site-footer"'));

    assert.ok(css.includes("--site-footer-background: #0d2342;"));
    assert.match(css, /\.site-footer\s*\{[\s\S]*?background: var\(--site-footer-background\);/);
    assert.match(css, /\.site-header\[data-over-footer="true"\]\s*\{\s*background:\s*linear-gradient\(rgba\(151, 220, 255, 0\.784\) 0%, rgb\(250, 253, 234\) 100%\);/);
    assert.match(css, /\.site-header\[data-over-footer="true"\] \.brande-contect-txt/);
    assert.match(css, /\.site-header\[data-over-footer="true"\] \.desktop-nav > a/);
    assert.match(css, /\.site-header\[data-over-footer="true"\] \.mobile-menu-toggle/);
    assert.match(css, /\.site-header\[data-over-footer="true"\] \.mobile-nav a:not\(\.service-mobile\)/);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.site-header \.mobile-nav\s*\{\s*transition: none;/);
});

test("formulário de serviço apresenta grupos claros e mantém os controles essenciais", async () => {
    const dialog = await readFile(new URL("../../src/components/professional/services/professional-service-form-dialog.jsx", import.meta.url), "utf8");
    const css = await readFile(new URL("../../src/index.css", import.meta.url), "utf8");

    for (const section of ["Dados do serviço", "Preço", "Área de atendimento"]) {
        assert.ok(dialog.includes(section), `A seção "${section}" deve estar visível.`);
    }

    for (const control of [
        'id="service-form-title"',
        'id="service-form-category"',
        'id="service-form-description"',
        'id="service-form-price-mode"',
        'id="service-form-price-value"',
        "CityPicker",
        "{open && <CityPicker",
        'mode="multiple"',
        "initialSelectedCities={initialSelectedCities}",
        "allowCep",
        "serviceFormError.message",
        "showDiscardConfirmation",
        "Cadastrar serviço",
        "Salvar alterações",
    ]) {
        assert.ok(dialog.includes(control), `O formulário deve preservar: ${control}`);
    }

    assert.ok(dialog.includes('role="alert"'));
    assert.ok(dialog.includes("selectedCityCount === 0"));
    assert.ok(dialog.includes("initialSelectedCities={initialSelectedCities}"));
    assert.ok(dialog.includes("handleCityChange"));
    assert.ok(dialog.includes("variant=\"ghost\" onClick={requestClose}"));
    assert.match(css, /\.service-form-dialog__footer \.ui-button\s*\{[\s\S]*?min-height: 44px;/);

    assert.match(css, /\.service-form-dialog__section\s*\{[\s\S]*?border-bottom: 1px solid #edf1f6;/);
    assert.match(css, /\.service-form-dialog__selection-count\s*\{/);
    assert.match(css, /\.city-picker__selected\s*\{[\s\S]*?flex-wrap: wrap;/);
    assert.match(css, /\.city-picker__results\s*\{[\s\S]*?max-height: 230px;/);
    assert.match(css, /@media \(max-width: 700px\)[\s\S]*?\.service-form-dialog__body \.demo-new-service-fields,[\s\S]*?grid-template-columns: minmax\(0, 1fr\);/);
    assert.match(css, /@media \(max-width: 380px\)[\s\S]*?\.service-form-dialog__footer\s*\{[\s\S]*?flex-direction: column-reverse;/);
});

test("menus Select usam o portal do diálogo e preservam o seletor público de categorias", async () => {
    const select = await readFile(new URL("../../src/components/ui/select.jsx", import.meta.url), "utf8");
    const dialog = await readFile(new URL("../../src/components/ui/dialog.jsx", import.meta.url), "utf8");
    const dialogContext = await readFile(new URL("../../src/contexts/dialog-portal-context.js", import.meta.url), "utf8");
    const servicesPage = await readFile(new URL("../../src/pages/ServicesPage.jsx", import.meta.url), "utf8");
    const css = await readFile(new URL("../../src/index.css", import.meta.url), "utf8");

    assert.match(css, /\.service-form-dialog\s*\{[^}]*max-height:\s*min\(90dvh,\s*820px\);[^}]*overflow:\s*visible;/);
    assert.match(css, /\.service-form-dialog__body\s*\{[^}]*overflow-y:\s*auto;/);
    assert.match(css, /\.ui-select-content\s*\{[\s\S]*?z-index:\s*10000;/);
    assert.match(dialog, /DialogPortalContext\.Provider value=\{dialogRef\}/);
    assert.match(dialog, /@\/contexts\/dialog-portal-context/);
    assert.match(select, /@\/contexts\/dialog-portal-context/);
    assert.match(dialogContext, /createContext\(null\)/);
    assert.match(select, /useContext, useEffect, useState/);
    assert.match(select, /const portalContainer = container \?\? \(dialogRef \? dialogContainer : undefined\)/);
    assert.match(select, /<SelectPrimitive\.Portal container=\{portalContainer\}>/);
    assert.match(servicesPage, /<SelectTrigger id="services-category">/);
    assert.match(servicesPage, /@\/components\/ui\/select/);
});


test("footer mobile recolhe o diretório com um controle acessível e preserva o desktop aberto", async () => {
    const footer = await readFile(new URL("../../src/components/public/site-footer.jsx", import.meta.url), "utf8");
    const css = await readFile(new URL("../../src/index.css", import.meta.url), "utf8");

    assert.match(footer, /useEffect, useLayoutEffect, useRef, useState/);
    assert.match(footer, /const FOOTER_MOBILE_QUERY = "\(max-width: 760px\)"/);
    assert.match(footer, /window\.matchMedia\(FOOTER_MOBILE_QUERY\)/);
    assert.match(footer, /setMobileDetailsExpanded\(!matches\)/);
    assert.match(footer, /aria-controls="site-footer-details"/);
    assert.match(footer, /aria-expanded=\{isDirectoryExpanded\}/);
    assert.match(footer, /aria-hidden=\{!isDirectoryExpanded\}/);
    assert.match(footer, /inert=\{!isDirectoryExpanded\}/);
    assert.match(footer, /id="site-footer-details"/);
    assert.match(footer, /"Mais informações"/);
    assert.match(footer, /"Ocultar informações"/);
    assert.match(footer, /ScrollTrigger\.refresh\(\)/);
    assert.match(footer, /isMobileCollapsed \? " is-mobile-collapsed" : ""/);

    assert.match(css, /\.footer-mobile-toggle\s*\{\s*display: none;/);
    assert.match(css, /\.footer-mobile-details\s*\{\s*display: block;/);
    assert.match(css, /@media \(max-width: 760px\)[\s\S]*?\.footer-mobile-toggle\s*\{[\s\S]*?display: flex;/);
    assert.match(css, /\.footer-mobile-details\s*\{[\s\S]*?grid-template-rows: 0fr;[\s\S]*?opacity: 0;/);
    assert.match(css, /\.footer-mobile-details\.is-expanded\s*\{[\s\S]*?grid-template-rows: 1fr;[\s\S]*?opacity: 1;/);
    assert.match(css, /\.footer-mobile-details-inner\s*\{[\s\S]*?overflow: hidden;/);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.footer-mobile-details,[\s\S]*?transition: none;/);
});
