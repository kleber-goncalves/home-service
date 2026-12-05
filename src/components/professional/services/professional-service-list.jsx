import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ProfessionalServiceCard from "./professional-service-card.jsx";
import ProfessionalServiceFilters from "./professional-service-filters.jsx";
import {
    filterProfessionalServices,
    getServiceStatusCounts,
} from "./professional-service-utils.js";

export default function ProfessionalServiceList({
    services,
    busy = false,
    csrfToken,
    onServicesChange,
    onEdit,
    onToggle,
    onRemove,
}) {
    const [activeFilter, setActiveFilter] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");
    const serviceList = Array.isArray(services) ? services : [];
    const statusCounts = useMemo(
        () => getServiceStatusCounts(serviceList),
        [serviceList],
    );
    const filteredServices = useMemo(
        () => filterProfessionalServices(serviceList, activeFilter, searchQuery),
        [serviceList, activeFilter, searchQuery],
    );
    const hasSearchQuery = Boolean(searchQuery.trim());

    return (
        <div className="professional-service-list">
            <div className="professional-service-list-heading">
                <div>
                    <strong aria-live="polite">
                        {filteredServices.length} serviço{filteredServices.length === 1 ? "" : "s"}
                    </strong>
                    <span>
                        {hasSearchQuery
                            ? `${filteredServices.length} resultado${filteredServices.length === 1 ? "" : "s"} para "${searchQuery.trim()}".`
                            : "Organize seus anúncios e mantenha as informações atualizadas."}
                    </span>
                </div>
            </div>

            {serviceList.length > 0 && (
                <div className="professional-service-search">
                    <label htmlFor="professional-service-search">Buscar nos meus serviços</label>
                    <div className="professional-service-search-control">
                        <Search size={17} aria-hidden="true" />
                        <Input
                            id="professional-service-search"
                            type="text"
                            inputMode="search"
                            autoComplete="off"
                            placeholder="Nome, categoria, descrição, cidade ou situação"
                            value={searchQuery}
                            onChange={(event) => setSearchQuery(event.target.value)}
                            aria-describedby="professional-service-search-hint"
                        />
                        {searchQuery && (
                            <button
                                className="professional-service-search-clear"
                                type="button"
                                aria-label="Limpar busca"
                                onClick={() => setSearchQuery("")}
                            >
                                <X size={16} aria-hidden="true" />
                            </button>
                        )}
                    </div>
                    <p className="professional-service-search-hint" id="professional-service-search-hint">
                        A busca é local e não envia uma requisição a cada tecla.
                    </p>
                </div>
            )}

            <ProfessionalServiceFilters
                value={activeFilter}
                counts={statusCounts}
                onChange={setActiveFilter}
            />

            {filteredServices.length ? (
                <div className="professional-service-grid">
                    {filteredServices.map((service) => (
                        <ProfessionalServiceCard
                            key={service.id}
                            service={service}
                            busy={busy}
                            csrfToken={csrfToken}
                            onServicesChange={onServicesChange}
                            onEdit={onEdit}
                            onToggle={onToggle}
                            onRemove={onRemove}
                        />
                    ))}
                </div>
            ) : serviceList.length ? (
                <div className="professional-service-empty">
                    <h3>{hasSearchQuery ? "Nenhum serviço encontrado" : "Nenhum serviço nesta situação"}</h3>
                    <p>
                        {hasSearchQuery
                            ? `Não encontramos serviços para "${searchQuery.trim()}". Tente outros termos ou limpe a busca e os filtros.`
                            : "Experimente outro filtro para consultar os serviços da sua conta."}
                    </p>
                    <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => {
                            setSearchQuery("");
                            setActiveFilter("all");
                        }}
                    >
                        {hasSearchQuery ? "Limpar busca e filtros" : "Ver todos os serviços"}
                    </Button>
                </div>
            ) : (
                <div className="professional-service-empty">
                    <h3>Você ainda não cadastrou serviços</h3>
                    <p>Adicione seu primeiro serviço para começar a aparecer na vitrine pública.</p>
                </div>
            )}
        </div>
    );
}
