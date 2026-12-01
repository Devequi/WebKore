import { ChevronDown } from "lucide-react";
import { useId } from "react";
import { getPositionOptions } from "../../../shared/positions.js";

export function PositionField({ modality, value, onChange, originalValue, error }) {
  const id = useId();
  const options = getPositionOptions(modality);
  const legacy = originalValue && options && !options.includes(originalValue);

  return <label htmlFor={id}>
    Posição
    {options ? <>
      <span className="position-field__select">
        <select id={id} name="position" value={value} onChange={onChange} required={originalValue === undefined}
          aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined}>
          <option value="" disabled>Selecione uma posição</option>
          {legacy && <option value={originalValue}>{originalValue} (posição cadastrada)</option>}
          {options.map((position) => <option key={position} value={position}>{position}</option>)}
        </select>
        <ChevronDown size={18} aria-hidden="true" />
      </span>
    </> : <input id={id} name="position" value={value} onChange={onChange} maxLength={191} />}
    {error && <small id={`${id}-error`} role="alert" className="position-field__error">{error}</small>}
  </label>;
}
