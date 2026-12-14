import { useEffect, useRef, useState } from "react";
import { ImagePlus, LoaderCircle, UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { appRequest } from "@/services/app-api";
import { getServiceImageFile, removeServiceImage, uploadServiceImage } from "@/services/image-api";
import ImageEditorDialog from "./image-editor-dialog.jsx";
import ServiceImageCard from "./service-image-card.jsx";
import ServiceImagePicker from "./service-image-picker.jsx";
import ServiceImageQueue from "./service-image-queue.jsx";
import { formatImageSize, MAX_IMAGE_BYTES, validateServiceImage } from "./image-utils.js";
import { useToast } from "@/hooks/use-toast";

const MAX_ACTIVE_IMAGES = 5;

function createPendingFile(file) {
    return { id: globalThis.crypto.randomUUID(), file, previewUrl: URL.createObjectURL(file) };
}

export default function ServiceImageManager({ service, csrfToken, onServicesChange }) {
    const toast = useToast();
    const [pendingFiles, setPendingFiles] = useState([]);
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [busyImageId, setBusyImageId] = useState(null);
    const [loadingImageId, setLoadingImageId] = useState(null);
    const [editor, setEditor] = useState(null);
    const [savingEdit, setSavingEdit] = useState(false);
    const abortControllerRef = useRef(null);
    const pendingRef = useRef(pendingFiles);

    const images = Array.isArray(service.images) ? service.images.filter((image) => image.status === "active") : [];
    const remainingSlots = Math.max(0, MAX_ACTIVE_IMAGES - images.length);
    const availableForSelection = Math.max(0, remainingSlots - pendingFiles.length);
    const canUpload = !["suspended", "removed"].includes(service.status) && remainingSlots > 0;
    const busy = uploading || Boolean(busyImageId) || Boolean(loadingImageId);

    useEffect(() => {
        pendingRef.current = pendingFiles;
    }, [pendingFiles]);

    useEffect(() => () => {
        pendingRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    }, []);

    async function refreshImages() {
        const result = await appRequest("service.listMine", {}, csrfToken);
        onServicesChange(result.services || []);
    }

    function selectFiles(event) {
        const files = Array.from(event.target.files || []);
        event.target.value = "";
        const accepted = [];
        const errors = [];

        files.forEach((file) => {
            const error = validateServiceImage(file);
            if (error) errors.push(file.name + ": " + error);
            else accepted.push(file);
        });

        const limited = accepted.slice(0, availableForSelection);
        if (accepted.length > availableForSelection) {
            errors.push("Você pode selecionar mais " + availableForSelection + " imagem(ns) para este serviço.");
        }

        setPendingFiles((current) => [...current, ...limited.map(createPendingFile)]);
        setProgress(0);
        if (errors.length) toast.warning("Algumas imagens não foram selecionadas", errors.join(" "));
    }

    function removePendingFile(item) {
        URL.revokeObjectURL(item.previewUrl);
        setPendingFiles((current) => current.filter((entry) => entry.id !== item.id));
        setProgress(0);
    }

    function openPendingEditor(item) {
        setEditor({ kind: "pending", pendingId: item.id, file: item.file, title: "Editar imagem antes do envio" });

    }

    async function openSavedEditor(image) {
        if (busy) return;
        const controller = new AbortController();
        setLoadingImageId(image.id);

        try {
            const file = await getServiceImageFile(image.id, csrfToken, controller.signal);
            setEditor({ kind: "saved", image, file, title: "Editar imagem " + image.order });
        } catch (error) {
            toast.error("Não foi possível abrir a imagem para edição", error.message || "Tente novamente.");
        } finally {
            setLoadingImageId(null);
        }
    }

    async function saveEditedImage(file) {
        if (!editor || savingEdit) return;
        if (editor.kind === "pending") {
            setPendingFiles((current) => current.map((item) => {
                if (item.id !== editor.pendingId) return item;
                URL.revokeObjectURL(item.previewUrl);
                return { ...item, file, previewUrl: URL.createObjectURL(file) };
            }));
            toast.info("Edição aplicada à imagem", "A alteração está na fila e será salva quando você enviar as imagens.");
            return;
        }

        const controller = new AbortController();
        abortControllerRef.current = controller;
        setSavingEdit(true);
        setBusyImageId(editor.image.id);
        setProgress(0);

        try {
            await uploadServiceImage({
                serviceId: service.id,
                replaceImageId: editor.image.id,
                file,
                csrfToken,
                signal: controller.signal,
                onProgress: setProgress,
            });
            await refreshImages();
            toast.success("Imagem editada com sucesso", "A versão anterior foi substituída após a confirmação do envio.");
        } catch (error) {
            if (error.name === "AbortError") {
                toast.info("Edição cancelada", "A imagem anterior foi preservada.");
            } else {
                toast.error("Não foi possível editar a imagem", error.message || "Tente novamente.");
            }
            try { await refreshImages(); } catch { /* keep the original error */ }
            throw error;
        } finally {
            abortControllerRef.current = null;
            setSavingEdit(false);
            setBusyImageId(null);
            setProgress(0);
        }
    }

    async function uploadSelectedFiles() {
        if (!pendingFiles.length || busy) return;
        if (pendingFiles.length > remainingSlots) {
            toast.warning("Limite de imagens atingido", "Este serviço ainda comporta " + remainingSlots + " imagem(ns).");
            return;
        }

        const controller = new AbortController();
        abortControllerRef.current = controller;
        const snapshot = [...pendingFiles];
        const completedIds = [];
        setUploading(true);

        setProgress(0);

        try {
            for (let index = 0; index < snapshot.length; index += 1) {
                if (controller.signal.aborted) break;
                const item = snapshot[index];
                await uploadServiceImage({
                    serviceId: service.id,
                    file: item.file,
                    csrfToken,
                    signal: controller.signal,
                    onProgress: (fileProgress) => {
                        setProgress(Math.round(((index + fileProgress / 100) / snapshot.length) * 100));
                    },
                });
                completedIds.push(item.id);
            }

            setPendingFiles((current) => current.filter((item) => {
                if (!completedIds.includes(item.id)) return true;
                URL.revokeObjectURL(item.previewUrl);
                return false;
            }));
            await refreshImages();
            if (controller.signal.aborted) {
                toast.warning(
                    "Envio interrompido",
                    completedIds.length
                        ? completedIds.length + " imagem(ns) concluída(s) foram salvas. Os arquivos restantes continuam na fila."
                        : "Nenhuma imagem foi concluída. Os arquivos continuam na fila.",
                );
            } else {
                toast.success(
                    completedIds.length === 1 ? "Imagem adicionada com sucesso" : "Imagens adicionadas com sucesso",
                    completedIds.length + " imagem(ns) foram enviadas e confirmadas para este serviço.",
                );
            }
        } catch (error) {
            setPendingFiles((current) => current.filter((item) => {
                if (!completedIds.includes(item.id)) return true;
                URL.revokeObjectURL(item.previewUrl);
                return false;
            }));
            if (error.name === "AbortError") {
                toast.info(
                    "Envio cancelado",
                    completedIds.length
                        ? completedIds.length + " imagem(ns) concluída(s) foram salvas. Os arquivos restantes continuam na fila."
                        : "Os arquivos não concluídos continuam na fila.",
                );
            } else if (completedIds.length) {
                toast.warning(
                    "Envio parcial",
                    completedIds.length + " imagem(ns) foram salvas. Revise os arquivos restantes e tente novamente.",
                );
            } else {
                toast.error("Não foi possível enviar as imagens", error.message || "Tente novamente.");
            }
            try { await refreshImages(); } catch { /* keep the original error */ }
        } finally {
            abortControllerRef.current = null;
            setUploading(false);
            setProgress(0);
        }
    }

    async function removeImage(image) {
        const confirmed = window.confirm("Remover esta imagem do serviço? O arquivo será restringido no Drive e o registro será preservado.");
        if (!confirmed || busy) return;

        setBusyImageId(image.id);

        try {
            await removeServiceImage(image.id, csrfToken);
            await refreshImages();
            toast.success("Imagem removida com sucesso", "O acesso ao arquivo anterior foi restringido.");
        } catch (error) {
            toast.error("Não foi possível remover a imagem", error.message || "Tente novamente.");
        } finally {
            setBusyImageId(null);
        }
    }

    return (
        <>
            <details className="demo-service-images">
                <summary>
                    <span><ImagePlus size={15} aria-hidden="true" /> Imagens do serviço</span>
                    <small>{images.length}/{MAX_ACTIVE_IMAGES}</small>
                </summary>
                <div className="demo-service-images-content">
                    {images.length > 0 ? (
                        <div className="demo-service-image-list">
                            {images.map((image) => (
                                <ServiceImageCard
                                    key={image.id}
                                    image={image}
                                    serviceTitle={service.title}
                                    busy={busy}
                                    onEdit={() => openSavedEditor(image)}
                                    onRemove={() => removeImage(image)}
                                />
                            ))}
                        </div>
                    ) : (
                        <p className="demo-service-images-empty">Nenhuma imagem cadastrada para este serviço.</p>
                    )}

                    {canUpload && (
                        <>
                            <ServiceImagePicker
                                disabled={busy || availableForSelection <= 0}
                                remainingSlots={availableForSelection}
                                onSelect={selectFiles}
                            />
                            <ServiceImageQueue
                                files={pendingFiles}
                                disabled={busy}
                                onEdit={openPendingEditor}
                                onRemove={removePendingFile}
                            />
                            {pendingFiles.length > 0 && (
                                <div className="demo-service-image-upload-actions">
                                    <Button type="button" onClick={uploadSelectedFiles} disabled={busy}>
                                        {uploading ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : <UploadCloud size={16} aria-hidden="true" />}
                                        {uploading ? "Enviando " + progress + "%" : "Enviar " + pendingFiles.length + " imagem(ns)"}
                                    </Button>
                                    {uploading && (
                                        <Button type="button" variant="secondary" onClick={() => abortControllerRef.current?.abort()}>
                                            <X size={15} aria-hidden="true" /> Cancelar envio
                                        </Button>
                                    )}
                                    {uploading && (
                                        <div className="demo-service-image-progress" role="progressbar" aria-label="Progresso do envio" aria-valuemin="0" aria-valuemax="100" aria-valuenow={progress}>
                                            <span style={{ width: progress + "%" }} />
                                        </div>
                                    )}
                                </div>
                            )}
                        </>
                    )}

                    {savingEdit && (
                        <p className="demo-service-images-message" role="status">
                            Atualizando imagem ({progress}%). A versão anterior permanece disponível até a confirmação.
                        </p>
                    )}
                    <p className="demo-service-images-hint">
                        Formatos JPG, PNG e WebP. Tamanho máximo de {formatImageSize(MAX_IMAGE_BYTES)} por imagem.
                    </p>
                </div>
            </details>

            <ImageEditorDialog
                open={Boolean(editor)}
                file={editor?.file || null}
                title={editor?.title}
                saving={savingEdit}
                progress={progress}
                onCancel={() => abortControllerRef.current?.abort()}
                onOpenChange={(open) => {
                    if (!open && !savingEdit) setEditor(null);
                }}
                onSave={saveEditedImage}
            />
        </>
    );
}
