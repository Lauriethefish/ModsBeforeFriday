import { useRef } from "react";
import { LabelledIconButton } from "./LabelledIconButton";
import type { ModRepoMod } from "../ModsRepo";
import "../css/Modal.css";
import "../css/DonationLink.css";

// Official assets: brand.github.com/foundations/logo, patreon.com/brand, cdn.ko-fi.com/cdn/cup-border.png
import githubIcon from "../icons/github.svg";
import patreonIcon from "../icons/patreon.svg";
import kofiIcon from "../icons/kofi.png";

function fundingProvider(url: URL) {
    const host = url.hostname.replace(/^www\./, "");
    if (host === "github.com" && url.pathname.startsWith("/sponsors/")) {
        return { name: "GitHub Sponsors", icon: githubIcon };
    }
    if (host === "patreon.com") return { name: "Patreon", icon: patreonIcon };
    if (host === "ko-fi.com") return { name: "Ko-fi", icon: kofiIcon };
}

function FundingOption({ url }: { url: URL }) {
    const provider = fundingProvider(url);
    const account = url.pathname.split("/").filter(Boolean).pop();

    return <a href={url.href} title={url.href} target="_blank" referrerPolicy="strict-origin">
        {provider && <img src={provider.icon} width={24} alt="" />}
        <span>
            {provider?.name ?? url.host}
            <small>{provider ? account : url.pathname}</small>
        </span>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor"
            strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 14 14 4M5 4h9v9" />
        </svg>
    </a>;
}

export function DonationLink({ name, funding }: Pick<ModRepoMod, "name" | "funding">) {
    const dialog = useRef<HTMLDialogElement>(null);
    if (!Array.isArray(funding) || !funding.length) return null;

    const links = [...new Set(funding)].flatMap(value => {
        try {
            const url = new URL(value);
            return url.protocol === "https:" && !url.username && !url.password ? [url] : [];
        } catch {
            return [];
        }
    });
    if (!links.length) return null;

    const label = "Support " + name;
    const heart = <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 21 3.6 12.6C-1.4 7.6 5.9-.1 11 5l1 1 1-1c5.1-5.1 12.4 2.6 7.4 7.6Z" />
    </svg>;
    const props = { className: "donation", label, icon: heart, iconOnly: true };
    if (links.length === 1) {
        return <LabelledIconButton {...props} href={links[0].href} referrerPolicy="strict-origin" />;
    }

    return <>
        <LabelledIconButton {...props} opensDialog onClick={() => dialog.current?.showModal()} />
        <dialog className="modal container" ref={dialog} aria-label={label}>
            <h2>{label}</h2>
            <div className="fundingLinks">
                {links.map(url => <FundingOption key={url.href} url={url} />)}
            </div>
            <form method="dialog" className="confirmButtons"><button autoFocus>OK</button></form>
        </dialog>
    </>;
}
