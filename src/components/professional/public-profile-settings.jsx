import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpRight, Check, Eye, Globe2, Info, RefreshCw, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { appRequest } from "@/services/app-api";

const MAX_FEATURED_SERVICES = 3;

function serviceStatusLabel(status) {
    const labels = { paused: "Em pausa", suspended: "Suspenso", removed: "Removido", draft: "Rascunho" };
    return labels[status] || "Indisponível";
}

export default function PublicProfileSettings({ currentUser, csrfToken, services }) {
    const [loadState, setLoadState] = useState("loading");
    const [mode, setMode] = useState("all");
    const [featuredServiceIds, setFeaturedServiceIds] = useState([]);
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let active = true;
        appRequest("profile.publicSettings.get", {}, csrfToken)
            .then((result) => {
                if (!active) return;
                setMode(result?.mode === "featured" ? "featured" : "all");
                setFeaturedServiceIds(Array.isArray(result?.featuredServiceIds)
                    ? result.featuredServiceIds.filter((id) => typeof id === "string") : []);
                setLoadState("ready");
            })
            .catch((error) => {
                if (!active) return;
                setFeedback({ tone: "warning", message: error.message || "Não foi possível carregar as configurações." });
                setLoadState("error");
            });
        return () => { active = false; };
    }, [csrfToken, reloadKey]);

    const serviceList = Array.isArray(services) ? services : [];
    const serviceById = useMemo(() => new Map(serviceList.map((service) => [String(service.id), service])), [serviceList]);
    const publishedServices = useMemo(() => serviceList.filter((service) => service.status === "published"), [serviceList]);
    const selectedServices = featuredServiceIds.map((id) => ({ id, service: serviceById.get(id) || null }));
    const publishedSelectedCount = featuredServiceIds.filter((id) => serviceById.get(id)?.status === "published").length;
    const publicProfileUrl = currentUser?.idProfissional
        ? "/profissionais/" + encodeURIComponent(currentUser.idProfissional)
        : null;

    function toggleFeaturedService(serviceId, checked) {
        setFeedback(null);
        if (checked && !featuredServiceIds.includes(serviceId) && featuredServiceIds.length >= MAX_FEATURED_SERVICES) {
            setFeedback({ tone: "warning", message: "Você pode selecionar no máximo três serviços em destaque." });
            return;
        }
        setFeaturedServiceIds((current) => checked
            ? (current.includes(serviceId) ? current : [...current, serviceId])
            : current.filter((id) => id !== serviceId));
    }

    function moveFeaturedService(serviceId, direction) {
        setFeedback(null);
        setFeaturedServiceIds((current) => {
            const index = current.indexOf(serviceId);
            const nextIndex = index + direction;
            if (index < 0 || nextIndex < 0 || nextIndex >= current.length) return current;
            const next = current.slice();
            [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
            return next;
        });
    }

    function removeFeaturedService(serviceId) {
        setFeaturedServiceIds((current) => current.filter((id) => id !== serviceId));
        setFeedback(null);
    }

    async function saveSettings() {
        if (mode === "featured" && publishedSelectedCount === 0) {
            setFeedback({ tone: "warning", message: "Selecione ao menos um serviço publicado para ativar os destaques." });
            return;
        }
        setSaving(true);
        setFeedback(null);
        try {
            const result = await appRequest("profile.publicSettings.update", { mode, featuredServiceIds }, csrfToken);
            if (!result?.updated || result.mode !== mode) {
                throw new Error("O servidor não confirmou a gravação das configurações.");
            }
            setFeaturedServiceIds(Array.isArray(result.featuredServiceIds) ? result.featuredServiceIds : featuredServiceIds);
            setFeedback({ tone: "success", message: "As configurações do seu perfil público foram salvas." });
        } catch (error) {
            setFeedback({ tone: "warning", message: error.message || "Não foi possível salvar as configurações." });
        } finally {
            setSaving(false);
        }
    }

    if (loadState === "loading") {
        return (
            <section className="demo-panel public-profile-settings-panel" aria-label="Configurações do perfil público">
                <p className="public-profile-settings-loading" role="status">Carregando suas configurações...</p>
            </section>
        );
    }

    if (loadState === "error") {
        return (
            <section className="demo-panel public-profile-settings-panel" aria-labelledby="public-profile-settings-title">
                <div className="demo-panel-heading">
                    <div>
                        <span className="section-eyebrow">SUA VITRINE NO AgilPerto</span>
                        <h2 id="public-profile-settings-title">Perfil público</h2>
                    </div>
                </div>
                <p className="public-profile-settings-feedback is-warning" role="alert">
                    {feedback?.message}
                </p>
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                        setLoadState("loading");
                        setFeedback(null);
                        setReloadKey((value) => value + 1);
                    }}
                >
                    <RefreshCw size={15} aria-hidden="true" /> Tentar novamente
                </Button>
            </section>
        );
    }

    return (
        <section className="demo-panel public-profile-settings-panel" aria-labelledby="public-profile-settings-title">
            <div className="demo-panel-heading">
                <div>
                    <span className="section-eyebrow">SUA VITRINE NO AgilPerto</span>
                    <h2 id="public-profile-settings-title">Como seus serviços aparecem</h2>
                    <p>Escolha quais serviços os clientes encontrarão quando visitarem seu perfil.</p>
                </div>
                {publicProfileUrl && (
                    <a className="public-profile-settings-preview" href={publicProfileUrl} target="_blank" rel="noreferrer">
                        <Eye size={15} aria-hidden="true" /> Visualizar perfil <ArrowUpRight size={14} aria-hidden="true" />
                    </a>
                )}
            </div>

            <div className="public-profile-mode-options" role="group" aria-label="Modo de exibição dos serviços">
                <button
                    type="button"
                    className={"public-profile-mode-option" + (mode === "all" ? " is-selected" : "")}
                    aria-pressed={mode === "all"}
                    onClick={() => {
                        setMode("all");
                        setFeedback(null);
                    }}
                    disabled={saving}
                >
                    <span className="public-profile-mode-icon">
                        <Globe2 size={20} aria-hidden="true" />
                    </span>
                    <span className="public-profile-mode-copy">
                        <strong>Mostrar todos</strong>
                        <span>Exibe todos os seus serviços publicados no perfil público.</span>
                    </span>
                    <span className="public-profile-mode-check" aria-hidden="true">
                        {mode === "all" ? <Check size={16} /> : null}
                    </span>
                </button>
                <button
                    type="button"
                    className={"public-profile-mode-option" + (mode === "featured" ? " is-selected" : "")}
                    aria-pressed={mode === "featured"}
                    onClick={() => {
                        setMode("featured");
                        setFeedback(null);
                    }}
                    disabled={saving}
                >
                    <span className="public-profile-mode-icon">
                        <Star size={20} aria-hidden="true" />
                    </span>
                    <span className="public-profile-mode-copy">
                        <strong>Mostrar somente os destaques</strong>
                        <span>Você escolhe até três serviços e define a ordem em que aparecem.</span>
                    </span>
                    <span className="public-profile-mode-check" aria-hidden="true">
                        {mode === "featured" ? <Check size={16} /> : null}
                    </span>
                </button>
            </div>

            {mode === "all" ? (
                <div className="public-profile-settings-explanation">
                    <Info size={17} aria-hidden="true" />
                    <p>Todos os serviços publicados e elegíveis serão exibidos. Os serviços pausados, suspensos, removidos ou em rascunho continuarão ocultos.</p>
                </div>
            ) : (
                <div className="public-profile-featured-editor">
                    <div className="public-profile-featured-heading">
                        <div>
                            <h3>Escolha seus serviços em destaque</h3>
                            <p>Marque até três serviços publicados. A ordem abaixo será usada no seu perfil.</p>
                        </div>
                        <strong>
                            {featuredServiceIds.length}/{MAX_FEATURED_SERVICES}
                        </strong>
                    </div>

                    {publishedServices.length ? (
                        <div className="public-profile-service-choices">
                            {publishedServices.map((service) => {
                                const checked = featuredServiceIds.includes(String(service.id));
                                const disabled = saving || (!checked && featuredServiceIds.length >= MAX_FEATURED_SERVICES);
                                return (
                                    <label className={"public-profile-service-choice" + (checked ? " is-selected" : "")} key={service.id}>
                                        <input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => toggleFeaturedService(String(service.id), event.target.checked)} />
                                        <span className="public-profile-service-choice-copy">
                                            <strong>{service.title}</strong>
                                            <span>{service.category || "Serviço"} · Publicado</span>
                                        </span>
                                        {checked && <Check size={17} aria-hidden="true" />}
                                    </label>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="public-profile-settings-empty">
                            <h3>Nenhum serviço publicado disponível</h3>
                            <p>Publique um serviço em “Meus serviços” para poder destacá-lo no seu perfil.</p>
                        </div>
                    )}

                    <div className="public-profile-selected-list">
                        <div className="public-profile-selected-heading">Ordem de exibição</div>
                        {selectedServices.length ? (
                            selectedServices.map(({ id, service }, index) => {
                                const isPublished = service?.status === "published";
                                const serviceName = service?.title || "serviço";
                                return (
                                    <div className="public-profile-selected-item" key={id}>
                                        <span className="public-profile-selected-position">{index + 1}</span>
                                        <span className="public-profile-selected-copy">
                                            <strong>{service?.title || "Serviço não encontrado"}</strong>
                                            <span>{service ? (isPublished ? "Publicado" : serviceStatusLabel(service.status) + " — oculto até ser publicado") : "Este serviço não está mais disponível na sua lista"}</span>
                                        </span>
                                        <div className="public-profile-selected-actions">
                                            <button type="button" aria-label={"Mover " + serviceName + " para cima"} onClick={() => moveFeaturedService(id, -1)} disabled={saving || index === 0}>
                                                <ArrowUp size={16} aria-hidden="true" />
                                            </button>
                                            <button type="button" aria-label={"Mover " + serviceName + " para baixo"} onClick={() => moveFeaturedService(id, 1)} disabled={saving || index === selectedServices.length - 1}>
                                                <ArrowDown size={16} aria-hidden="true" />
                                            </button>
                                            <button type="button" aria-label={"Remover " + serviceName + " dos destaques"} onClick={() => removeFeaturedService(id)} disabled={saving}>
                                                <X size={16} aria-hidden="true" />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <p className="public-profile-selected-empty">Nenhum serviço selecionado.</p>
                        )}
                    </div>

                    {featuredServiceIds.length > 0 && publishedSelectedCount === 0 && (
                        <p className="public-profile-settings-feedback is-warning" role="status">
                            Nenhum dos destaques selecionados está publicado no momento. Publique ao menos um serviço ou remova os indisponíveis.
                        </p>
                    )}
                </div>
            )}

            {feedback && (
                <p className={"public-profile-settings-feedback is-" + feedback.tone} role={feedback.tone === "warning" ? "alert" : "status"}>
                    {feedback.message}
                </p>
            )}

            <div className="public-profile-settings-footer">
                <p>As alterações só entram no perfil público depois de salvar.</p>
                <Button type="button" onClick={saveSettings} disabled={saving || (mode === "featured" && publishedSelectedCount === 0)}>
                    <Check size={16} aria-hidden="true" /> {saving ? "Salvando..." : "Salvar configurações"}
                </Button>
            </div>
        </section>
    );
}
