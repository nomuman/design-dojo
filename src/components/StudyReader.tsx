"use client";

import { useEffect, useState } from "react";
import {
  Root as Tabs,
  Content as TabsContent,
  List as TabsList,
  Trigger as TabsTrigger,
} from "@radix-ui/react-tabs";
import { ArrowRight } from "lucide-react";
import { MermaidInit } from "@/components/MermaidInit";
import { DiffViewer } from "@/components/DiffViewer";
import { PageLink } from "@/components/PageLink";
import { sections } from "@/lib/answers";
import type { ContentSection } from "@/lib/content";
import { readingTitles } from "@/lib/topics";

type Props = { slug: string; name: string; chapters: ContentSection[] } & (
  { mode: "case"; decision: string } | { mode: "solution" }
);

export function StudyReader(props: Props) {
  const { slug, name, chapters } = props;
  const reading = props.mode === "case";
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
  const active = chapters.find((part) => part.id === chapter) ?? chapters[0];
  const resume = answer?.reference === active?.id ? answer : undefined;
  const practice = "/exercises/" + slug + (resume ? "#write-" + resume.id : "");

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
        <PageLink className="parent" href={reading ? "/cases" : practice}>
          {reading ? "設計を読む" : "演習に戻る"}
        </PageLink>
        <h1>{reading ? name : name + "の設計例"}</h1>
        {reading && <p>{props.decision}</p>}
      </header>
      <Tabs value={active?.id} onValueChange={choose}>
        <TabsList className="practice-tabs" aria-label="読む項目">
          {chapters.map((part) => (
            <TabsTrigger key={part.id} value={part.id}>
              {readingTitles[part.id] ?? part.title}
            </TabsTrigger>
          ))}
        </TabsList>
        {chapters.map((part) => (
          <TabsContent key={part.id} value={part.id}>
            {reading ? (
              <div className="prose study-text">
                <MermaidInit html={part.content} />
              </div>
            ) : (
              <DiffViewer slug={slug} section={part} />
            )}
          </TabsContent>
        ))}
      </Tabs>
      {reading && (
        <PageLink className="action" href={practice}>
          {resume ? resume.short + "を書く" : "この題材で設計を書く"}
          <ArrowRight size={17} aria-hidden />
        </PageLink>
      )}
    </article>
  );
}
