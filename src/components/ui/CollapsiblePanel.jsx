import { useId, useRef, useState } from "react";
import { useMobileCards } from "../../hooks/useMobileCards.js";
import { ChevronDown } from "lucide-react";
import { isPanelSurfaceClick } from "./panelInteraction.js";
import "./CollapsiblePanel.css";

export function CollapsiblePanel({ title, subtitle, icon: Icon, eyebrow, children, actions, className = "", headingClassName = "", initialOpen = true, collapseMode = "always" }) {
  const mobile = useMobileCards();
  const interactive = collapseMode === "always" || collapseMode === "mobile" && mobile;
  const [expanded, setOpen] = useState(initialOpen);
  const open = !interactive || expanded;
  const contentId = useId();
  const headingRef = useRef(null);
  const panelRef = useRef(null);
  function toggle() {
    if (open && panelRef.current?.contains(document.activeElement)) headingRef.current?.focus({ preventScroll: true });
    setOpen((current) => !current);
  }
  function clickSurface(event) {
    if (isPanelSurfaceClick(event)) toggle();
  }
  const identity = <span className="collapsible-panel__identity">{eyebrow && <span className="eyebrow">{eyebrow}</span>}<span className="collapsible-panel__title">{Icon && <Icon size={21} aria-hidden="true" />}{title}</span></span>;
  return <section ref={panelRef} className={`panel collapsible-panel ${interactive ? "collapsible-panel--surface" : ""} ${className}`} data-collapsed={!open}
    onClick={interactive ? clickSurface : undefined}>
    <div className={`section-heading ${headingClassName}`}>
      <div className="collapsible-panel__heading"><h2>
        {interactive ? <button ref={headingRef} type="button" className="collapsible-panel__heading-toggle" aria-label={title}
          aria-expanded={open} aria-controls={contentId} onClick={toggle}>
          {identity}
          <ChevronDown size={18} aria-hidden="true" />
        </button> : identity}
      </h2>{open && subtitle && <p>{subtitle}</p>}</div>
      {open && actions && <div className="collapsible-panel__actions">
        {actions}
      </div>}
    </div>
    <div id={contentId} className="collapsible-panel__content" aria-hidden={!open || undefined} inert={!open}>
      <div className="collapsible-panel__content-inner"><div className="collapsible-panel__body">{children}</div></div>
    </div>
  </section>;
}
