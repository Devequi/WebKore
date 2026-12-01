import { normalizeModality } from "./criteria.js";

const positionsByModality = {
  Futsal: Object.freeze(["Goleiro", "Fixo", "Ala", "Pivô"]),
  Futebol: Object.freeze(["Goleiro", "Zagueiro", "Lateral", "Volante", "Meia", "Ponta", "Atacante"]),
  Basquete: Object.freeze(["Armador", "Ala-armador", "Ala", "Ala-pivô", "Pivô"]),
  Vôlei: Object.freeze(["Levantador", "Ponteiro", "Central", "Oposto", "Líbero"]),
  Handebol: Object.freeze(["Goleiro", "Ponta esquerda", "Ponta direita", "Armador esquerdo", "Armador direito", "Armador central", "Pivô"])
};

export function getPositionOptions(modality) {
  return positionsByModality[normalizeModality(modality)] ?? null;
}

export function positionError(modality, position) {
  const options = getPositionOptions(modality);
  return options && !options.includes(position)
    ? `Selecione uma posição válida para ${normalizeModality(modality)}: ${options.join(", ")}.`
    : null;
}
