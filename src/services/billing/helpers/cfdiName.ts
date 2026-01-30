// Normaliza nombre de receptor para CFDI 4.0
export function normalizeCfdiName(name: string, rfc: string): string {
  const r = (rfc || "").toUpperCase().trim();

  // Caso RFC genérico nacional → nombre obligatorio exacto
  if (r === "XAXX010101000") return "PUBLICO EN GENERAL";

  // Quitar números y símbolos “decorativos”, colapsar espacios y poner mayúsculas
  const cleaned = (name || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // sin acentos
    .replace(/[^\p{L}\s.]/gu, " ")                    // solo letras, puntos y espacios
    .replace(/\s+/g, " ")                             // colapsa espacios
    .trim()
    .toUpperCase();

  return cleaned;
}
