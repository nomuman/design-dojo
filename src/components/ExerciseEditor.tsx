"use client";

import { useEffect, useState } from "react";
import { PageLink } from "@/components/PageLink";
import { ArrowRight, ArrowUp, Check, Columns2, Download } from "lucide-react";
import {
  Root as Tabs,
  Content as TabsContent,
  List as TabsList,
  Trigger as TabsTrigger,
} from "@radix-ui/react-tabs";
import { MermaidInit } from "@/components/MermaidInit";
import type { ContentSection } from "@/lib/content";
import {
  answerText,
  completedSections,
  eraseDraft,
  loadDraft,
  sections,
  storage,
  storageKey,
  storeDraft,
  warningFor,
  type Answers,
  type Draft,
  type SectionID,
} from "@/lib/answers";
import { topic } from "@/lib/topics";

type Props = { slug: string; title: string; examples: ContentSection[] };

function download(title: string, draft: Draft) {
  const url = URL.createObjectURL(
    new Blob([answerText(title, draft.answers)], { type: "text/plain;charset=utf-8" }),
  );
  const file = document.createElement("a");
  file.href = url;
  file.download = draft.slug + ".txt";
  file.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function ExerciseEditor({ slug, title, examples }: Props) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [current, select] = useState<SectionID>("folder");
  const [focusTarget, focusAnswer] = useState<SectionID | null>(null);
  const [compare, setCompare] = useState(false);
  const [message, setMessage] = useState("");
  const [cleared, setCleared] = useState<Answers | null>(null);
  const info = topic(slug, title);

  useEffect(() => {
    function fromHash() {
      const section = sections.find((part) => window.location.hash === "#write-" + part.id);
      if (!section) return;
      select(section.id);
      focusAnswer(section.id);
    }
    const init = window.setTimeout(() => {
      setDraft(loadDraft(storage(), slug));
      fromHash();
    }, 0);
    const check = (event: StorageEvent) => {
      if (event.key !== null && event.key !== storageKey(slug)) return;
      setMessage("");
      setCleared(null);
      setDraft((value) =>
        value?.status === "ready" && value.revision !== event.newValue
          ? { ...value, status: "conflict" }
          : value,
      );
    };
    window.addEventListener("hashchange", fromHash);
    window.addEventListener("storage", check);
    return () => {
      window.clearTimeout(init);
      window.removeEventListener("storage", check);
      window.removeEventListener("hashchange", fromHash);
    };
  }, [slug]);

  const warning = draft && warningFor(draft);
  const unprotected = Boolean(warning && draft && Object.values(draft.answers).some((text) => text?.length));
  useEffect(() => {
    if (!unprotected) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    const leave = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (
        !(target instanceof HTMLAnchorElement) ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.altKey ||
        event.metaKey ||
        event.shiftKey ||
        event.ctrlKey ||
        target.download ||
        target.target === "_blank"
      )
        return;
      const url = new URL(target.href);
      if (
        url.origin === location.origin &&
        url.pathname === location.pathname &&
        url.search === location.search
      )
        return;
      if (!window.confirm("保存できていない入力があります。書き出さずに移動しますか？")) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    document.addEventListener("click", leave, true);
    window.addEventListener("beforeunload", warn);
    return () => {
      document.removeEventListener("click", leave, true);
      window.removeEventListener("beforeunload", warn);
    };
  }, [unprotected]);

  function change(id: SectionID, text: string) {
    if (!draft) return;
    setMessage("");
    setCleared(null);
    setDraft(storeDraft(storage(), draft, { ...draft.answers, [id]: text }));
  }

  function choose(id: SectionID) {
    focusAnswer(null);
    select(id);
    const url = new URL(window.location.href);
    url.hash = "write-" + id;
    window.history.replaceState(window.history.state, "", url);
  }

  const ready = draft !== null;
  useEffect(() => {
    if (!ready || current !== focusTarget) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById("write")?.scrollIntoView({ block: "start" });
      document.getElementById("answer-" + current)?.focus();
      focusAnswer(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [current, focusTarget, ready]);

  function reset() {
    if (!draft || !window.confirm("この演習の入力と保存した回答を消しますか？")) return;
    const next = eraseDraft(storage(), draft);
    if (next.status === "ready" && draft.status === "ready" && completedSections(draft.answers)) {
      setCleared(draft.answers);
    }
    setDraft(next);
    setMessage(
      next.status === "ready" ? "この演習の回答を消しました。" : "削除できませんでした。入力は残っています。",
    );
  }

  function restoreCleared() {
    if (!draft || !cleared || draft.revision !== null || draft.status !== "ready") return;
    const next = storeDraft(storage(), draft, cleared);
    setDraft(next);
    setCleared(null);
    setMessage(next.status === "ready" ? "回答を元に戻しました。" : "");
    focusAnswer(current);
  }

  function loadSaved() {
    if (!window.confirm("今の入力を破棄して、保存済みの回答を読み込みますか？")) return;
    const next = loadDraft(storage(), slug);
    if (next.status !== "ready") {
      setMessage("保存済みの回答を読めません。入力は残っています。");
      return;
    }
    setDraft(next);
    setCleared(null);
    setMessage(
      next.revision === null ? "別のタブで回答が削除されました。" : "保存済みの回答を読み込みました。",
    );
    focusAnswer(current);
  }

  const answers = draft?.answers ?? {};
  const written = completedSections(answers);
  const state =
    message ||
    (draft?.status === "ready"
      ? draft.revision === null
        ? "このブラウザに自動保存"
        : "保存済み"
      : draft
        ? "自動保存を停止中"
        : "回答を読み込み中");
  const index = sections.findIndex((part) => part.id === current);
  const next = sections[index + 1];
  const canCompare = examples.length > 0;
  const solution = "/exercises/" + slug + "/solution#read-" + current;

  return (
    <section id="write" aria-labelledby="write-title" className="editor">
      <div className="editor-tools">
        <div className="editor-bar">
          <h2 id="write-title">設計案</h2>
          {written > 0 && (
            <span className="count">
              {written} / {sections.length} 項目
            </span>
          )}
        </div>
        <div className="save-bar">
          <span role="status">{state}</span>
          <div>
            {cleared && draft?.status === "ready" && (
              <button type="button" className="text-button" onClick={restoreCleared}>
                元に戻す
              </button>
            )}
            {draft?.status === "unavailable" && (
              <button
                className="text-button"
                type="button"
                onClick={() => {
                  setDraft(storeDraft(storage(), draft, answers));
                  setMessage("");
                }}
              >
                保存を再試行
              </button>
            )}
            {draft && written > 0 && (
              <button className="text-button" type="button" onClick={() => download(info.name, draft)}>
                <Download size={16} aria-hidden />
                書き出す
              </button>
            )}
            {draft && (draft.revision !== null || written > 0 || draft.status === "conflict") && (
              <button
                className="text-button danger"
                disabled={draft.status === "conflict"}
                type="button"
                onClick={reset}
              >
                クリア
              </button>
            )}
          </div>
        </div>
      </div>
      {warning && (
        <div className="notice">
          <p role="alert">{warning}</p>
          {draft?.status === "conflict" && (
            <button type="button" className="text-button" onClick={loadSaved}>
              保存済みの回答を読み込む
            </button>
          )}
        </div>
      )}
      <Tabs value={current} onValueChange={(value) => choose(value as SectionID)}>
        <TabsList aria-label="記入する項目" className="practice-tabs">
          {sections.map((part) => (
            <TabsTrigger value={part.id} key={part.id}>
              {part.short}
              {answers[part.id]?.trim() && (
                <>
                  <Check size={14} aria-hidden />
                  <span className="sr-only">記入済み</span>
                </>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
        {sections.map((part) => {
          const sample = examples.find((study) => study.id === part.reference);
          return (
            <TabsContent value={part.id} key={part.id}>
              <div className="editor-prompt">
                <label className="sr-only" htmlFor={"answer-" + part.id}>
                  {part.label}
                </label>
                <p id={"hint-" + part.id}>{info.questions[part.id]}</p>
              </div>
              {canCompare && (
                <button
                  className="text-button compare"
                  aria-expanded={compare}
                  onClick={() => setCompare(!compare)}
                >
                  <Columns2 size={17} aria-hidden />
                  {compare ? "設計例を閉じる" : "設計例と並べる"}
                </button>
              )}
              <div className={compare ? "pair" : "single"}>
                <div className="writing">
                  {compare && <h3>自分の回答</h3>}
                  <textarea
                    id={"answer-" + part.id}
                    aria-describedby={"hint-" + part.id}
                    spellCheck={false}
                    disabled={!draft}
                    value={answers[part.id] ?? ""}
                    onChange={(event) => change(part.id, event.target.value)}
                  />
                  <div className="writer-meta">
                    <span>{Array.from(answers[part.id] ?? "").length}文字</span>
                    {next ? (
                      <button
                        className="text-button"
                        onClick={() => {
                          choose(next.id);
                          focusAnswer(next.id);
                        }}
                      >
                        {next.short}へ
                        <ArrowRight size={16} aria-hidden />
                      </button>
                    ) : null}
                  </div>
                </div>
                {compare && sample && (
                  <div className="example">
                    <h3>設計例</h3>
                    <div className="prose resource" role="region" aria-label={part.label + "の設計例"}>
                      <MermaidInit html={sample.content} />
                    </div>
                    <button className="text-button" type="button" onClick={() => focusAnswer(part.id)}>
                      <ArrowUp size={16} aria-hidden />
                      自分の回答に戻る
                    </button>
                  </div>
                )}
              </div>
            </TabsContent>
          );
        })}
      </Tabs>
      {!warning && canCompare && (
        <PageLink className="text-link" href={solution}>
          設計例をまとめて読む
          <ArrowRight size={17} aria-hidden />
        </PageLink>
      )}
    </section>
  );
}
