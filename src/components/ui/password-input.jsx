import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function PasswordInput({
    id,
    name,
    value,
    onChange,
    onBlur,
    autoComplete,
    placeholder,
    ariaInvalid = false,
    ariaDescribedBy,
    required = false,
    disabled = false,
}) {
    const [visible, setVisible] = useState(false);

    return (
        <div className="auth-demo-input-wrap auth-demo-password-wrap">
            <Input
                id={id}
                name={name}
                type={visible ? "text" : "password"}
                autoComplete={autoComplete}
                placeholder={placeholder}
                value={value}
                onChange={onChange}
                onBlur={onBlur}
                aria-invalid={ariaInvalid}
                aria-describedby={ariaDescribedBy}
                required={required}
                disabled={disabled}
            />
            <button
                type="button"
                className="auth-demo-password-toggle"
                aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
                title={visible ? "Ocultar senha" : "Mostrar senha"}
                onClick={() => setVisible((current) => !current)}
                disabled={disabled}
            >
                {visible
                    ? <EyeOff size={17} aria-hidden="true" />
                    : <Eye size={17} aria-hidden="true" />}
            </button>
        </div>
    );
}
