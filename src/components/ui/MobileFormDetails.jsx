import { useState } from "react";
import { useMobileCards } from "../../hooks/useMobileCards.js";

export function MobileFormDetails({ title, indicator, className, children }) {
  const mobile = useMobileCards();
  const [expanded, setExpanded] = useState(false);

  function toggle(event) {
    event.preventDefault();
    setExpanded(value => !value);
  }

  // Keep the fields mounted and the last mobile choice independent of desktop visibility.
  return <details className={className} open={!mobile || expanded}>
    <summary hidden={!mobile} onClick={mobile ? toggle : undefined}>
      {mobile && <>{title}{indicator}</>}
    </summary>
    {!mobile && <h4>{title}</h4>}
    {children}
  </details>;
}
