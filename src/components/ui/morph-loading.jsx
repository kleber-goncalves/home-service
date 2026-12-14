import { cn } from "@/lib/utils";

const SHAPES = [0, 1, 2, 3];

const SIZE_CLASSES = {
    sm: "morph-loading--sm",
    md: "morph-loading--md",
    lg: "morph-loading--lg",
};

export default function MorphLoading({ variant = "morph", size = "md", className }) {
    if (variant !== "morph") return null;

    return (
        <div
            className={cn("morph-loading", SIZE_CLASSES[size] || SIZE_CLASSES.md, className)}
            aria-hidden="true"
        >
            <span className="morph-loading__halo" />
            {SHAPES.map((shape) => (
                <span
                    className={`morph-loading__shape morph-loading__shape--${shape}`}
                    key={shape}
                    style={{ animationDelay: `${shape * 0.18}s` }}
                />
            ))}
        </div>
    );
}
