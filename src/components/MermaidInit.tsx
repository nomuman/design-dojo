"use client";

import { useEffect, useRef } from "react";

export function MermaidInit({ html }: { html: string }) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = container.current;
    if (!root) return;
    let cancelled = false;
    const observer = new ResizeObserver((entries) => {
      for (const { target } of entries) {
        if (target.scrollWidth > target.clientWidth + 1) {
          target.setAttribute("tabindex", "0");
        } else {
          target.removeAttribute("tabindex");
        }
      }
    });
    root.querySelectorAll("pre,table").forEach((node) => observer.observe(node));

    async function draw(nodes: NodeListOf<Element>) {
      const [{ default: mermaid }, faces] = await Promise.all([
        import("mermaid"),
        document.fonts.load('16px "LINE Seed JP"'),
      ]);
      if (!faces.length) throw new Error("Diagram font unavailable");
      if (cancelled) return;
      mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: "default", fontFamily: "LINE Seed JP" });
      for (const code of nodes) {
        const pre = code.parentElement;
        if (cancelled || !pre?.isConnected) return;
        const { svg } = await mermaid.render("diagram-" + crypto.randomUUID(), code.textContent ?? "");
        if (cancelled || !pre.isConnected) return;
        const graph = document.createElement("div");
        graph.className = "mermaid";
        graph.setAttribute("role", "region");
        graph.setAttribute("aria-label", "テーブルの関係図");
        graph.innerHTML = svg;
        const details = document.createElement("details");
        const summary = document.createElement("summary");
        summary.textContent = "図の定義をテキストで読む";
        const diagram = document.createElement("div");
        diagram.className = "diagram";
        const zoom = document.createElement("button");
        zoom.type = "button";
        zoom.className = "text-button";
        zoom.textContent = "図を拡大";
        zoom.addEventListener("click", () => {
          const large = graph.classList.toggle("enlarged");
          zoom.textContent = large ? "図全体を表示" : "図を拡大";
          graph.scrollLeft = 0;
        });
        diagram.append(zoom, graph);
        pre.replaceWith(diagram, details);
        details.append(summary, pre);
        observer.observe(graph);
      }
    }

    const blocks = root.querySelectorAll("pre > code.language-mermaid");
    if (blocks.length) {
      void draw(blocks).catch(() => {
        if (cancelled) return;
        for (const code of blocks) {
          if (code.closest("details")) continue;
          const message = document.createElement("p");
          message.textContent = "図を表示できないため、テキストで定義を表示しています。";
          code.parentElement?.before(message);
        }
      });
    }
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [html]);

  return <div ref={container} dangerouslySetInnerHTML={{ __html: html }} />;
}
