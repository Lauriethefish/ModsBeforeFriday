import type { ReactElement } from "react";
import "../css/LabelledIconButton.css";

type LabelledIconButtonProps = {
    label: string;
    icon: string | ReactElement;
    iconOnly?: boolean;
    className?: string;
} & (
    | { href: string; referrerPolicy?: React.HTMLAttributeReferrerPolicy }
    | { onClick: () => void; opensDialog?: boolean }
);

export function LabelledIconButton(props: LabelledIconButtonProps) {
    const { label, icon, iconOnly, className = "" } = props;
    const attributes = {
        className: `discreetButton labelledIconButton ${className}`.trim(),
        "aria-label": label,
        title: label
    };
    const content = <>
        {!iconOnly && <span>{label}</span>}
        {typeof icon === "string" ? <img src={icon} alt="" width={22} /> : icon}
    </>;

    if ("href" in props) {
        return <a {...attributes} href={props.href} target="_blank" referrerPolicy={props.referrerPolicy}>
            {content}
        </a>;
    }
    return <button {...attributes} type="button" onClick={props.onClick}
        aria-haspopup={props.opensDialog ? "dialog" : undefined}>
        {content}
    </button>;
}
