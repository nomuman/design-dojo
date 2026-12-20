import { MermaidInit } from "@/components/MermaidInit";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCaseContent, getAllCases } from "@/lib/content";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

export async function generateStaticParams() {
  const cases = await getAllCases();
  return cases.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCaseContent(slug);

  if (!data) return {};

  return {
    title: data.meta.title,
    description: data.meta.description,
    alternates: {
      canonical: process.env.NEXT_PUBLIC_SITE_URL?.trim() ? `/cases/${slug}` : undefined,
    },
    openGraph: {
      title: data.meta.title,
      description: data.meta.description,
      url: process.env.NEXT_PUBLIC_SITE_URL?.trim() ? `/cases/${slug}` : undefined,
    },
  };
}

export default async function CasePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getCaseContent(slug);

  if (!data) notFound();

  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">{data.meta.title}</h1>
        <div className="flex items-center gap-2 mt-2 flex-wrap">
          <Badge
            variant={
              data.meta.difficulty === "beginner"
                ? "secondary"
                : data.meta.difficulty === "advanced"
                  ? "destructive"
                  : "default"
            }
          >
            {data.meta.difficulty}
          </Badge>
          <p className="text-muted-foreground text-sm md:text-base">{data.meta.description}</p>
        </div>
      </div>

      <Tabs defaultValue={data.sections[0]?.id} className="w-full">
        <TabsList className="scrollbar-thin h-10 min-h-10 w-full justify-start overflow-x-auto">
          {data.sections.map((section) => (
            <TabsTrigger key={section.id} value={section.id} className="flex-none text-xs md:text-sm">
              {section.title}
            </TabsTrigger>
          ))}
        </TabsList>
        {data.sections.map((section) => (
          <TabsContent key={section.id} value={section.id} className="prose dark:prose-invert mt-6 max-w-none">
            <MermaidInit html={section.content} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
