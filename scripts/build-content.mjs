import fs from "fs/promises";
import path from "path";
import { compileMDX } from "next-mdx-remote/rsc";
import { renderToString } from "react-dom/server";
import remarkGfm from "remark-gfm";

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
      const { content, frontmatter } = await compileMDX({
        source: raw,
        options: {
          parseFrontmatter: true,
          mdxOptions: {
            remarkPlugins: [remarkGfm],
          },
        },
      });
      const html = renderToString(content).replace(/^<h1>[\s\S]*?<\/h1>\s*/, "");
      result[category][key] = { html, frontmatter };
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
        await processMdx(
          path.join(folder, file),
          category,
          directory.name + "/" + path.basename(file, ".mdx"),
        );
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
