export const LOGIN_PROGRESS = Object.freeze({
    IDLE: "idle",
    ENTERING: "entering",
    ALMOST: "almost",
    READY: "ready",
});

export const LOGIN_READY_DISPLAY_MS = 700;

const LOGIN_PROGRESS_LABELS = Object.freeze({
    [LOGIN_PROGRESS.IDLE]: "Entrar na área profissional",
    [LOGIN_PROGRESS.ENTERING]: "Entrando...",
    [LOGIN_PROGRESS.ALMOST]: "Quase lá...",
    [LOGIN_PROGRESS.READY]: "Pronto!",
});

export function getLoginSubmitLabel(progress) {
    return LOGIN_PROGRESS_LABELS[progress] || LOGIN_PROGRESS_LABELS[LOGIN_PROGRESS.IDLE];
}

export function shouldShowLoginSubmitArrow(progress) {
    return progress === LOGIN_PROGRESS.IDLE;
}
