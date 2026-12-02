import { useState } from "react";
import { ImageOff } from "lucide-react";
import Skeleton from "@/components/ui/skeleton";

export default function ServiceImage({
    image,
    alt,
    className = "",
    placeholderClassName = "",
    loading = "lazy",
}) {
    const [imageState, setImageState] = useState({ url: "", status: "loading" });
    const url = typeof image === "string" ? image : image?.url;
    const currentStatus = imageState.url === url ? imageState.status : "loading";

    if (!url || currentStatus === "error") {
        const message = currentStatus === "error"
            ? "Não foi possível carregar a imagem"
            : "Sem imagem cadastrada";

        return (
            <div
                className={`service-image-placeholder ${placeholderClassName}`}
                role="img"
                aria-label={`${alt || "Imagem do serviço"}. ${message}.`}
            >
                <ImageOff size={27} strokeWidth={1.7} aria-hidden="true" />
                <span>{message}</span>
            </div>
        );
    }

    return (
        <span className="service-image-frame" aria-busy={currentStatus === "loading"}>
            {currentStatus === "loading" && (
                <Skeleton className="service-image-skeleton" />
            )}
            <img
                className={["service-image-content", className, currentStatus === "loaded" ? "is-loaded" : ""].filter(Boolean).join(" ")}
                src={url}
                alt={alt || "Imagem do serviço"}
                loading={loading}
                decoding="async"
                onLoad={() => setImageState({ url, status: "loaded" })}
                onError={() => setImageState({ url, status: "error" })}
            />
        </span>
    );
}
