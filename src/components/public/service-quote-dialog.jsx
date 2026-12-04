import { useId, useState } from "react";
import { ArrowLeft, MessageCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
    buildServiceQuoteMessage,
    createServiceQuoteWhatsappUrl,
    getServiceQuoteCities,
    normalizeWhatsappPhone,
    SERVICE_QUOTE_MAX_DESCRIPTION_LENGTH,
    SERVICE_QUOTE_MAX_NEIGHBORHOOD_LENGTH,
    SERVICE_QUOTE_TIMEFRAME_OPTIONS,
    validateServiceQuote,
} from "@/lib/service-quote";
import "./service-quote-dialog.css";

function createInitialForm(cities) {
    return {
        cityId: cities.length === 1 ? cities[0].id : "",
        neighborhood: "",
        timeframe: "",
        description: "",
    };
}

export default function ServiceQuoteDialog({ service, priceLabel = "" }) {
    const cities = getServiceQuoteCities(service);
    const [open, setOpen] = useState(false);
    const [stage, setStage] = useState("form");
    const [form, setForm] = useState(() => createInitialForm(cities));
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const titleId = useId();
    const descriptionId = useId();
    const cityFieldId = useId();
    const neighborhoodFieldId = useId();
    const timeframeFieldId = useId();
    const needFieldId = useId();
    const messageFieldId = useId();

    const phone = normalizeWhatsappPhone(service?.whatsapp);
    const isAvailable = Boolean(phone && cities.length && !service?.isDemo);
    const whatsappUrl = createServiceQuoteWhatsappUrl(phone, message);

    function updateField(field, value) {
        setForm((current) => ({ ...current, [field]: value }));
        setError("");
    }

    function openDialog() {
        setForm(createInitialForm(cities));
        setMessage("");
        setError("");
        setStage("form");
        setOpen(true);
    }

    function closeDialog() {
        setOpen(false);
        setStage("form");
        setMessage("");
        setError("");
        setForm(createInitialForm(cities));
    }

    function reviewRequest(event) {
        event.preventDefault();
        const validation = validateServiceQuote({
            cityId: cities.length === 1 ? cities[0].id : form.cityId,
            cities,
            neighborhood: form.neighborhood,
            description: form.description,
        });

        if (!validation.valid) {
            setError(validation.message);
            return;
        }

        const serviceUrl = window.location.origin
            + "/servicos/"
            + encodeURIComponent(String(service.id));

        try {
            setMessage(buildServiceQuoteMessage({
                service,
                city: validation.city,
                neighborhood: form.neighborhood,
                timeframe: form.timeframe,
                description: form.description,
                priceLabel,
                serviceUrl,
            }));
            setError("");
            setStage("preview");
        } catch {
            setError("Não foi possível preparar a mensagem. Revise os dados e tente novamente.");
        }
    }

    return (
        <>
            {isAvailable ? (
                <Button type="button" className="service-contact-button" onClick={openDialog}>
                    <MessageCircle size={18} aria-hidden="true" />
                    Solicitar orçamento
                </Button>
            ) : (
                <p className="service-contact-unavailable">
                    {service?.isDemo
                        ? "Este é um exemplo fictício: não existe profissional real nem canal de contato associado."
                        : !phone
                            ? "Este serviço ainda não possui um WhatsApp público válido."
                            : "Este serviço ainda não possui uma cidade de atendimento disponível para a solicitação."}
                </p>
            )}

            <Dialog
                open={open}
                onOpenChange={(nextOpen) => {
                    if (!nextOpen && open) closeDialog();
                }}
                ariaLabelledBy={titleId}
                className="service-quote-dialog"
            >
                <DialogContent className="service-quote-dialog__content">
                    <DialogHeader className="service-quote-dialog__header">
                        <div>
                            <span className="service-quote-dialog__eyebrow">PRÉ-ATENDIMENTO · CONECTA LOCAL</span>
                            <DialogTitle id={titleId}>
                                {stage === "form" ? "Solicitar orçamento" : "Revise sua mensagem"}
                            </DialogTitle>
                            <DialogDescription id={descriptionId}>
                                {stage === "form"
                                    ? "Conte o que você precisa para o profissional receber sua mensagem com mais contexto."
                                    : "Confira o texto. Você pode editá-lo antes de continuar para o WhatsApp."}
                            </DialogDescription>
                        </div>
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label="Fechar solicitação de orçamento"
                            onClick={closeDialog}
                        >
                            <X size={18} aria-hidden="true" />
                        </Button>
                    </DialogHeader>

                    {stage === "form" ? (
                        <form className="service-quote-dialog__form" onSubmit={reviewRequest} aria-describedby={descriptionId}>
                            <div className="service-quote-dialog__body">
                                <div className="service-quote-dialog__service">
                                    <span>Solicitação para</span>
                                    <strong>{service.title}</strong>
                                    <small>Profissional: {service.professionalName || "Profissional"}</small>
                                    {priceLabel ? <small>Preço anunciado: {priceLabel}</small> : null}
                                </div>

                                <div className="service-quote-dialog__fields">
                                    {cities.length === 1 ? (
                                        <div className="service-quote-dialog__field">
                                            <span>Cidade de atendimento <strong>Obrigatória</strong></span>
                                            <div className="service-quote-dialog__fixed-value">
                                                {cities[0].label}
                                                <small>Única cidade associada a este serviço.</small>
                                            </div>
                                        </div>
                                    ) : (
                                        <label className="service-quote-dialog__field" htmlFor={cityFieldId}>
                                            <span>Cidade de atendimento <strong>Obrigatória</strong></span>
                                            <select
                                                id={cityFieldId}
                                                value={form.cityId}
                                                onChange={(event) => updateField("cityId", event.target.value)}
                                                required
                                            >
                                                <option value="">Selecione a cidade</option>
                                                {cities.map((city) => (
                                                    <option key={city.id} value={city.id}>{city.label}</option>
                                                ))}
                                            </select>
                                        </label>
                                    )}

                                    <label className="service-quote-dialog__field" htmlFor={neighborhoodFieldId}>
                                        <span>Bairro ou região <small>Opcional</small></span>
                                        <Input
                                            id={neighborhoodFieldId}
                                            value={form.neighborhood}
                                            onChange={(event) => updateField("neighborhood", event.target.value)}
                                            placeholder="Ex.: Centro, São Benedito..."
                                            autoComplete="off"
                                            maxLength={SERVICE_QUOTE_MAX_NEIGHBORHOOD_LENGTH}
                                        />
                                        <small>Não informe endereço completo.</small>
                                    </label>

                                    <label className="service-quote-dialog__field" htmlFor={timeframeFieldId}>
                                        <span>Quando pretende realizar? <small>Opcional</small></span>
                                        <select
                                            id={timeframeFieldId}
                                            value={form.timeframe}
                                            onChange={(event) => updateField("timeframe", event.target.value)}
                                        >
                                            <option value="">Sem preferência</option>
                                            {SERVICE_QUOTE_TIMEFRAME_OPTIONS.map((option) => (
                                                <option key={option.value} value={option.value}>{option.label}</option>
                                            ))}
                                        </select>
                                    </label>
                                </div>

                                <label className="service-quote-dialog__field" htmlFor={needFieldId}>
                                    <span>O que você precisa? <strong>Obrigatório</strong></span>
                                    <textarea
                                        id={needFieldId}
                                        value={form.description}
                                        onChange={(event) => updateField("description", event.target.value)}
                                        placeholder="Explique brevemente o que precisa ser feito e algum detalhe importante."
                                        minLength={10}
                                        maxLength={SERVICE_QUOTE_MAX_DESCRIPTION_LENGTH}
                                        rows={5}
                                        required
                                    />
                                    <small className="service-quote-dialog__counter">
                                        {form.description.length} de {SERVICE_QUOTE_MAX_DESCRIPTION_LENGTH} caracteres · mínimo de 10
                                    </small>
                                </label>

                                {error ? <div className="service-quote-dialog__error" role="alert">{error}</div> : null}

                                <p className="service-quote-dialog__privacy">
                                    Essas informações serão usadas somente para montar a mensagem. O Conecta Local não salva a solicitação.
                                </p>
                            </div>

                            <DialogFooter className="service-quote-dialog__footer">
                                <Button type="button" variant="outline" onClick={closeDialog}>Cancelar</Button>
                                <Button type="submit">Revisar mensagem</Button>
                            </DialogFooter>
                        </form>
                    ) : (
                        <section className="service-quote-dialog__preview" aria-describedby={descriptionId}>
                            <div className="service-quote-dialog__body">
                                <div className="service-quote-dialog__preview-note">
                                    <MessageCircle size={18} aria-hidden="true" />
                                    <p>A mensagem abaixo será preenchida no WhatsApp. Você ainda poderá anexar fotos diretamente na conversa.</p>
                                </div>
                                <label className="service-quote-dialog__field" htmlFor={messageFieldId}>
                                    <span>Mensagem para o profissional</span>
                                    <textarea
                                        id={messageFieldId}
                                        value={message}
                                        onChange={(event) => setMessage(event.target.value)}
                                        rows={13}
                                        maxLength={1800}
                                        required
                                    />
                                </label>
                                <p className="service-quote-dialog__privacy">
                                    O WhatsApp será aberto em outra aba. A mensagem só será enviada quando você tocar em enviar no próprio WhatsApp.
                                </p>
                            </div>

                            <DialogFooter className="service-quote-dialog__footer">
                                <Button type="button" variant="outline" onClick={() => setStage("form")}>
                                    <ArrowLeft size={16} aria-hidden="true" />
                                    Voltar
                                </Button>
                                {whatsappUrl ? (
                                    <a
                                        className="service-quote-dialog__whatsapp-link"
                                        href={whatsappUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <MessageCircle size={18} aria-hidden="true" />
                                        Continuar no WhatsApp
                                    </a>
                                ) : (
                                    <Button type="button" disabled>Mensagem vazia</Button>
                                )}
                            </DialogFooter>
                        </section>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}
