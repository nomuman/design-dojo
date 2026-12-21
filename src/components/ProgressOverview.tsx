"use client";

import { useEffect, useState } from "react";
import { PageLink } from "@/components/PageLink";
import { ArrowRight, BookOpen, PenLine } from "lucide-react";
import { completedSections, loadDraft, nextLesson, sections, storage, type Draft } from "@/lib/answers";
import { topic } from "@/lib/topics";

type Lesson = { slug: string; title: string };
export function ProgressOverview({
  exercises,
  mode = "home",
}: {
  exercises: Lesson[];
  mode?: "home" | "cases" | "exercises";
}) {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  useEffect(() => {
    function update() {
      const source = storage();
      setDrafts(exercises.map(({ slug }) => loadDraft(source, slug)));
    }
    const timer = setTimeout(update, 0);
    window.addEventListener("storage", update);
    window.addEventListener("pageshow", update);
    window.addEventListener("focus", update);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("storage", update);
      window.removeEventListener("pageshow", update);
      window.removeEventListener("focus", update);
    };
  }, [exercises]);
  const Heading = mode === "home" ? "h3" : "h2";
  const next = nextLesson(drafts);
  const started = drafts.some((item) => completedSections(item.answers) > 0);
  const exercise = exercises.find((item) => item.slug === next?.slug);
  return (
    <>
      {drafts.some((item) => item.status !== "ready") && (
        <p role="status" className="notice">
          一部の回答を読み込めませんでした。演習ページで保存状態を確認してください。
        </p>
      )}
      {started && next && exercise && mode !== "cases" && (
        <div className="resume">
          <PageLink
            className="action"
            href={"/exercises/" + next.slug + (next.review ? "/solution" : "#write-" + next.section)}
          >
            {topic(exercise.slug, exercise.title).name}
            {next.review
              ? "を見直す"
              : drafts.some((d) => d.slug === next.slug && completedSections(d.answers) > 0)
                ? "の続きへ"
                : "を始める"}
            <ArrowRight aria-hidden size={18} />
          </PageLink>
        </div>
      )}
      <ol className="lesson-list">
        {exercises.map(({ slug, title }, index) => {
          const info = topic(slug, title);
          const draft = drafts.find((item) => item.slug === slug);
          const count = completedSections(draft?.answers ?? {});
          const unfilled = sections.find((section) => !draft?.answers[section.id]?.trim());
          const url = "/exercises/" + slug;
          const open = count && unfilled ? url + "#write-" + unfilled.id : url;
          return (
            <li key={slug}>
              <span className="lesson-number" aria-hidden>
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="lesson-copy">
                <Heading>
                  <PageLink href={mode === "cases" ? "/cases/" + slug : open}>{info.name}</PageLink>
                </Heading>
                <p>{info.decision}</p>
                {mode !== "cases" && (
                  <span className="count">
                    <span className="pieces" aria-hidden>
                      {sections.map((item) => (
                        <i key={item.id} data-filled={Boolean(draft?.answers[item.id]?.trim())} />
                      ))}
                    </span>
                    {draft && draft.status !== "ready"
                      ? "保存状態を確認"
                      : count
                        ? count + " / " + sections.length + " 項目を記入"
                        : "未記入"}
                  </span>
                )}
              </div>
              <div className="lesson-actions">
                <PageLink href={"/cases/" + slug} aria-label={info.name + "の設計を読む"}>
                  <BookOpen size={17} aria-hidden />
                  設計を読む
                </PageLink>
                <PageLink href={open} aria-label={info.name + "の演習"}>
                  <PenLine size={16} aria-hidden />
                  {count && unfilled ? "続きから" : "演習を開く"}
                </PageLink>
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}
