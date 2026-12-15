import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, LogOut, Menu, UserPlus, UserRound, X } from "lucide-react";
import AppLink from "@/components/public/app-link";
import InteractiveFillLink from "@/components/ui/interactive-fill-link";
import ServiceSearchInput from "@/components/public/service-search-input";
import usePublicCatalog from "@/hooks/use-public-catalog";
import { useAuth } from "@/hooks/use-auth";
import { navigateTo } from "@/lib/navigation";
import { Button } from "../ui/button";

function HeaderSearch({
    id, className, query, onQueryChange, onSubmit,
    services, loading, onFocus, onSelectService,
}) {
    return (
        <form className={className} role="search" aria-label="Buscar serviços no catálogo" onSubmit={onSubmit}>
            <ServiceSearchInput
                id={id}
                name="q"
                query={query}
                onQueryChange={onQueryChange}
                services={services}
                loading={loading}
                placeholder="Buscar serviços..."
                ariaLabel="Buscar serviços no catálogo"
                className="header-search-autocomplete"
                controlClassName="header-search-field"
                inputClassName="header-search-input"
                onFocus={onFocus}
                onSelectService={onSelectService}
                onViewAll={onSubmit}
            />
        </form>
    );
}

export default function SiteHeader({ active = "" }) {
    const { user, isLoading, logout } = useAuth();
    const [menuOpen, setMenuOpen] = useState(false);
    const [headerQuery, setHeaderQuery] = useState(() => new URLSearchParams(window.location.search).get("q") || "");
    const [searchEnabled, setSearchEnabled] = useState(false);
    const catalog = usePublicCatalog({ enabled: searchEnabled });
    const [accountMenuOpen, setAccountMenuOpen] = useState(false);
    const [logoutPending, setLogoutPending] = useState(false);
    const [logoutError, setLogoutError] = useState("");
    const accountMenuRef = useRef(null);
    const accountTriggerRef = useRef(null);
    const headerRef = useRef(null);
    const mobileMenuTriggerRef = useRef(null);
    const [isOverFooter, setIsOverFooter] = useState(false);

    useEffect(() => {
        function syncHeaderQuery() {
            setHeaderQuery(new URLSearchParams(window.location.search).get("q") || "");
        }

        function syncHeaderQueryFromPage(event) {
            if (typeof event.detail?.query === "string") setHeaderQuery(event.detail.query);
        }

        window.addEventListener("popstate", syncHeaderQuery);
        window.addEventListener("conecta-local:search-query-change", syncHeaderQueryFromPage);
        return () => {
            window.removeEventListener("popstate", syncHeaderQuery);
            window.removeEventListener("conecta-local:search-query-change", syncHeaderQueryFromPage);
        };
    }, []);

    useEffect(() => {
        const header = headerRef.current;
        const footer = document.querySelector(".site-footer");

        if (!header || !footer || typeof IntersectionObserver === "undefined") {
            return undefined;
        }

        let footerObserver;
        let resizeObserver;
        let syncFrame = 0;

        function syncFooterObserver() {
            window.cancelAnimationFrame(syncFrame);
            syncFrame = window.requestAnimationFrame(() => {
                const viewportHeight = Math.max(
                    1,
                    document.documentElement.clientHeight || window.innerHeight,
                );
                const headerHeight = Math.min(
                    header.getBoundingClientRect().height,
                    viewportHeight,
                );
                const bottomMargin = Math.max(0, viewportHeight - headerHeight);

                footerObserver?.disconnect();
                footerObserver = new IntersectionObserver(([entry]) => {
                    const next = Boolean(
                        entry?.isIntersecting && entry.intersectionRect.height > 0,
                    );
                    setIsOverFooter((current) => (current === next ? current : next));
                }, {
                    root: null,
                    rootMargin: `0px 0px -${bottomMargin}px 0px`,
                    threshold: 0,
                });

                footerObserver.observe(footer);
            });
        }

        syncFooterObserver();

        if (typeof ResizeObserver !== "undefined") {
            resizeObserver = new ResizeObserver(syncFooterObserver);
            resizeObserver.observe(header);
        }

        window.addEventListener("resize", syncFooterObserver, { passive: true });
        window.visualViewport?.addEventListener("resize", syncFooterObserver);

        return () => {
            window.cancelAnimationFrame(syncFrame);
            footerObserver?.disconnect();
            resizeObserver?.disconnect();
            window.removeEventListener("resize", syncFooterObserver);
            window.visualViewport?.removeEventListener("resize", syncFooterObserver);
        };
    }, []);

    useEffect(() => {
        if (!accountMenuOpen) return undefined;

        function closeOnOutsidePointer(event) {
            if (!accountMenuRef.current?.contains(event.target)) {
                setAccountMenuOpen(false);
            }
        }

        function handleMenuKeyboard(event) {
            if (!accountMenuRef.current?.contains(event.target)) return;

            if (event.key === "Escape") {
                setAccountMenuOpen(false);
                accountTriggerRef.current?.focus();
                return;
            }

            const menuItems = Array.from(accountMenuRef.current.querySelectorAll('[role="menuitem"]:not(:disabled)'));
            if (!menuItems.length) return;

            const activeIndex = menuItems.indexOf(document.activeElement);
            let nextIndex = null;

            if (event.key === "ArrowDown") {
                nextIndex = activeIndex < 0 ? 0 : (activeIndex + 1) % menuItems.length;
            } else if (event.key === "ArrowUp") {
                nextIndex = activeIndex < 0 ? menuItems.length - 1 : (activeIndex - 1 + menuItems.length) % menuItems.length;
            } else if (event.key === "Home") {
                nextIndex = 0;
            } else if (event.key === "End") {
                nextIndex = menuItems.length - 1;
            } else if (event.key === "Tab") {
                const leavingMenuForward = !event.shiftKey && activeIndex === menuItems.length - 1;
                const leavingMenuBackward = event.shiftKey && (activeIndex === 0 || event.target === accountTriggerRef.current);
                if (leavingMenuForward || leavingMenuBackward) setAccountMenuOpen(false);
            }

            if (nextIndex !== null) {
                event.preventDefault();
                menuItems[nextIndex].focus();
            }
        }

        document.addEventListener("pointerdown", closeOnOutsidePointer);
        document.addEventListener("keydown", handleMenuKeyboard);
        return () => {
            document.removeEventListener("pointerdown", closeOnOutsidePointer);
            document.removeEventListener("keydown", handleMenuKeyboard);
        };
    }, [accountMenuOpen]);

    useEffect(() => {
        if (!menuOpen) return undefined;

        function closeOnOutsidePointer(event) {
            if (!headerRef.current?.contains(event.target)) {
                setMenuOpen(false);
            }
        }

        function closeOnEscape(event) {
            if (event.key !== "Escape") return;
            setMenuOpen(false);
            mobileMenuTriggerRef.current?.focus();
        }

        document.addEventListener("pointerdown", closeOnOutsidePointer);
        document.addEventListener("keydown", closeOnEscape);
        return () => {
            document.removeEventListener("pointerdown", closeOnOutsidePointer);
            document.removeEventListener("keydown", closeOnEscape);
        };
    }, [menuOpen]);

    function submitHeaderSearch(event, queryOverride = headerQuery) {
        event?.preventDefault();

        const params = new URLSearchParams();
        const query = String(queryOverride || "").trim();
        if (query) params.set("q", query);

        const currentUrl = new URL(window.location.href);
        const currentPath = currentUrl.pathname.replace(/\/+$/, "") || "/";
        if (currentPath === "/servicos") {
            ["categoria", "cidade"].forEach((name) => {
                const value = currentUrl.searchParams.get(name);
                if (value) params.set(name, value);
            });
        }

        const search = params.toString();
        setMenuOpen(false);
        navigateTo(search ? `/servicos?${search}` : "/servicos");
    }

    function selectHeaderSuggestion(service) {
        setMenuOpen(false);
        if (service.isDemo) {
            submitHeaderSearch(undefined, service.title);
            return;
        }
        navigateTo(`/servicos/${encodeURIComponent(service.id)}`);
    }

    function closeMobileMenu() {
        setMenuOpen(false);
    }

    function closeServicesDropdown(event) {
        const details = event.currentTarget.closest("details");
        if (details) details.open = false;
        setMenuOpen(false);
    }

    async function handleLogout() {
        setLogoutError("");
        setLogoutPending(true);
        try {
            await logout();
            setAccountMenuOpen(false);
            setMenuOpen(false);
        } catch (error) {
            setLogoutError(error.message || "Não foi possível encerrar a sessão.");
        } finally {
            setLogoutPending(false);
        }
    }

    return (
        <>
            <a className="skip-link" href="#conteudo">
                Pular para o conteúdo
            </a>
            <header className="site-header" ref={headerRef} data-over-footer={isOverFooter ? "true" : undefined}>
                <div className="nav-shell flex w-full items-center px-4 sm:px-6 lg:px-8">
                    <AppLink to="/" className="brand" aria-label="AgiPerto — início" onClick={closeMobileMenu}>
                        <img className="brand-mark" src="/Logo AgiPerto com Ícone de Localização-sm-fund-soz.png" alt="" srcset="" />
                        <div className="brande-contect-txt">
                            <span className="brand-name">AgiPerto</span>
                            <span className="brand-txt">Agilidade que aproxima.</span>
                        </div>
                    </AppLink>

                    <nav className="desktop-nav" aria-label="Navegação principal">
                        <details
                            className="desktop-services-menu"
                            onBlur={(event) => {
                                if (!event.currentTarget.contains(event.relatedTarget)) {
                                    event.currentTarget.open = false;
                                }
                            }}
                        >
                            <summary aria-current={active === "servicos" || active === "categorias" ? "page" : undefined}>
                                Serviços
                                <ChevronDown size={15} aria-hidden="true" />
                            </summary>
                            <div className="services-menu-dropdown">
                                <AppLink to="/servicos" className="services-menu-item-dropdown" aria-current={active === "servicos" ? "page" : undefined} onClick={closeServicesDropdown}>
                                    Todos os serviços
                                </AppLink>
                                <AppLink to="/categorias" className="services-menu-item-dropdown" aria-current={active === "categorias" ? "page" : undefined} onClick={closeServicesDropdown}>
                                    Categorias
                                </AppLink>
                            </div>
                        </details>

                        <AppLink to="/?auth=demo&mode=register" className="desktop-provider-link">
                            Seja um profissional
                        </AppLink>
                    </nav>

                    <HeaderSearch id="desktop-header-search" className="header-search desktop-header-search" query={headerQuery}
                        onQueryChange={setHeaderQuery}
                        onSubmit={submitHeaderSearch}
                        services={catalog.services}
                        loading={catalog.loading}
                        onFocus={() => setSearchEnabled(true)}
                        onSelectService={selectHeaderSuggestion} />

                    <div className="header-account-area">
                        {isLoading ? (
                            <span className="account-session-placeholder" role="status" aria-label="Verificando sessão" />
                        ) : user ? (
                            <div className="account-menu" ref={accountMenuRef}>
                                <button
                                    ref={accountTriggerRef}
                                    type="button"
                                    className="account-menu-trigger"
                                    aria-label="Abrir menu da conta"
                                    aria-haspopup="menu"
                                    aria-expanded={accountMenuOpen}
                                    aria-controls="account-menu-dropdown"
                                    onClick={() => {
                                        setLogoutError("");
                                        setMenuOpen(false);
                                        setAccountMenuOpen((current) => !current);
                                    }}
                                >
                                    <span className="account-avatar" aria-hidden="true">
                                        <UserRound size={18} />
                                        {user.photoUrl && <img className="account-avatar-image" src={user.photoUrl} alt="" />}
                                    </span>
                                    <span className="account-menu-name">{user.publicName || user.fullName || "Minha conta"}</span>
                                    <ChevronDown className={accountMenuOpen ? "is-rotated" : ""} size={16} aria-hidden="true" />
                                </button>

                                {accountMenuOpen && (
                                    <div id="account-menu-dropdown" className="account-menu-dropdown" role="menu" aria-label="Menu da conta">
                                        <AppLink
                                            to="/?auth=demo"
                                            role="menuitem"
                                            className="minha_conta"
                                            onClick={() => {
                                                setAccountMenuOpen(false);
                                                setMenuOpen(false);
                                            }}
                                        >
                                            <UserRound size={16} aria-hidden="true" />
                                            Minha conta
                                        </AppLink>
                                        <Button type="button" variant="ghost" className="sair_minha_conta" role="menuitem" onClick={handleLogout} disabled={logoutPending}>
                                            <LogOut size={16} aria-hidden="true" />
                                            {logoutPending ? "Saindo..." : "Sair"}
                                        </Button>
                                        {logoutError && (
                                            <p className="account-menu-error" role="status">
                                                {logoutError}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="auth-actions" aria-label="Acesso à conta">
                                <InteractiveFillLink to="/?auth=demo&mode=login" className="nav-cta">
                                    <UserRound size={16} aria-hidden="true" />
                                    Entrar
                                </InteractiveFillLink>
                                <InteractiveFillLink to="/?auth=demo&mode=register" className="nav-cta nav-cta--secondary">
                                    <UserPlus size={16} aria-hidden="true" />
                                    Criar conta
                                </InteractiveFillLink>
                            </div>
                        )}
                    </div>

                    <button
                        ref={mobileMenuTriggerRef}
                        type="button"
                        title={menuOpen ? "Fechar menu" : "Abrir menu"}
                        className="mobile-menu-toggle"
                        aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
                        aria-expanded={menuOpen}
                        aria-controls="mobile-navigation"
                        onClick={() => {
                            setAccountMenuOpen(false);
                            setMenuOpen((current) => !current);
                        }}
                    >
                        {menuOpen ? <X size={23} aria-hidden="true" /> : <Menu size={23} aria-hidden="true" />}
                    </button>
                </div>

                <nav id="mobile-navigation" className={"mobile-nav" + (menuOpen ? " is-open" : "")} aria-label="Navegação móvel" aria-hidden={!menuOpen}>
                    <section className="mobile-nav-group mobile-nav-group--navigation" aria-label="Explorar">
                        <span className="mobile-nav-group-label">Explorar</span>
                        <div className="mobile-nav-links">
                            <details className="mobile-services-menu">
                                <summary>
                                    Serviços
                                    <ChevronDown size={15} aria-hidden="true" />
                                </summary>
                                <div className="mobile-services-dropdown">
                                    <AppLink to="/servicos" className="service-mobile" aria-current={active === "servicos" ? "page" : undefined} onClick={closeServicesDropdown}>
                                        Todos os serviços
                                    </AppLink>
                                    <AppLink to="/categorias" className="service-mobile" aria-current={active === "categorias" ? "page" : undefined} onClick={closeServicesDropdown}>
                                        Categorias
                                    </AppLink>
                                </div>
                            </details>

                            <AppLink className="mobile-nav-link mobile-nav-link--professional" to="/?auth=demo&mode=register" onClick={closeMobileMenu}>
                                Seja um profissional <ArrowRight size={16} aria-hidden="true" />
                            </AppLink>
                        </div>
                    </section>

                    <section className="mobile-nav-group mobile-nav-group--search" aria-label="Pesquisar">
                        <span className="mobile-nav-group-label">Pesquisar</span>
                        <HeaderSearch id="mobile-header-search" className="header-search mobile-header-search" query={headerQuery}
                        onQueryChange={setHeaderQuery}
                        onSubmit={submitHeaderSearch}
                        services={catalog.services}
                        loading={catalog.loading}
                        onFocus={() => setSearchEnabled(true)}
                        onSelectService={selectHeaderSuggestion} />
                    </section>

                    {!isLoading && !user && (
                        <section className="mobile-nav-group mobile-nav-group--account" aria-label="Acesso à conta">
                            <span className="mobile-nav-group-label">Sua conta</span>
                            <div className="mobile-nav-auth-actions">
                                <InteractiveFillLink className="mobile-nav-auth-link mobile-nav-auth-link--secondary" to="/?auth=demo&mode=login" onClick={closeMobileMenu}>
                                    Entrar
                                </InteractiveFillLink>
                                <InteractiveFillLink className="mobile-nav-auth-link" to="/?auth=demo&mode=register" onClick={closeMobileMenu}>
                                    Criar conta
                                </InteractiveFillLink>
                            </div>
                        </section>
                    )}

                    {logoutError && (
                        <p className="account-menu-error" role="status">
                            {logoutError}
                        </p>
                    )}
                </nav>
            </header>
        </>
    );
}
