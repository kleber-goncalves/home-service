export const APP_NAVIGATION_EVENT = "conecta-local:navigate";

export function navigateTo(path, { replace = false, scroll = true } = {}) {
    const url = new URL(path, window.location.origin);
    if (url.origin !== window.location.origin) {
        window.location.assign(url);
        return;
    }

    const nextPath = url.pathname + url.search + url.hash;
    const currentPath = window.location.pathname + window.location.search + window.location.hash;
    const routeChanged = nextPath !== currentPath;

    if (routeChanged) {
        if (replace) window.history.replaceState({}, "", nextPath);
        else window.history.pushState({}, "", nextPath);

        window.dispatchEvent(new PopStateEvent("popstate"));
    } else if (replace) {
        window.history.replaceState({}, "", nextPath);
    }

    if (scroll) {
        window.dispatchEvent(new CustomEvent(APP_NAVIGATION_EVENT, {
            detail: { hash: url.hash },
        }));
    }
}

export function getCurrentRoute() {
    return window.location.pathname + window.location.search + window.location.hash;
}
