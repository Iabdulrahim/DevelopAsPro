/** Language-neutral helpers shared by the English and Arabic prompt templates. */

/** Collapses 3+ blank lines that can appear when optional values are empty. */
export function tidy(prompt: string): string {
  return prompt.replace(/\n{3,}/g, "\n\n").trim();
}
