import { useId, useState } from "react";
import { ImagePlus, UploadCloud } from "lucide-react";

export default function ServiceImagePicker({ disabled = false, remainingSlots, onSelect }) {
    const inputId = useId();
    const [isDragging, setIsDragging] = useState(false);
    const isDisabled = disabled || remainingSlots <= 0;

    function hasFiles(event) {
        return Array.from(event.dataTransfer?.types || []).includes("Files");
    }

    function handleDragEnter(event) {
        if (!hasFiles(event)) return;
        event.preventDefault();
        if (!isDisabled) setIsDragging(true);
    }

    function handleDragOver(event) {
        if (!hasFiles(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = isDisabled ? "none" : "copy";
        if (!isDisabled) setIsDragging(true);
    }

    function handleDragLeave(event) {
        if (!event.currentTarget.contains(event.relatedTarget)) {
            setIsDragging(false);
        }
    }

    function handleDrop(event) {
        event.preventDefault();
        setIsDragging(false);
        if (isDisabled || !hasFiles(event)) return;
        onSelect?.(event.dataTransfer.files);
    }

    function handleInputChange(event) {
        onSelect?.(event.target.files);
        event.target.value = "";
    }

    return (
        <label
            htmlFor={inputId}
            className="demo-service-image-picker"
            data-dragging={isDragging}
            data-disabled={isDisabled}
            aria-disabled={isDisabled}
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
            <UploadCloud size={25} aria-hidden="true" />
            <span className="demo-service-image-picker-title">Arraste e solte imagens aqui</span>
            <span className="demo-service-image-picker-action">
                ou <strong>clique para selecionar</strong>
            </span>
            <small>
                JPG, PNG ou WebP · até 5 MB por arquivo · mais {remainingSlots} disponível(is)
            </small>
            <input
                id={inputId}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleInputChange}
                disabled={isDisabled}
            />
        </label>
    );
}
