import { useEffect, useRef, useState } from "react";
import { Camera, LoaderCircle, Trash2, UploadCloud, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import Skeleton from "@/components/ui/skeleton";
import { removeProfilePhoto, uploadProfilePhoto } from "@/services/image-api";
import { useToast } from "@/hooks/use-toast";

const MAX_FILE_BYTES = 5_000_000;
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function formatFileSize(bytes) {
    return (Number(bytes || 0) / (1024 * 1024)).toFixed(2) + " MB";
}

export default function ProfilePhotoManager({ user, csrfToken, onPhotoChange }) {
    const toast = useToast();
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState("");
    const [loadedPhotoUrl, setLoadedPhotoUrl] = useState("");
    const [failedPhotoUrl, setFailedPhotoUrl] = useState("");
    const [uploading, setUploading] = useState(false);
    const [removing, setRemoving] = useState(false);
    const [progress, setProgress] = useState(0);
    const abortControllerRef = useRef(null);

    useEffect(() => {
        if (!previewUrl) return undefined;
        return () => URL.revokeObjectURL(previewUrl);
    }, [previewUrl]);

    function clearSelection() {
        setSelectedFile(null);
        setPreviewUrl("");
        setProgress(0);
    }

    function selectPhoto(event) {
        const file = event.target.files?.[0] || null;
        event.target.value = "";

        if (!file) return;
        if (!ACCEPTED_TYPES.has(file.type)) {
            toast.warning("Formato de imagem não aceito", "Use uma foto JPG, PNG ou WebP.");
            return;
        }
        if (file.size < 12 || file.size > MAX_FILE_BYTES) {
            toast.warning("Tamanho de imagem inválido", "A foto deve ter entre 12 bytes e 5 MB.");
            return;
        }

        setSelectedFile(file);
        setPreviewUrl(URL.createObjectURL(file));
        setProgress(0);
    }

    async function savePhoto() {
        if (!selectedFile || uploading || removing) return;

        const controller = new AbortController();
        abortControllerRef.current = controller;
        setUploading(true);
        setMessage("");
        setProgress(0);
        try {
            const result = await uploadProfilePhoto({
                file: selectedFile,
                csrfToken,
                signal: controller.signal,
                onProgress: setProgress,
            });

            onPhotoChange({
                photoId: result.id,
                photoUrl: result.url || "",
            });
            clearSelection();
            toast.success("Foto de perfil atualizada com sucesso", "Sua nova foto já está vinculada ao perfil.");
        } catch (error) {
            if (error.name === "AbortError") {
                toast.info("Envio cancelado", "A foto anterior foi preservada.");
            } else {
                toast.error("Não foi possível atualizar a foto de perfil", error.message || "Tente novamente.");
            }
        } finally {
            abortControllerRef.current = null;
            setUploading(false);
        }
    }

    async function removePhoto() {
        if (!user.photoId || removing || uploading) return;
        const confirmed = window.confirm("Remover sua foto de perfil? O arquivo será restringido no Drive e o registro será preservado.");
        if (!confirmed) return;

        setRemoving(true);
        setMessage("");
        try {
            await removeProfilePhoto(user.photoId, csrfToken);
            onPhotoChange({ photoId: "", photoUrl: "" });
            clearSelection();
            toast.success("Foto removida com sucesso", "O acesso ao arquivo anterior foi restringido.");
        } catch (error) {
            toast.error("Não foi possível remover a foto de perfil", error.message || "Tente novamente.");
        } finally {
            setRemoving(false);
        }
    }

    return (
        <section className="demo-profile-photo" aria-labelledby="profile-photo-heading">
            <div className="demo-profile-photo-preview" aria-hidden="true">
                {previewUrl ? (
                    <img src={previewUrl} alt="" />
                ) : user.photoUrl && failedPhotoUrl !== user.photoUrl ? (
                    <span className="demo-profile-photo-image-frame" aria-busy={loadedPhotoUrl !== user.photoUrl}>
                        {loadedPhotoUrl !== user.photoUrl && <Skeleton className="demo-profile-photo-skeleton" />}
                        <img
                            className={loadedPhotoUrl === user.photoUrl ? "is-loaded" : ""}
                            src={user.photoUrl}
                            alt=""
                            onLoad={() => setLoadedPhotoUrl(user.photoUrl)}
                            onError={() => setFailedPhotoUrl(user.photoUrl)}
                        />
                    </span>
                ) : (
                    <UserRound size={30} />
                )}
            </div>

            <div className="demo-profile-photo-content">
                <div>
                    <h3 id="profile-photo-heading">Foto de perfil</h3>
                    <p>Adicione uma foto para identificar sua conta. JPG, PNG ou WebP, até 5 MB.</p>
                </div>

                <div className="demo-profile-photo-actions">
                    <label className="demo-profile-photo-picker">
                        <Camera size={15} aria-hidden="true" />
                        <span>{user.photoUrl ? "Escolher outra foto" : "Escolher foto"}</span>
                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={selectPhoto}
                            disabled={uploading || removing}
                        />
                    </label>
                    {selectedFile && (
                        <Button type="button" onClick={savePhoto} disabled={uploading || removing}>
                            {uploading
                                ? <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
                                : <UploadCloud size={15} aria-hidden="true" />}
                            {uploading ? "Enviando " + progress + "%" : "Salvar foto"}
                        </Button>
                    )}
                    {selectedFile && (
                        <Button type="button" variant="secondary" size="sm" onClick={clearSelection} disabled={uploading}>
                            <X size={14} aria-hidden="true" /> Cancelar
                        </Button>
                    )}
                    {uploading && (
                        <Button type="button" variant="secondary" size="sm" onClick={() => abortControllerRef.current?.abort()}>
                            <X size={14} aria-hidden="true" /> Interromper envio
                        </Button>
                    )}
                    {!selectedFile && user.photoId && (
                        <Button type="button" variant="ghost" size="sm" onClick={removePhoto} disabled={uploading || removing}>
                            {removing
                                ? <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />
                                : <Trash2 size={14} aria-hidden="true" />}
                            Remover foto
                        </Button>
                    )}
                </div>

                {uploading && (
                    <div className="demo-profile-photo-progress" role="progressbar" aria-label="Progresso do envio da foto" aria-valuemin="0" aria-valuemax="100" aria-valuenow={progress}>
                        <span style={{ width: progress + "%" }} />
                    </div>
                )}
                {selectedFile && <small className="demo-profile-photo-file">{selectedFile.name} · {formatFileSize(selectedFile.size)}</small>}
            </div>
        </section>
    );
}
