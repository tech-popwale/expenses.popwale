export const REFERENCES = ["Meta", "Insta", "BNI", "Google", "Interior", "Other"] as const;

// Keep using the existing source column so older project text remains intact.
export function parseReference(source: string | null | undefined) {
  const text = source?.trim() ?? "";
  if (!text) return { reference: "", remarks: "" };
  const option = REFERENCES.find(value => value.toLowerCase() === text.toLowerCase());
  if (option) return { reference: option, remarks: "" };
  return { reference: "Other", remarks: text.replace(/^other:\s*/i, "") };
}

export function serializeReference(reference: string, remarks: string): string | null {
  if (!reference) return null;
  if (!REFERENCES.some(value => value === reference)) throw new Error("Choose a valid reference");
  if (reference !== "Other") return reference;
  if (!remarks.trim()) throw new Error("Enter remarks for Other reference");
  return `Other: ${remarks.trim()}`;
}

export function referenceLabel(source: string | null, t: (key: string) => string) {
  const { reference, remarks } = parseReference(source);
  return reference ? `${t(reference)}${remarks ? `: ${remarks}` : ""}` : null;
}