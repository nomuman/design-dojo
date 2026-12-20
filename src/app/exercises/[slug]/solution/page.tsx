import { pageMetadata } from "@/lib/metadata";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getSolutionContent, getAllExercises } from "@/lib/content";
import {
  Root as Tabs,
  Content as TabsContent,
  List as TabsList,
  Trigger as TabsTrigger,
} from "@radix-ui/react-tabs";
import { topic, readingTitles } from "@/lib/topics";
import { DiffViewer } from "@/components/DiffViewer";

export function generateStaticParams() {
  const exercises = getAllExercises();
  return exercises.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = getSolutionContent(slug);

  if (!data) return {};
  const info = topic(slug, data.meta.title);

  return pageMetadata(info.name + "の設計例", info.decision, "/exercises/" + slug + "/solution");
}

export default async function SolutionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = getSolutionContent(slug);

  if (!data) notFound();
  const info = topic(slug, data.meta.title);
  return (
    <article className="study">
      <header className="lesson-heading">
        <Link className="parent" href={"/exercises/" + slug}>
          演習に戻る
        </Link>
        <h1>{info.name}の設計例</h1>
        <p>自分の案と照らし合わせ、判断が違う箇所とその理由を確かめます。</p>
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
            <DiffViewer slug={slug} section={section} />
          </TabsContent>
        ))}
      </Tabs>
    </article>
  );
}
