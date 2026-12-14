export default function Skeleton({ className = "", ...props }) {
    return (
        <span
            className={["ui-skeleton", className].filter(Boolean).join(" ")}
            aria-hidden="true"
            {...props}
        />
    );
}
