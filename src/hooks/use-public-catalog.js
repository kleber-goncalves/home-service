import { useEffect, useSyncExternalStore } from "react";
import {
    getPublicCatalogSnapshot,
    refreshPublicCatalogIfStale,
    subscribeToPublicCatalog,
} from "@/services/public-catalog-store";

export default function usePublicCatalog() {
    const catalog = useSyncExternalStore(
        subscribeToPublicCatalog,
        getPublicCatalogSnapshot,
        getPublicCatalogSnapshot,
    );

    useEffect(() => {
        void refreshPublicCatalogIfStale();
    }, []);

    return catalog;
}
