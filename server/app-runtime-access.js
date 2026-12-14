/**
 * Controls whether the Conecta Local business backend may run in this Vercel
 * environment. Preview remains enabled for the academic development workflow.
 * Production requires an explicit fail-closed opt-in environment variable.
 */
export function isApplicationRuntimeEnabled(env = {}) {
    if (env.VERCEL_ENV === "preview") return true;

    return env.VERCEL_ENV === "production"
        && env.CONECTA_LOCAL_PRODUCTION_ENABLED === "true";
}
