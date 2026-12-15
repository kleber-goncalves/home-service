import { MapPin, Search } from "lucide-react";
import ScrollReveal from "@/components/ui/scroll-reveal";
import { Button } from "@/components/ui/button";
import ServiceSearchInput from "@/components/public/service-search-input";
import CityPicker from "@/components/public/city-picker";

export default function HeroSearch({
    query, city, services, loading, onQueryChange, onCityChange, onSubmit,
    onSelectService, onViewAll,
}) {
    return (
        <>
            <img className="hero-decoration hero-decoration--vacuum" src="/M%C3%A3os%20Limpando%20Prato%20com%20Esponja%20Verde.png" alt="" aria-hidden="true" width={1359} height={1158} loading="eager" decoding="async" draggable={false} />

            <img className="hero-decoration hero-decoration--dish" src="/M%C3%A3o%20segurando%20aspirador%20azul.png" alt="" aria-hidden="true" width={1230} height={1278} loading="eager" decoding="async" draggable={false} />
            <div className="hero-inner mx-auto grid w-full  max-w-9xl px-4 sm:px-6 lg:px-15">
                <ScrollReveal y="24" duration="0.92" as="div" className="hero-content  rounded-[46px] ">
                    <h1 id="hero-title">Uma maneira  simples de contratar com confiança.</h1>
                    <p className="hero-description">Descubra profissionais da sua região, conheça o que eles oferecem e encontre o caminho para entrar em contato.</p>
                    <form className="hero-search-form" role="search" onSubmit={onSubmit}>
                        <div className="search-field">
                            <Search size={19} aria-hidden="true" />
                            <div className="search-field-copy">
                                <span>Qual serviço você precisa?</span>
                                <ServiceSearchInput
                                    id="hero-service-search"
                                    name="service"
                                    query={query}
                                    onQueryChange={onQueryChange}
                                    services={services}
                                    filters={{ city }}
                                    loading={loading}
                                    placeholder="Ex.: eletricista, limpeza..."
                                    ariaLabel="Serviço que você procura"
                                    className="hero-service-search-autocomplete"
                                    controlClassName="hero-service-search-control"
                                    leadingIcon={false}
                                    onSelectService={onSelectService}
                                    onViewAll={onViewAll}
                                />
                            </div>
                        </div>
                        <span className="search-divider" aria-hidden="true" />
                        <div className="search-field search-field--location">
                            <MapPin size={19} aria-hidden="true" />
                            <div className="search-field-copy">
                                <span>Onde você precisa?</span>
                                <CityPicker
                                    initialQuery={city}
                                    onQueryChange={onCityChange}
                                    onSelect={(selectedCity) => onCityChange(
                                        selectedCity ? selectedCity.name + " - " + selectedCity.state : "",
                                    )}
                                    placeholder="Sua cidade ou região"
                                    ariaLabel="Pesquisar cidade ou região"
                                    className="city-picker--overlay-results"
                                />
                            </div>
                        </div>
                        <Button type="submit" size="lg" className="search-submit">
                            Buscar
                        </Button>
                    </form>
                    <p className="search-hint">A busca considera os municípios de atendimento vinculados a cada serviço.</p>
                </ScrollReveal>
            </div>
        </>
    );
}
