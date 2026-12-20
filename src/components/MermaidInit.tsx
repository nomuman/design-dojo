"use client";

import { useEffect, useRef } from "react";

export function MermaidInit({ html }: { html: string }) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const blocks = container.current?.querySelectorAll("pre > code.language-mermaid");
    if (!blocks?.length) return;
    let cancelled = false;

    async function draw(nodes: NodeListOf<Element>) {
      const { default: mermaid } = await import("mermaid");
      if (cancelled) return;
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: "strict",
        theme: document.documentElement.classList.contains("dark") ? "dark" : "default",
      });

      for (const code of nodes) {
        const pre = code.parentElement;
        if (cancelled || !pre?.isConnected) return;
        const graph = document.createElement("div");
        graph.className = "mermaid";
        const { svg } = await mermaid.render("diagram-" + crypto.randomUUID(), code.textContent ?? "");
        if (cancelled || !pre.isConnected) return;
        graph.innerHTML = svg;
        pre.replaceWith(graph);
      }
    }

    void draw(blocks).catch(() => {
      if (!cancelled) container.current?.querySelectorAll("code.language-mermaid").forEach((code) => {
        code.parentElement?.setAttribute("aria-label", "図を表示できないため、定義を表示しています");
      });
    });
    return () => {
      cancelled = true;
    };
  }, [html]);

  return <div ref={container} dangerouslySetInnerHTML={{ __html: html }} />;
}
