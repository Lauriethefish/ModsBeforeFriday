import type { ModRepoMod } from "../ModsRepo";

import "../css/ModAiBadge.css";

export function ModAiBadge({ ai }: Pick<ModRepoMod, "ai">) {
    if (ai !== "assisted" && ai !== "fully-vibed") return null;

    const assisted = ai === "assisted";
    const label = assisted ? "AI Assisted" : "Vibe Coded";
    const description = assisted ? "This mod was made with AI assistance" : "This mod was largely written by AI";
    return <span className={assisted ? "modAiBadge assisted" : "modAiBadge vibed"}
        role="img" aria-label={label} title={`${label} — ${description}`}>
        <span>{label}</span>
    </span>;
}
