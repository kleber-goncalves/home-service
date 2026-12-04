import { useId, useState } from "react";
import { Check, X } from "lucide-react";
import { isServicePriceModeWithValue, SERVICE_PRICE_MODE_OPTIONS } from "@/lib/service-pricing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
    const [showDiscardConfirmation, setShowDiscardConfirmation] = useState(false);
    const isEditing = Boolean(editingServiceId);
    const categories = Array.isArray(catalog?.categories) ? catalog.categories : [];
    const cities = [
        ...(Array.isArray(catalog?.cities) ? catalog.cities : []),
        ...(editingService?.cities || []).filter(
            (city) => !(catalog?.cities || []).some((item) => item.id === city.id),
        ),
    ];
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
                    <div>
                        <span className="service-form-dialog__eyebrow">
                            {isEditing ? "ATUALIZAÇÃO DO ANÚNCIO" : "NOVO ANÚNCIO"}
                        </span>
                        <DialogTitle id={titleId}>
                            {isEditing ? "Editar serviço" : "Criar novo serviço"}
                        </DialogTitle>
                        <DialogDescription id={descriptionId}>
                            {isEditing
                                ? "Atualize as informações que os clientes encontram na vitrine."
                                : "Apresente seu trabalho com informações claras para os clientes."}
                        </DialogDescription>
                    </div>
                    <Button
                        type="button"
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
                            <div className="service-form-dialog__section-heading">
                                <span>01</span>
                                <div>
                                    <h3>Informações básicas</h3>
                                    <p>Defina como seu serviço será apresentado.</p>
                                </div>
                            </div>

                            <div className="demo-new-service-fields">
                                <label htmlFor="service-form-title">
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
                                <label htmlFor="service-form-category">
                                    Categoria
                                    <select
                                        id="service-form-category"
                                        value={serviceForm.categoryId}
                                        onChange={(event) => onServiceFormChange("categoryId", event.target.value)}
                                        required
                                        disabled={busy}
                                    >
                                        {editingService && !categories.some((category) => category.id === editingService.categoryId) && (
                                            <option value={editingService.categoryId}>
                                                {editingService.category} (inativa)
                                            </option>
                                        )}
                                        {categories.map((category) => (
                                            <option key={category.id} value={category.id}>{category.name}</option>
                                        ))}
                                    </select>
                                    {!categories.length && !editingService && (
                                        <small className="service-form-dialog__category-empty">
                                            Não há categorias ativas no catálogo. O cadastro ficará indisponível até que uma categoria seja disponibilizada.
                                        </small>
                                    )}
                                </label>
                            </div>

                            <label htmlFor="service-form-description">
                                Descrição
                                <textarea
                                    id="service-form-description"
                                    value={serviceForm.description}
                                    onChange={(event) => onServiceFormChange("description", event.target.value)}
                                    placeholder="Descreva o serviço oferecido, sua experiência e o que o cliente pode esperar."
                                    maxLength={1000}
                                    minLength={10}
                                    rows={4}
                                    required
                                    disabled={busy}
                                />
                            </label>

                            <div className="service-form-dialog__section-heading">
                                <span>02</span>
                                <div>
                                    <h3>Preço do serviço</h3>
                                    <p>Informe o valor ou como o cliente deve consultar o preço.</p>
                                </div>
                            </div>

                            <div className="service-form-dialog__price-fields">
                                <label htmlFor="service-form-price-mode">
                                    Como deseja informar o preço?
                                    <select
                                        id="service-form-price-mode"
                                        value={serviceForm.priceMode || "not_informed"}
                                        onChange={(event) => onServiceFormChange("priceMode", event.target.value)}
                                        disabled={busy}
                                    >
                                        {SERVICE_PRICE_MODE_OPTIONS.map((option) => (
                                            <option key={option.value} value={option.value}>{option.label}</option>
                                        ))}
                                    </select>
                                </label>

                                {isServicePriceModeWithValue(serviceForm.priceMode) && (
                                    <label htmlFor="service-form-price-value">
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
                                        <small>Use vírgula para os centavos. Exemplo: 150,00.</small>
                                    </label>
                                )}

                                {!isServicePriceModeWithValue(serviceForm.priceMode) && (
                                    <p className="service-form-dialog__price-hint">
                                        {serviceForm.priceMode === "negotiable"
                                            ? "O cliente verá: Preço a combinar."
                                            : serviceForm.priceMode === "consultation"
                                                ? "O cliente verá: Sob consulta."
                                                : "O preço não será exibido na vitrine pública."}
                                    </p>
                                )}
                            </div>

                            <div className="service-form-dialog__section-heading">
                                <span>03</span>
                                <div>
                                    <h3>Área de atendimento</h3>
                                    <p>Selecione todos os municípios onde você oferece este serviço.</p>
                                </div>
                            </div>

                            <fieldset className="demo-service-cities">
                                <legend>Municípios atendidos</legend>
                                <div className="service-form-dialog__city-options" data-lenis-prevent>
                                    {cities.map((city) => (
                                        <label className="demo-service-city-option" key={city.id}>
                                            <input
                                                type="checkbox"
                                                checked={serviceForm.cityIds.includes(city.id)}
                                                onChange={() => onToggleCity(city.id)}
                                                disabled={busy}
                                            />
                                            <span>
                                                {city.name} - {city.state}
                                                {city.status === "inactive" ? " (inativa — vínculo existente)" : ""}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                                {!cities.length && (
                                    <small>Não há municípios disponíveis no catálogo.</small>
                                )}
                                <span className="demo-service-city-summary">
                                    {serviceForm.cityIds.length} município(s) selecionado(s). Selecione ao menos um.
                                </span>
                            </fieldset>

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
