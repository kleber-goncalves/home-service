import { useId, useState } from "react";
import { Check, X } from "lucide-react";
import { isServicePriceModeWithValue, SERVICE_PRICE_MODE_OPTIONS } from "@/lib/service-pricing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

function serializeServiceForm(form) {
    return JSON.stringify({
        title: String(form?.title || ""),
        categoryId: String(form?.categoryId || ""),
        description: String(form?.description || ""),
        priceMode: String(form?.priceMode || "not_informed"),
        priceValue: String(form?.priceValue || ""),
        cityIds: Array.isArray(form?.cityIds) ? [...form.cityIds].sort() : [],
    });
}

function getSelectedCitiesLabel(count) {
    if (count === 0) return "Nenhum selecionado";
    return count === 1 ? "1 município selecionado" : `${count} municípios selecionados`;
}

export default function ProfessionalServiceFormDialog({
    open,
    catalog,
    editingService,
    editingServiceId,
    serviceForm,
    initialServiceForm,
    serviceFormError,
    busy = false,
    onServiceFormChange,
    onToggleCity,
    onSubmit,
    onClose,
}) {
    const titleId = useId();
    const descriptionId = useId();
    const basicsId = useId();
    const pricingId = useId();
    const coverageId = useId();
    const [showDiscardConfirmation, setShowDiscardConfirmation] = useState(false);
    const isEditing = Boolean(editingServiceId);
    const categories = Array.isArray(catalog?.categories) ? catalog.categories : [];
    const catalogCities = Array.isArray(catalog?.cities) ? catalog.cities : [];
    const cities = [
        ...catalogCities,
        ...(editingService?.cities || []).filter(
            (city) => !catalogCities.some((item) => item.id === city.id),
        ),
    ];
    const selectedCityCount = Array.isArray(serviceForm?.cityIds) ? serviceForm.cityIds.length : 0;
    const isDirty = initialServiceForm !== null
        && initialServiceForm !== undefined
        && serializeServiceForm(initialServiceForm) !== serializeServiceForm(serviceForm);

    function requestClose() {
        if (busy) return;
        if (isDirty) {
            setShowDiscardConfirmation(true);
            return;
        }
        onClose();
    }

    function discardChanges() {
        setShowDiscardConfirmation(false);
        onClose();
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (!nextOpen && open) requestClose();
            }}
            ariaLabelledBy={titleId}
            className="service-form-dialog"
        >
            <DialogContent className="service-form-dialog__content">
                <DialogHeader className="service-form-dialog__header">
                    <div className="service-form-dialog__heading-copy">
                        <span className="service-form-dialog__eyebrow">
                            {isEditing ? "EDITAR SERVIÇO" : "NOVO SERVIÇO"}
                        </span>
                        <DialogTitle id={titleId}>
                            {isEditing ? "Editar serviço" : "Novo serviço"}
                        </DialogTitle>
                        <DialogDescription id={descriptionId}>
                            {isEditing
                                ? "Atualize o que os clientes veem na sua vitrine."
                                : "Apresente seu serviço para clientes da sua região."}
                        </DialogDescription>
                    </div>
                    <Button
                        type="button"
                        className="service-form-dialog__close"
                        variant="ghost"
                        size="sm"
                        aria-label="Fechar formulário"
                        onClick={requestClose}
                        disabled={busy}
                    >
                        <X size={18} aria-hidden="true" />
                    </Button>
                </DialogHeader>

                {showDiscardConfirmation ? (
                    <div className="service-form-dialog__discard">
                        <div className="service-form-dialog__discard-icon" aria-hidden="true">
                            <X size={20} />
                        </div>
                        <h3>Descartar alterações?</h3>
                        <p>As informações que você preencheu ainda não foram salvas e serão perdidas.</p>
                        <div className="service-form-dialog__discard-actions">
                            <Button type="button" variant="outline" onClick={() => setShowDiscardConfirmation(false)}>
                                Continuar editando
                            </Button>
                            <Button type="button" onClick={discardChanges}>
                                Descartar alterações
                            </Button>
                        </div>
                    </div>
                ) : (
                    <form
                        className="demo-new-service-form service-form-dialog__form"
                        onSubmit={onSubmit}
                        aria-describedby={descriptionId}
                    >
                        <div className="service-form-dialog__body" data-lenis-prevent>
                            <section className="service-form-dialog__section" aria-labelledby={basicsId}>
                                <div className="service-form-dialog__section-heading">
                                    <div>
                                        <h3 id={basicsId}>Dados do serviço</h3>
                                        <p>Nome, categoria e descrição do anúncio.</p>
                                    </div>
                                </div>

                                <div className="demo-new-service-fields service-form-dialog__basic-fields">
                                    <label className="service-form-dialog__field" htmlFor="service-form-title">
                                        Nome do serviço
                                        <Input
                                            id="service-form-title"
                                            autoFocus
                                            value={serviceForm.title}
                                            onChange={(event) => onServiceFormChange("title", event.target.value)}
                                            placeholder="Ex.: Instalação de chuveiro"
                                            maxLength={100}
                                            minLength={5}
                                            required
                                            disabled={busy}
                                        />
                                    </label>
                                    <label className="service-form-dialog__field" htmlFor="service-form-category">
                                        Categoria
                                        <Select value={serviceForm.categoryId} onValueChange={(value) => onServiceFormChange("categoryId", value)} required disabled={busy}>
                                            <SelectTrigger id="service-form-category">
                                                <SelectValue placeholder="Selecione uma categoria" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {editingService && !categories.some((category) => category.id === editingService.categoryId) && (
                                                    <SelectItem value={editingService.categoryId}>{editingService.category} (inativa)</SelectItem>
                                                )}
                                                {categories.map((category) => (
                                                    <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {!categories.length && !editingService && (
                                            <small className="service-form-dialog__category-empty" role="status">
                                                Nenhuma categoria ativa disponível no momento.
                                            </small>
                                        )}
                                    </label>
                                </div>

                                <label className="service-form-dialog__field service-form-dialog__field--description" htmlFor="service-form-description">
                                    Descrição
                                    <textarea
                                        id="service-form-description"
                                        value={serviceForm.description}
                                        onChange={(event) => onServiceFormChange("description", event.target.value)}
                                        placeholder="Explique o que está incluído no serviço e o que o cliente pode esperar."
                                        maxLength={1000}
                                        minLength={10}
                                        rows={4}
                                        required
                                        disabled={busy}
                                    />
                                </label>
                            </section>

                            <section className="service-form-dialog__section" aria-labelledby={pricingId}>
                                <div className="service-form-dialog__section-heading">
                                    <div>
                                        <h3 id={pricingId}>Preço</h3>
                                        <p>Escolha como o valor será apresentado na vitrine.</p>
                                    </div>
                                </div>

                                <div className="service-form-dialog__price-fields">
                                    <label className="service-form-dialog__field" htmlFor="service-form-price-mode">
                                        Forma de cobrança
                                        <Select value={serviceForm.priceMode || "not_informed"} onValueChange={(value) => onServiceFormChange("priceMode", value)} disabled={busy}>
                                            <SelectTrigger id="service-form-price-mode">
                                                <SelectValue placeholder="Selecione a modalidade" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {SERVICE_PRICE_MODE_OPTIONS.map((option) => (
                                                    <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </label>

                                    {isServicePriceModeWithValue(serviceForm.priceMode) && (
                                        <label className="service-form-dialog__field" htmlFor="service-form-price-value">
                                            {serviceForm.priceMode === "starting_at" ? "Valor inicial (R$)" : "Preço (R$)"}
                                            <Input
                                                id="service-form-price-value"
                                                type="text"
                                                inputMode="decimal"
                                                autoComplete="off"
                                                value={serviceForm.priceValue || ""}
                                                onChange={(event) => onServiceFormChange("priceValue", event.target.value)}
                                                placeholder="Ex.: 150,00"
                                                maxLength={11}
                                                disabled={busy}
                                            />
                                        </label>
                                    )}

                                    {!isServicePriceModeWithValue(serviceForm.priceMode) && (
                                        <p className="service-form-dialog__price-hint" role="status">
                                            {serviceForm.priceMode === "negotiable"
                                                ? "O cliente verá: Preço a combinar."
                                                : serviceForm.priceMode === "consultation"
                                                    ? "O cliente verá: Sob consulta."
                                                    : "O preço não será exibido na vitrine pública."}
                                        </p>
                                    )}
                                </div>
                            </section>

                            <section className="service-form-dialog__section" aria-labelledby={coverageId}>
                                <div className="service-form-dialog__section-heading">
                                    <div>
                                        <h3 id={coverageId}>Área de atendimento</h3>
                                        <p>Marque os municípios onde você oferece este serviço.</p>
                                    </div>
                                    <span className="service-form-dialog__selection-count" aria-live="polite">
                                        {getSelectedCitiesLabel(selectedCityCount)}
                                    </span>
                                </div>

                                <fieldset className="demo-service-cities service-form-dialog__cities">
                                    <legend className="sr-only">Municípios atendidos</legend>
                                    {cities.length > 0 ? (
                                        <div className="service-form-dialog__city-options">
                                            {cities.map((city) => (
                                                <label className="demo-service-city-option" key={city.id}>
                                                    <input
                                                        type="checkbox"
                                                        checked={serviceForm.cityIds.includes(city.id)}
                                                        onChange={() => onToggleCity(city.id)}
                                                        disabled={busy}
                                                    />
                                                    <span className="service-form-dialog__city-name">
                                                        {city.name} - {city.state}
                                                    </span>
                                                    {city.status === "inactive" && (
                                                        <small className="service-form-dialog__city-status">Inativa</small>
                                                    )}
                                                </label>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="service-form-dialog__city-empty" role="status">
                                            Não há municípios disponíveis no catálogo.
                                        </p>
                                    )}
                                    {cities.length > 0 && selectedCityCount === 0 && (
                                        <p className="service-form-dialog__city-help" role="status">
                                            Selecione pelo menos um município para continuar.
                                        </p>
                                    )}
                                </fieldset>
                            </section>

                            {serviceFormError && (
                                <div className="service-form-dialog__error" role="alert">
                                    <strong>{serviceFormError.title}</strong>
                                    <p>{serviceFormError.message}</p>
                                </div>
                            )}
                        </div>

                        <DialogFooter className="service-form-dialog__footer">
                            <Button type="button" variant="outline" onClick={requestClose} disabled={busy}>
                                Cancelar
                            </Button>
                            <Button type="submit" disabled={busy}>
                                <Check size={16} aria-hidden="true" />
                                {busy
                                    ? "Salvando..."
                                    : isEditing
                                        ? "Salvar alterações"
                                        : "Cadastrar serviço"}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}
