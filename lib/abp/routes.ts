/**
 * Suggested routes of the student's app pages (shown in Step 2.2 and used in every Codex prompt, so
 * students see exactly what Codex is asked to build). The first page is "/", the others "/<name>";
 * names without a–z letters (e.g. Arabic) become "/page-N". Pure module.
 */
import { getPages, type AbpData } from "./data";

export function routesForNames(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((name, i) => {
    if (i === 0) return "/";
    let slug =
      name
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || `page-${i + 1}`;
    while (used.has(slug)) slug += `-${i + 1}`;
    used.add(slug);
    return `/${slug}`;
  });
}

export function pageRoutes(d: AbpData): string[] {
  return routesForNames(getPages(d).map((p) => p.name));
}
