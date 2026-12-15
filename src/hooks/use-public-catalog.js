import { useEffect, useSyncExternalStore } from "react";
import {
    getPublicCatalogSnapshot,
    refreshPublicCatalogIfStale,
    subscribeToPublicCatalog,
} from "@/services/public-catalog-store";

export default function usePublicCatalog({ enabled = true } = {}) {
    const catalog = useSyncExternalStore(
        subscribeToPublicCatalog,
        getPublicCatalogSnapshot,
        getPublicCatalogSnapshot,
    );

    useEffect(() => {
        if (enabled) void refreshPublicCatalogIfStale();
    }, [enabled]);

    return catalog;
}
