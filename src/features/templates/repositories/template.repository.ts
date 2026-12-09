import type { ProjectTemplate } from "../types/template.types";

const PERSONAL_KEY = "arqplan-personal-templates",
  FAVORITES_KEY = "arqplan-template-favorites",
  RECENT_KEY = "arqplan-template-recent";
const read = <T>(key: string, fallback: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "") as T;
  } catch {
    return fallback;
  }
};
const write = <T>(key: string, value: T) =>
  localStorage.setItem(key, JSON.stringify(value));

export const templateRepository = {
  personal: () => read<ProjectTemplate[]>(PERSONAL_KEY, []),
  savePersonal(template: ProjectTemplate) {
    const current = this.personal();
    write(PERSONAL_KEY, [
      ...current.filter((item) => item.id !== template.id),
      template,
    ]);
  },
  removePersonal(id: string) {
    write(
      PERSONAL_KEY,
      this.personal().filter((item) => item.id !== id),
    );
  },
  duplicatePersonal(id: string) {
    const source = this.personal().find((item) => item.id === id);
    if (!source) return;
    const copy = structuredClone(source);
    copy.id = crypto.randomUUID();
    copy.project.id = crypto.randomUUID();
    copy.name = `${copy.name} — cópia`;
    copy.publishedAt = new Date().toISOString();
    this.savePersonal(copy);
    return copy;
  },
  renamePersonal(id: string, name: string) {
    const source = this.personal().find((item) => item.id === id);
    if (!source || !name.trim()) return;
    this.savePersonal({
      ...source,
      name: name.trim(),
      project: {
        ...source.project,
        name: name.trim(),
        updatedAt: new Date().toISOString(),
      },
    });
  },
  favorites: () => read<string[]>(FAVORITES_KEY, []),
  toggleFavorite(id: string) {
    const current = this.favorites();
    const next = current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id];
    write(FAVORITES_KEY, next);
    return next;
  },
  recent: () => read<string[]>(RECENT_KEY, []),
  markRecent(id: string) {
    write(
      RECENT_KEY,
      [id, ...this.recent().filter((item) => item !== id)].slice(0, 20),
    );
  },
};
