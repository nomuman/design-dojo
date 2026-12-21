import { pageMetadata } from "@/lib/metadata";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCaseContent, getAllCases } from "@/lib/content";
import { PageLink } from "@/components/PageLink";
import { MermaidInit } from "@/components/MermaidInit";
import { ArrowRight } from "lucide-react";
import {
  Root as Tabs,
  Content as TabsContent,
  List as TabsList,
  Trigger as TabsTrigger,
} from "@radix-ui/react-tabs";
import { topic, readingTitles } from "@/lib/topics";

export function generateStaticParams() {
  const cases = getAllCases();
  return cases.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = getCaseContent(slug);

  if (!data) return {};
  const info = topic(slug, data.meta.title);

  return pageMetadata(info.name + "の設計", info.decision, "/cases/" + slug);
}

export default async function CasePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = getCaseContent(slug);

  if (!data) notFound();
  const info = topic(slug, data.meta.title);
  return (
    <article className="study">
      <header className="lesson-heading">
        <PageLink className="parent" href={"/cases"}>
          設計を読む
        </PageLink>
        <h1>{info.name}</h1>
        <p>{info.decision}</p>
      </header>
      <Tabs defaultValue={data.sections[0]?.id}>
        <TabsList className="practice-tabs" aria-label="読む項目">
          {data.sections.map((part) => (
            <TabsTrigger key={part.id} value={part.id}>
              {readingTitles[part.id] ?? part.title}
            </TabsTrigger>
          ))}
        </TabsList>
        {data.sections.map((section) => (
          <TabsContent key={section.id} value={section.id}>
            <div className="prose study-text">
              <MermaidInit html={section.content} />
            </div>
          </TabsContent>
        ))}
      </Tabs>
      <PageLink className="action" href={"/exercises/" + slug}>
        この題材で設計を書く
        <ArrowRight size={17} aria-hidden />
      </PageLink>
    </article>
  );
}
