import { useId, useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { getPublicServiceSuggestions } from "@/lib/public-catalog";

export default function ServiceSearchInput({
    id,
    name = "q",
    query = "",
    onQueryChange,
    services = [],
    filters,
    maxSuggestions = 5,
    loading = false,
    placeholder = "Buscar serviços...",
    ariaLabel = "Buscar serviços no catálogo",
    className = "",
    controlClassName = "",
    inputClassName = "",
    leadingIcon = true,
    onFocus,
    onSelectService,
    onViewAll,
}) {
    const generatedId = useId();
    const inputId = id || `service-search-${generatedId}`;
    const listId = `${inputId}-suggestions`;
    const [isOpen, setIsOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const suggestions = useMemo(
        () => getPublicServiceSuggestions(services, query, {
            categoryId: filters?.categoryId || "",
            city: filters?.city || "",
            limit: maxSuggestions,
        }),
        [services, query, filters?.categoryId, filters?.city, maxSuggestions],
    );

    const showDropdown = isOpen && String(query || "").trim().length >= 2;
    const activeSuggestion = activeIndex >= 0 ? suggestions[activeIndex] : null;

    function selectSuggestion(service) {
        setIsOpen(false);
        setActiveIndex(-1);
        onQueryChange?.(service.title);
        onSelectService?.(service);
    }

    function handleKeyDown(event) {
        if (event.key === "ArrowDown" && suggestions.length > 0) {
            event.preventDefault();
            setIsOpen(true);
            setActiveIndex((current) => current < suggestions.length - 1 ? current + 1 : 0);
        } else if (event.key === "ArrowUp" && suggestions.length > 0) {
            event.preventDefault();
            setIsOpen(true);
            setActiveIndex((current) => current <= 0 ? suggestions.length - 1 : current - 1);
        } else if (event.key === "Enter" && activeSuggestion) {
            event.preventDefault();
            selectSuggestion(activeSuggestion);
        } else if (event.key === "Escape") {
            event.preventDefault();
            setIsOpen(false);
            setActiveIndex(-1);
        }
    }

    return (
        <div
            className={`service-search-autocomplete ${className}`.trim()}
            onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                    setIsOpen(false);
                    setActiveIndex(-1);
                }
            }}
        >
            <label className="sr-only" htmlFor={inputId}>{ariaLabel}</label>
            <div className={`service-search-control ${controlClassName}`.trim()}>
                {leadingIcon && <Search size={19} aria-hidden="true" />}
                <Input
                    id={inputId}
                    className={inputClassName}
                    type="search"
                    name={name}
                    value={query}
                    placeholder={placeholder}
                    autoComplete="off"
                    role="combobox"
                    aria-label={ariaLabel}
                    aria-autocomplete="list"
                    aria-expanded={showDropdown}
                    aria-controls={showDropdown && suggestions.length > 0 ? listId : undefined}
                    aria-activedescendant={activeSuggestion ? `${listId}-option-${activeIndex}` : undefined}
                    onChange={(event) => {
                        onQueryChange?.(event.target.value);
                        setActiveIndex(-1);
                        setIsOpen(true);
                    }}
                    onFocus={() => {
                        setIsOpen(true);
                        onFocus?.();
                    }}
                    onKeyDown={handleKeyDown}
                />
            </div>

            {showDropdown && (
                <div className="service-search-dropdown">
                    {loading && services.length === 0 ? (
                        <p className="service-search-feedback" role="status">Carregando sugestões...</p>
                    ) : suggestions.length > 0 ? (
                        <div id={listId} className="service-search-suggestions" role="listbox" aria-label="Sugestões de serviços">
                            {suggestions.map((service, index) => (
                                <button
                                    type="button"
                                    id={`${listId}-option-${index}`}
                                    className={`service-search-suggestion${activeIndex === index ? " is-active" : ""}`}
                                    key={service.id}
                                    role="option"
                                    aria-selected={activeIndex === index}
                                    onMouseDown={(event) => event.preventDefault()}
                                    onMouseEnter={() => setActiveIndex(index)}
                                    onClick={() => selectSuggestion(service)}
                                >
                                    <span className="service-search-suggestion-icon" aria-hidden="true"><Search size={16} /></span>
                                    <span className="service-search-suggestion-copy">
                                        <strong>{service.title}</strong>
                                        <span>
                                            {service.category}
                                            <span aria-hidden="true"> · </span>
                                            {service.isDemo ? "Exemplo ilustrativo" : service.cityLabel || "Localidade não informada"}
                                        </span>
                                    </span>
                                    <ArrowRight className="service-search-suggestion-arrow" size={16} aria-hidden="true" />
                                </button>
                            ))}
                        </div>
                    ) : (
                        <p className="service-search-feedback" role="status">Nenhum serviço corresponde a esses termos.</p>
                    )}

                    {onViewAll && (
                        <button
                            type="button"
                            className="service-search-view-all"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => {
                                setIsOpen(false);
                                setActiveIndex(-1);
                                onViewAll();
                            }}
                        >
                            Ver todos os resultados
                            <ArrowRight size={16} aria-hidden="true" />
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
