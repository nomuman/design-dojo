"use client";

import { useEffect, useState } from "react";
import { PageLink } from "@/components/PageLink";
import type { ContentSection } from "@/lib/content";
import { readAnswers, sections, storageKey } from "@/lib/answers";
import { MermaidInit } from "@/components/MermaidInit";

export function DiffViewer({ slug, section }: { slug: string; section: ContentSection }) {
  const [stored, setStored] = useState<ReturnType<typeof readAnswers>>({ answers: {}, warning: undefined });
  useEffect(() => {
    const load = () => setStored(readAnswers(slug));
    const timer = window.setTimeout(load, 0);
    function check(event: StorageEvent) {
      if (event.key === null || event.key === storageKey(slug)) load();
    }
    window.addEventListener("storage", check);
    window.addEventListener("focus", load);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storage", check);
      window.removeEventListener("focus", load);
    };
  }, [slug]);
  const items = sections.filter((part) => part.reference === section.id);
  return (
    <div className="pair read-pair">
      <section className="my-draft">
        <h2>自分の回答</h2>
        {stored.warning && (
          <p className="notice" role="alert">
            {stored.warning}
          </p>
        )}
        {items.map((item) => (
          <div className="answer-summary" key={item.id}>
            <h3>{item.label}</h3>
            <pre tabIndex={0}>{stored.answers[item.id]?.trim() ? stored.answers[item.id] : "未記入"}</pre>
            <PageLink className="text-link" href={"/exercises/" + slug + "#write-" + item.id}>
              {item.short}を書き直す
            </PageLink>
          </div>
        ))}
      </section>
      <section className="example">
        <h2>設計例</h2>
        <div className="prose resource">
          <MermaidInit html={section.content} />
        </div>
      </section>
    </div>
  );
}
