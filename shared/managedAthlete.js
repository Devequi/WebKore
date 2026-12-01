import { calculateAge, todayDateOnly, validateBirthDate } from "./birthDate.js";
import { membershipPatch } from "./contracts.js";

export function managedBirthDate(value, today = todayDateOnly()) {
  validateBirthDate(value, today);
  if (calculateAge(value, today) > 125) throw new Error("Confira o ano de nascimento. A idade máxima aceita é 125 anos.");
  return value;
}

export function managedAthleteErrors(values, modality) {
  const errors = {};
  if (typeof values.name !== "string" || !values.name.trim() || values.name.length > 191)
    errors.name = "Informe o nome completo, com até 191 caracteres.";
  try { managedBirthDate(values.birthDate); } catch (error) { errors.birthDate = error.message; }
  try {
    if (membershipPatch({ number: values.number }, modality).number == null) errors.number = "Informe o número da camisa.";
  } catch (error) { errors.number = error.message; }
  try { membershipPatch({ position: values.position ?? "" }, modality); } catch (error) { errors.position = error.message; }
  return errors;
}
