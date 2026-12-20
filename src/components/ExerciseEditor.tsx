"use client";

import { useEffect, useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { clearAnswers, progress, readAnswers, saveAnswers, sections, type Answers } from "@/lib/answers";

export function ExerciseEditor({ slug }: { slug: string }) {
  const [answers, setAnswers] = useState<Answers>({});
  const [saved, setSaved] = useState(false);
  const [warning, setWarning] = useState<string>();

  useEffect(() => {
    const stored = readAnswers(slug);
    queueMicrotask(() => {
      setAnswers(stored.answers);
      setWarning(stored.warning);
      setSaved(false);
    });
  }, [slug]);

  const handleChange = (sectionId: keyof Answers, value: string) => {
    setAnswers((prev) => ({ ...prev, [sectionId]: value }));
    setSaved(false);
  };

  const handleSave = () => {
    const ok = saveAnswers(slug, answers);
    setSaved(ok);
    setWarning(ok ? undefined : "保存できませんでした。ページを閉じる前に回答をコピーしてください。");
  };

  const handleReset = () => {
    if (!window.confirm("この演習の入力と保存した回答を消しますか？")) return;
    if (!clearAnswers(slug)) {
      setWarning("保存済みの回答を削除できませんでした。入力は残っています。");
      return;
    }
    setAnswers({});
    setWarning(undefined);
    setSaved(false);
  };

  const percent = progress(answers);
  const totalCharacters = Object.values(answers).reduce((sum, value) => sum + value.length, 0);

  return (
    <Card>
      <CardContent className="space-y-4 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-3 text-sm">
              <span className="font-medium">進捗 {percent}%</span>
              <span className="text-muted-foreground">{totalCharacters.toLocaleString()}文字</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted sm:w-64">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${percent}%` }} />
            </div>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleReset}>
              <RotateCcw className="size-4" />
              クリア
            </Button>
            <Button type="button" size="sm" onClick={handleSave}>
              <Save className="size-4" />
              {saved ? "保存済み" : "保存"}
            </Button>
          </div>
        </div>

        {warning && <p role="alert" className="text-sm text-destructive">{warning}</p>}
        <Tabs defaultValue="folder" className="w-full">
          <TabsList className="scrollbar-thin h-10 min-h-10 w-full justify-start overflow-x-auto">
            {sections.map((section) => (
              <TabsTrigger key={section.id} value={section.id} className="flex-none text-xs md:text-sm">
                {section.label}
                {answers[section.id]?.trim() && (
                  <span className="ml-1 text-xs text-emerald-600">●</span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
          {sections.map((section) => (
            <TabsContent key={section.id} value={section.id} className="mt-4 space-y-2">
              <label htmlFor={`${slug}-${section.id}`} className="text-sm font-medium">
                {section.label}
              </label>
              <textarea
                id={`${slug}-${section.id}`}
                className="min-h-[320px] w-full resize-y rounded-md border bg-background p-3 font-mono text-sm leading-6 focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder={`${section.label}を記述してください...`}
                value={answers[section.id] || ""}
                onChange={(e) => handleChange(section.id, e.target.value)}
              />
              <div className="text-right text-xs text-muted-foreground">
                {(answers[section.id]?.length ?? 0).toLocaleString()}文字
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}
