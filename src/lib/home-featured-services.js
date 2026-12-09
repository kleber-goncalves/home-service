export const HOME_FEATURED_SERVICES_LIMIT = 3;

export function selectHomeFeaturedServices({
    hasSpreadsheetAccess = false,
    realServices = [],
    demoServices = [],
} = {}) {
    const sourceServices = hasSpreadsheetAccess ? realServices : demoServices;
    return Array.isArray(sourceServices)
        ? sourceServices.slice(0, HOME_FEATURED_SERVICES_LIMIT)
        : [];
}
