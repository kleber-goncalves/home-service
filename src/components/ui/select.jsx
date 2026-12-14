import { forwardRef, useContext, useEffect, useState } from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { DialogPortalContext } from "@/contexts/dialog-portal-context";

export const Select = SelectPrimitive.Root;
export const SelectGroup = SelectPrimitive.Group;
export const SelectValue = SelectPrimitive.Value;

export const SelectTrigger = forwardRef(function SelectTrigger({ className, children, ...props }, ref) {
    return (
        <SelectPrimitive.Trigger ref={ref} className={cn("ui-select-trigger", className)} {...props}>
            <span className="ui-select-value">{children}</span>
            <SelectPrimitive.Icon className="ui-select-icon" aria-hidden="true"><ChevronDown size={16} strokeWidth={1.8} /></SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
    );
});

export const SelectContent = forwardRef(function SelectContent({ className, children, container, position = "popper", sideOffset = 4, ...props }, ref) {
    const dialogRef = useContext(DialogPortalContext);
    const [dialogContainer, setDialogContainer] = useState(null);

    useEffect(() => {
        if (!container && dialogRef?.current) setDialogContainer(dialogRef.current);
    }, [container, dialogRef]);

    // Resolve the dialog node after mount; on the first render it is not yet open.
    const portalContainer = container ?? (dialogRef ? dialogContainer : undefined);
    if (dialogRef && !portalContainer) return null;

    return (
        <SelectPrimitive.Portal container={portalContainer}>
            <SelectPrimitive.Content ref={ref} position={position} sideOffset={sideOffset} className={cn("ui-select-content", className)} {...props}>
                <SelectPrimitive.ScrollUpButton className="ui-select-scroll-button"><ChevronUp size={14} aria-hidden="true" /></SelectPrimitive.ScrollUpButton>
                <SelectPrimitive.Viewport className="ui-select-viewport">{children}</SelectPrimitive.Viewport>
                <SelectPrimitive.ScrollDownButton className="ui-select-scroll-button"><ChevronDown size={14} aria-hidden="true" /></SelectPrimitive.ScrollDownButton>
            </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
    );
});

export const SelectLabel = forwardRef(function SelectLabel({ className, ...props }, ref) {
    return <SelectPrimitive.Label ref={ref} className={cn("ui-select-label", className)} {...props} />;
});

export const SelectItem = forwardRef(function SelectItem({ className, children, ...props }, ref) {
    return (
        <SelectPrimitive.Item ref={ref} className={cn("ui-select-item", className)} {...props}>
            <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
            <SelectPrimitive.ItemIndicator className="ui-select-item-indicator"><Check size={14} strokeWidth={2.2} aria-hidden="true" /></SelectPrimitive.ItemIndicator>
        </SelectPrimitive.Item>
    );
});

export const SelectSeparator = forwardRef(function SelectSeparator({ className, ...props }, ref) {
    return <SelectPrimitive.Separator ref={ref} className={cn("ui-select-separator", className)} {...props} />;
});
