export const sections = [
  { id: "folder", label: "フォルダ・ファイル構成" },
  { id: "tech", label: "技術選定" },
  { id: "api", label: "API設計" },
  { id: "db", label: "DB設計" },
] as const;

export type Answers = Partial<Record<(typeof sections)[number]["id"], string>>;

const key = (slug: string) => `design-dojo-exercise-${slug}`;
const unreadable = "保存した回答の一部を読み込めませんでした。再保存すると現在の入力で置き換わります。";

export function readAnswers(slug: string): { answers: Answers; warning?: string } {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(key(slug));
  } catch {
    return { answers: {}, warning: "このブラウザでは保存済みの回答を読み込めません。" };
  }
  if (raw === null) return { answers: {} };

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { answers: {}, warning: unreadable };
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { answers: {}, warning: unreadable };
  }
  const answers: Answers = {};
  let warning: string | undefined;
  for (const { id } of sections) {
    if (!Object.hasOwn(data, id)) continue;
    const value = (data as Record<string, unknown>)[id];
    if (typeof value === "string") answers[id] = value;
    else warning = unreadable;
  }
  return { answers, warning };
}

export function saveAnswers(slug: string, answers: Answers) {
  try {
    window.localStorage.setItem(key(slug), JSON.stringify(answers));
    return true;
  } catch {
    return false;
  }
}

export function clearAnswers(slug: string) {
  try {
    window.localStorage.removeItem(key(slug));
    return true;
  } catch {
    return false;
  }
}

export function progress(answers: Answers) {
  const filled = sections.filter(({ id }) => answers[id]?.trim()).length;
  return Math.round((filled / sections.length) * 100);
}
