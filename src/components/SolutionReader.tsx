"use client";

import { useEffect, useState } from "react";
import {
  Root as Tabs,
  Content as TabsContent,
  List as TabsList,
  Trigger as TabsTrigger,
} from "@radix-ui/react-tabs";
import { DiffViewer } from "@/components/DiffViewer";
import { PageLink } from "@/components/PageLink";
import { sections } from "@/lib/answers";
import type { ContentSection } from "@/lib/content";
import { readingTitles } from "@/lib/topics";

type Props = { slug: string; name: string; examples: ContentSection[] };

export function SolutionReader({ slug, name, examples }: Props) {
  const [selected, setSelected] = useState("");

  useEffect(() => {
    function fromHash() {
      const hash = window.location.hash;
      setSelected(hash.startsWith("#read-") ? hash.slice(6) : "");
    }

    const frame = window.requestAnimationFrame(fromHash);
    window.addEventListener("hashchange", fromHash);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", fromHash);
    };
  }, []);

  const answer = sections.find((item) => item.id === selected);
  const chapter = answer?.reference ?? selected;
  const active = examples.find((part) => part.id === chapter) ?? examples[0];
  const resume = answer && answer.reference === active?.id ? "#write-" + answer.id : "";

  function choose(id: string) {
    const next = sections.find((item) => item.reference === id)?.id ?? id;
    setSelected(next);
    const url = new URL(window.location.href);
    url.hash = "read-" + next;
    window.history.replaceState(window.history.state, "", url);
  }

  return (
    <article className="study">
      <header className="lesson-heading">
        <PageLink className="parent" href={"/exercises/" + slug + resume}>
          演習に戻る
        </PageLink>
        <h1>{name}の設計例</h1>
        <p>自分の案と照らし合わせ、判断が違う箇所とその理由を確かめます。</p>
      </header>
      <Tabs value={active?.id} onValueChange={choose}>
        <TabsList className="practice-tabs" aria-label="読む項目">
          {examples.map((part) => (
            <TabsTrigger key={part.id} value={part.id}>
              {readingTitles[part.id] ?? part.title}
            </TabsTrigger>
          ))}
        </TabsList>
        {examples.map((part) => (
          <TabsContent key={part.id} value={part.id}>
            <DiffViewer slug={slug} section={part} />
          </TabsContent>
        ))}
      </Tabs>
    </article>
  );
}
