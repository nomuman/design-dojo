import { pageMetadata } from "@/lib/metadata";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageLink } from "@/components/PageLink";
import { getSolutionContent, getExerciseContent, getAllExercises } from "@/lib/content";
import { topic } from "@/lib/topics";
import { ArrowRight } from "lucide-react";
import { ExerciseEditor } from "@/components/ExerciseEditor";
import { MermaidInit } from "@/components/MermaidInit";

export function generateStaticParams() {
  const exercises = getAllExercises();
  return exercises.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = getExerciseContent(slug);

  if (!data) return {};
  const info = topic(slug, data.meta.title);

  return pageMetadata(info.name + "の演習", info.decision, "/exercises/" + slug);
}

export default async function ExercisePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [data, solution] = [getExerciseContent(slug), getSolutionContent(slug)];

  if (!data) notFound();
  const info = topic(slug, data.meta.title);
  return (
    <article className="workbook">
      <header className="lesson-heading">
        <PageLink className="parent" href="/exercises">
          演習一覧
        </PageLink>
        <h1>{info.name}</h1>
        <p>{info.decision}</p>
      </header>
      <details className="requirements">
        <summary>問題の条件</summary>
        <a className="text-link" href="#write">
          回答欄へ移動 <ArrowRight size={16} aria-hidden />
        </a>
        <div className="brief prose">
          <MermaidInit html={data.content} />
        </div>
      </details>

      <ExerciseEditor key={slug} slug={slug} title={data.meta.title} examples={solution?.sections ?? []} />
    </article>
  );
}
