import { pageMetadata } from "@/lib/metadata";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSolutionContent, getAllExercises } from "@/lib/content";
import { topic } from "@/lib/topics";
import { StudyReader } from "@/components/StudyReader";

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
  return <StudyReader key={slug} slug={slug} name={info.name} mode="solution" chapters={data.sections} />;
}
