import { useEffect, useId, useRef, useState } from "react";
import { MapPin, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { resolveCityByCep, searchCitiesByName } from "@/services/city-api";

function formatCity(city) {
    return [city?.name, city?.state].filter(Boolean).join(" - ");
}

export default function CityPicker({
    mode = "single",
    initialSelectedCity = null,
    initialSelectedCities = [],
    initialQuery = "",
    onQueryChange,
    onSelect,
    onChange,
    allowCep = false,
    disabled = false,
    placeholder = "Digite o nome do município ou UF",
    ariaLabel = "Pesquisar município",
    className = "",
}) {
    const baseId = useId();
    const inputId = baseId + "-query";
    const listId = baseId + "-results";
    const cepId = baseId + "-cep";
    const searchSequence = useRef(0);
    const [query, setQuery] = useState(initialQuery);
    const [results, setResults] = useState([]);
    const [resultsQuery, setResultsQuery] = useState("");
    const [activeIndex, setActiveIndex] = useState(-1);
    const [loading, setLoading] = useState(false);
    const [cep, setCep] = useState("");
    const [cepLoading, setCepLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [selectedCity, setSelectedCity] = useState(initialSelectedCity);
    const [selectedCities, setSelectedCities] = useState(
        Array.isArray(initialSelectedCities) ? initialSelectedCities : [],
    );
    const canSearch = !disabled && query.trim().length >= 2 && !(selectedCity && mode === "single");
    const visibleResults = canSearch && resultsQuery === query.trim() ? results : [];

    useEffect(() => {
        const normalizedQuery = query.trim();
        if (disabled || normalizedQuery.length < 2 || selectedCity && mode === "single") {
            return undefined;
        }

        const sequence = ++searchSequence.current;
        const timeoutId = window.setTimeout(async () => {
            setLoading(true);
            setMessage("");
            try {
                const cities = await searchCitiesByName(normalizedQuery, { limit: 10 });
                if (sequence === searchSequence.current) {
                    const selectedIds = new Set(selectedCities.map((city) => city.id));
                    const availableCities = cities.filter((city) => !selectedIds.has(city.id));
                    setResults(availableCities);
                    setResultsQuery(normalizedQuery);
                    setActiveIndex(availableCities.length ? 0 : -1);
                    if (!availableCities.length) setMessage("Nenhum município encontrado.");
                }
            } catch {
                if (sequence === searchSequence.current) {
                    setResults([]);
                    setResultsQuery(normalizedQuery);
                    setMessage("Não foi possível pesquisar municípios. Tente novamente.");
                }
            } finally {
                if (sequence === searchSequence.current) setLoading(false);
            }
        }, 300);

        return () => {
            window.clearTimeout(timeoutId);
            searchSequence.current += 1;
        };
    }, [query, disabled, selectedCity, selectedCities, mode]);

    function chooseCity(city) {
        setMessage("");
        setResults([]);
        setResultsQuery("");
        setActiveIndex(-1);
        setQuery("");

        if (mode === "multiple") {
            const next = selectedCities.some((item) => item.id === city.id)
                ? selectedCities
                : [...selectedCities, city];
            setSelectedCities(next);
            onChange?.(next);
            return;
        }

        setSelectedCity(city);
        onQueryChange?.(formatCity(city));
        onSelect?.(city);
    }

    function removeCity(cityId) {
        if (mode === "multiple") {
            const next = selectedCities.filter((city) => city.id !== cityId);
            setSelectedCities(next);
            onChange?.(next);
            return;
        }

        setSelectedCity(null);
        setQuery("");
        onQueryChange?.("");
        onSelect?.(null);
    }

    async function searchCep() {
        if (disabled || cepLoading) return;
        setMessage("");
        setCepLoading(true);
        try {
            const city = await resolveCityByCep(cep);
            chooseCity(city);
            setMessage(formatCity(city) + " localizada pelo CEP.");
            setCep("");
        } catch (error) {
            setMessage(error?.message || "Não foi possível localizar esse CEP.");
        } finally {
            setCepLoading(false);
        }
    }

    function handleQueryKeyDown(event) {
        if (event.key === "ArrowDown" && visibleResults.length) {
            event.preventDefault();
            setActiveIndex((current) => Math.min(current + 1, visibleResults.length - 1));
        } else if (event.key === "ArrowUp" && visibleResults.length) {
            event.preventDefault();
            setActiveIndex((current) => Math.max(current - 1, 0));
        } else if (event.key === "Enter" && activeIndex >= 0 && visibleResults[activeIndex]) {
            event.preventDefault();
            chooseCity(visibleResults[activeIndex]);
        } else if (event.key === "Escape") {
            setResults([]);
            setResultsQuery("");
            setActiveIndex(-1);
        }
    }

    const hasSelection = mode === "multiple" ? selectedCities.length > 0 : Boolean(selectedCity);

    return (
        <div className={"city-picker " + className}>
            {mode === "multiple" && selectedCities.length > 0 && (
                <ul className="city-picker__selected" aria-label="Municípios selecionados">
                    {selectedCities.map((city) => (
                        <li className="city-picker__chip" key={city.id}>
                            <span>{formatCity(city)}</span>
                            <button
                                type="button"
                                onClick={() => removeCity(city.id)}
                                disabled={disabled}
                                aria-label={"Remover " + formatCity(city)}
                            >
                                <X size={13} aria-hidden="true" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            {mode === "single" && selectedCity && (
                <div className="city-picker__single-selection">
                    <span><MapPin size={15} aria-hidden="true" /> {formatCity(selectedCity)}</span>
                    <button
                        type="button"
                        onClick={() => removeCity(selectedCity.id)}
                        disabled={disabled}
                        aria-label={"Alterar município " + formatCity(selectedCity)}
                    >
                        <X size={14} aria-hidden="true" />
                        Alterar
                    </button>
                </div>
            )}

            {!(mode === "single" && selectedCity) && (
                <div className="city-picker__search">
                    <Search size={16} aria-hidden="true" />
                    <Input
                        id={inputId}
                        type="search"
                        value={query}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setResultsQuery("");
                            setActiveIndex(-1);
                            onQueryChange?.(event.target.value);
                        }}
                        onKeyDown={handleQueryKeyDown}
                        placeholder={placeholder}
                        autoComplete="off"
                        disabled={disabled}
                        role="combobox"
                        aria-label={ariaLabel}
                        aria-autocomplete="list"
                        aria-expanded={visibleResults.length > 0}
                        aria-controls={listId}
                        aria-activedescendant={activeIndex >= 0 ? baseId + "-option-" + activeIndex : undefined}
                    />
                    {loading && canSearch && <span className="city-picker__loading" aria-hidden="true" />}
                </div>
            )}

            {visibleResults.length > 0 && (
                <div className="city-picker__results" id={listId} role="listbox" aria-label="Resultados de municípios">
                    {visibleResults.map((city, index) => (
                        <button
                            type="button"
                            id={baseId + "-option-" + index}
                            key={city.id}
                            role="option"
                            aria-selected={activeIndex === index}
                            className={activeIndex === index ? "is-active" : ""}
                            onMouseEnter={() => setActiveIndex(index)}
                            onClick={() => chooseCity(city)}
                            disabled={disabled}
                        >
                            <span>{city.name}</span>
                            <small>{city.state} {city.ibgeCode ? "· " + city.ibgeCode : ""}</small>
                        </button>
                    ))}
                </div>
            )}

            {allowCep && (
                <div className="city-picker__cep">
                    <label htmlFor={cepId}>Ou informe o CEP</label>
                    <div className="city-picker__cep-controls">
                        <Input
                            id={cepId}
                            type="text"
                            inputMode="numeric"
                            autoComplete="postal-code"
                            placeholder="00000-000"
                            value={cep}
                            onChange={(event) => setCep(event.target.value)}
                            disabled={disabled || cepLoading}
                            maxLength={9}
                        />
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={searchCep}
                            disabled={disabled || cepLoading || cep.replace(/\D/g, "").length !== 8}
                        >
                            {cepLoading ? "Consultando..." : "Buscar CEP"}
                        </Button>
                    </div>
                </div>
            )}

            {message && (
                <p className="city-picker__message" role="status" aria-live="polite">
                    {message}
                </p>
            )}

            {mode === "multiple" && !hasSelection && (
                <p className="city-picker__hint">Pesquise e selecione ao menos um município.</p>
            )}
        </div>
    );
}
