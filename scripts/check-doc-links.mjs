import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath, URL } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const docs = readdirSync(resolve(root, "docs"), { recursive: true })
  .filter(name => name.endsWith(".md")).map(name => "docs/" + name);
const files = ["README.md", "AGENTS.md", "CODEBASE.md", ...docs];
const bad = [];
for (const name of files) {
  const absolute = resolve(root, name);
  const content = readFileSync(absolute, "utf8");
  for (const [i, line] of content.split("\n").entries()) {
    for (const [, link] of line.matchAll(/\]\(<?([^>\s)]+)>?(?:\s+"[^"]*")?\)/g)) {
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(link)) continue;
      const path = decodeURIComponent(link.split("#")[0]);
      const target = path.startsWith("/") ? resolve(root, "." + path) : resolve(dirname(absolute), path);
      if (!existsSync(target) || relative(root, target).startsWith("..")) bad.push(`${name}:${i + 1} ${link}`);
    }
  }
}
if (bad.length) {
  for (const link of bad) process.stderr.write(link + "\n");
  process.exitCode = 1;
} else {
  process.stdout.write(`Repository links checked in ${files.length} Markdown files.\n`);
}
