import { useRef } from "react";
import { Minus, Plus } from "lucide-react";
import useScrollReveal from "@/hooks/use-scroll-reveal";

export default function FAQItem({ item }) {
    const itemRef = useRef(null);
    useScrollReveal(itemRef, { start: "top bottom", y: 14, duration: 0.42 });

    return (
        <details ref={itemRef} className="faq-item">
            <summary>
                <span className="faq-question">{item.question}</span>
                <span className="faq-toggle" aria-hidden="true">
                    <Plus className="faq-toggle-plus" size={21} strokeWidth={1.9} />
                    <Minus className="faq-toggle-minus" size={21} strokeWidth={1.9} />
                </span>
            </summary>
            <div className="faq-answer"><p>{item.answer}</p></div>
        </details>
    );
}
