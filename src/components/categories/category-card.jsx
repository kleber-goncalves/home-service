import { useRef } from "react";
import {
    ArrowUpRight,
    BriefcaseBusiness,
    Brush,
    Droplets,
    Hammer,
    House,
    Leaf,
    Paintbrush,
    Wrench,
    Zap,
} from "lucide-react";
import AppLink from "@/components/public/app-link";
import useScrollReveal from "@/hooks/use-scroll-reveal";

function CategoryIcon({ name }) {
    const normalized = String(name || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("pt-BR");

    if (/limpez|faxin/.test(normalized)) return <Brush size={31} strokeWidth={1.55} aria-hidden="true" />;
    if (/eletric/.test(normalized)) return <Zap size={31} strokeWidth={1.55} aria-hidden="true" />;
    if (/hidraul|encan/.test(normalized)) return <Droplets size={31} strokeWidth={1.55} aria-hidden="true" />;
    if (/constr|reform|obra|montag|moveis/.test(normalized)) return <Hammer size={31} strokeWidth={1.55} aria-hidden="true" />;
    if (/pint/.test(normalized)) return <Paintbrush size={31} strokeWidth={1.55} aria-hidden="true" />;
    if (/jardin|paisag/.test(normalized)) return <Leaf size={31} strokeWidth={1.55} aria-hidden="true" />;
    if (/manuten|repar/.test(normalized)) return <Wrench size={31} strokeWidth={1.55} aria-hidden="true" />;
    if (/domestic|residencial|casa/.test(normalized)) return <House size={31} strokeWidth={1.55} aria-hidden="true" />;

    return <BriefcaseBusiness size={31} strokeWidth={1.55} aria-hidden="true" />;
}

export default function CategoryCard({ category }) {
    const cardRef = useRef(null);
    useScrollReveal(cardRef, { y: 16, duration: 0.46, start: "top 92%" });

    return (
        <article ref={cardRef} className="categories-page-card">
            <div className="categories-page-card-top">
                <span className="categories-page-card-icon">
                    <CategoryIcon name={category.name} />
                </span>
            </div>
            <div className="categories-page-card-copy">
                <h2>{category.name}</h2>
                <p>Explore todos os serviços disponíveis nesta categoria.</p>
            </div>
            <AppLink
                to={`/servicos?categoria=${encodeURIComponent(category.id)}`}
                className="categories-page-card-link"
            >
                Explorar categoria
                <ArrowUpRight size={18} aria-hidden="true" />
            </AppLink>
        </article>
    );
}
