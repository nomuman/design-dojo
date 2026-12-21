import { pageMetadata } from "@/lib/metadata";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCaseContent, getAllCases } from "@/lib/content";
import { StudyReader } from "@/components/StudyReader";
import { topic } from "@/lib/topics";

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
    <StudyReader
      key={slug}
      slug={slug}
      name={info.name}
      mode="case"
      decision={info.decision}
      chapters={data.sections}
    />
  );
}
