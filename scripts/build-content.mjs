import fs from "fs/promises";
import path from "path";
import { compileMDX } from "next-mdx-remote/rsc";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import titles from "./source-titles.json" with { type: "json" };
import remarkGfm from "remark-gfm";

function references(sources, linked) {
  const rest = [...new Set(sources)].filter((url) => !linked.has(url));
  if (!rest.length) return "";

  const links = rest.map((href) => {
    if (new URL(href).protocol !== "https:") throw new Error("参考資料にはHTTPSのURLを指定してください。");
    const link = createElement("a", { href, rel: "noreferrer" }, titles[href] ?? href);
    return createElement("li", { key: href }, link);
  });
  return renderToString(
    createElement(
      "details",
      { className: "references" },
      createElement("summary", null, "参考資料"),
      createElement("ul", null, links),
    ),
  );
}

async function main() {
  const contentDir = path.join(process.cwd(), "src/content");
  const result = {
    cases: {},
    exercises: {},
    solutions: {},
  };

  const processMdx = async (srcPath, category, key) => {
    const raw = await fs.readFile(srcPath, "utf8");
    try {
      const linked = new Set();
      const { content, frontmatter } = await compileMDX({
        source: raw,
        components: {
          a(props) {
            linked.add(props.href);
            return createElement("a", { ...props, rel: "noreferrer" });
          },
        },
        options: {
          parseFrontmatter: true,
          mdxOptions: {
            remarkPlugins: [remarkGfm],
          },
        },
      });
      const html = renderToString(content).replace(/^<h1>[\s\S]*?<\/h1>\s*/, "");
      result[category][key] = { html: html + references(frontmatter.sources, linked), frontmatter };
    } catch (err) {
      console.error(`Error compiling MDX: ${srcPath}`);
      console.error(err.message);
      throw err;
    }
  };

  for (const category of ["cases", "solutions"]) {
    const root = path.join(contentDir, category);
    for (const directory of await fs.readdir(root, { withFileTypes: true })) {
      if (!directory.isDirectory()) continue;
      const folder = path.join(root, directory.name);
      for (const file of await fs.readdir(folder)) {
        if (!file.endsWith(".mdx")) continue;
        await processMdx(path.join(folder, file), category, directory.name + "/" + path.basename(file, ".mdx"));
      }
    }
  }

  const exercises = path.join(contentDir, "exercises");
  for (const file of await fs.readdir(exercises)) {
    if (file.endsWith(".mdx"))
      await processMdx(path.join(exercises, file), "exercises", path.basename(file, ".mdx"));
  }

  const outputPath = path.join(process.cwd(), "src/generated/content.json");
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, JSON.stringify(result, null, 2));
  console.log("Generated src/generated/content.json");
}

main();
