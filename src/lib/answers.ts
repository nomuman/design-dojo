export const sections = [
  { id: "folder", label: "フォルダ・ファイル構成", short: "構成", reference: "architecture" },
  { id: "tech", label: "技術選定", short: "技術選定", reference: "architecture" },
  { id: "api", label: "API設計", short: "API設計", reference: "api-design" },
  { id: "db", label: "DB設計", short: "DB設計", reference: "er-diagram" },
] as const;

export type SectionID = (typeof sections)[number]["id"];
export type Answers = Partial<Record<SectionID, string>>;
export type Draft = {
  slug: string;
  answers: Answers;
  revision: string | null;
  updated: number;
  status: "ready" | "unavailable" | "conflict" | "damaged";
};
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem"> | null;

export function storageKey(slug: string) {
  return "design-dojo-exercise-" + slug;
}

export function storage(): Store {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadDraft(source: Store, slug: string): Draft {
  const draft: Draft = { slug, answers: {}, revision: null, updated: 0, status: "ready" };
  if (!source) return { ...draft, status: "unavailable" };
  try {
    draft.revision = source.getItem(storageKey(slug));
  } catch {
    return { ...draft, status: "unavailable" };
  }
  if (draft.revision === null) return draft;
  try {
    const data: unknown = JSON.parse(draft.revision);
    if (!data || typeof data !== "object" || Array.isArray(data)) return { ...draft, status: "damaged" };
    const row = data as Record<string, unknown>;
    for (const { id } of sections) {
      if (!Object.hasOwn(row, id)) continue;
      const value = row[id];
      if (typeof value === "string") draft.answers[id] = value;
      else draft.status = "damaged";
    }
    if (typeof row.updated === "number" && Number.isSafeInteger(row.updated) && row.updated >= 0)
      draft.updated = row.updated;
    if (Object.keys(row).some((key) => key !== "updated" && !sections.some((item) => item.id === key)))
      draft.status = "damaged";
    return draft;
  } catch {
    return { ...draft, status: "damaged" };
  }
}

function persist(source: Store, draft: Draft, answers: Answers | null, updated: number): Draft {
  const local = { ...draft, answers: answers ?? draft.answers };
  if (draft.status === "conflict" || (answers && draft.status === "damaged")) return local;
  if (!source) return { ...local, status: "unavailable" };
  const key = storageKey(draft.slug);
  try {
    if (source.getItem(key) !== draft.revision) return { ...local, status: "conflict" };
    const revision = answers ? JSON.stringify({ ...answers, updated }) : null;
    if (revision === null) source.removeItem(key);
    else source.setItem(key, revision);
    return { slug: draft.slug, answers: answers ?? {}, revision, updated, status: "ready" };
  } catch {
    return { ...local, status: "unavailable" };
  }
}

export function storeDraft(source: Store, draft: Draft, answers: Answers, updated = Date.now()) {
  return persist(source, draft, answers, updated);
}

export function eraseDraft(source: Store, draft: Draft) {
  return persist(source, draft, null, 0);
}

export function warningFor(draft: Draft) {
  switch (draft.status) {
    case "ready":
      return;
    case "conflict":
      return "別のタブで回答が変わりました。上書きを止めています。今の回答を書き出してからページを開き直してください。";
    case "damaged":
      return "保存した内容をすべて読み取れませんでした。上書きを止めています。読めた分を書き出してから、必要ならこの演習の回答をクリアしてください。";
    case "unavailable":
      return "このブラウザの保存領域を使えません。ページを閉じる前に今の回答を書き出してください。";
  }
}

export function readAnswers(slug: string) {
  const draft = loadDraft(storage(), slug);
  return { answers: draft.answers, warning: warningFor(draft) };
}

export function completedSections(answers: Answers) {
  return sections.filter(({ id }) => answers[id]?.trim()).length;
}

export function nextLesson(drafts: Draft[]) {
  const ready = drafts.filter((item) => item.status === "ready");
  const latest = [...ready].sort((a, b) => b.updated - a.updated);
  const reading = latest.find((item) => {
    const count = completedSections(item.answers);
    return count > 0 && count < sections.length;
  });
  const draft = reading ?? ready.find((item) => completedSections(item.answers) === 0) ?? latest[0];
  if (!draft) return;
  const missing = sections.find(({ id }) => !draft.answers[id]?.trim());
  return { slug: draft.slug, section: missing?.id ?? "folder", review: !missing };
}

export function answerText(title: string, answers: Answers) {
  const lines = [title];
  for (const { id, label } of sections) {
    lines.push("", label, answers[id]?.trim() ? (answers[id] ?? "") : "未記入");
  }
  return lines.join("\n") + "\n";
}
