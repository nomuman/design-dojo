import rawContent from "@/generated/content.json";
import { readingOrder } from "./topics";

export type ContentSection = { id: string; title: string; content: string };
export type ContentMeta = {
  title: string;
  description: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  tags?: string[];
  order: number;
};
export type ContentItem = ContentMeta & { slug: string };
type Entry = { html: string; frontmatter: ContentMeta };

const exercises = new Map<string, Entry>(Object.entries(rawContent.exercises) as [string, Entry][]);

function chapters(input: Record<string, { html: string; frontmatter: object }>) {
  const grouped = new Map<string, Map<string, Entry>>();
  for (const [path, entry] of Object.entries(input)) {
    const [slug, id] = path.split("/");
    const parts = grouped.get(slug) ?? new Map<string, Entry>();
    parts.set(id, entry as Entry);
    grouped.set(slug, parts);
  }
  return grouped;
}

const cases = chapters(rawContent.cases);
const examples = chapters(rawContent.solutions);

function list(entries: Iterable<[string, Entry]>): ContentItem[] {
  return Array.from(entries, ([slug, entry]) => ({ slug, ...meta(entry) })).sort((a, b) => a.order - b.order);
}

function meta({ frontmatter }: Entry): ContentMeta {
  const { title, description, difficulty, tags, order } = frontmatter;
  return { title, description, difficulty, tags, order };
}

function read(parts: Map<string, Entry> | undefined, first: string) {
  const intro = parts?.get(first);
  if (!intro || !parts) return null;
  const order = [...readingOrder, ...Array.from(parts.keys()).filter((key) => !readingOrder.includes(key))];
  const sections: ContentSection[] = order.flatMap((id) => {
    const entry = parts.get(id);
    return entry ? [{ id, title: entry.frontmatter.title, content: entry.html }] : [];
  });
  return { meta: meta(intro), sections };
}

export function getAllCases() {
  const entries = new Map<string, Entry>();
  for (const [slug, parts] of cases) {
    const intro = parts.get("requirements");
    if (intro) entries.set(slug, intro);
  }
  return list(entries);
}
export function getAllExercises() {
  return list(exercises);
}
export function getCaseContent(slug: string) {
  return read(cases.get(slug), "requirements");
}
export function getSolutionContent(slug: string) {
  return read(examples.get(slug), "architecture");
}
export function getExerciseContent(slug: string) {
  const entry = exercises.get(slug);
  return entry ? { meta: meta(entry), content: entry.html } : null;
}
