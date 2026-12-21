#!/usr/bin/env node
// Scans /presentations and /articles for .html files and writes manifest.json
// used by index.html to render the lists. No dependencies.
//
// Optional per-page metadata (in the page's <head>):
//   <meta name="date" content="YYYY-MM-DD">   real publish date (else file mtime)
//   <meta name="description" content="...">   short summary shown on the card

import { readdirSync, statSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const MANIFEST_PATH = join(ROOT, "manifest.json");

const SECTIONS = [
  { kind: "presentation", dir: "presentations" },
  { kind: "article", dir: "articles" },
];

function extractTitle(html, fallback) {
  const match = html.match(/<title>([^<]*)<\/title>/i);
  return match?.[1]?.trim() || fallback;
}

function extractMeta(html, name) {
  const tag = html.match(new RegExp(`<meta\\s+[^>]*name=["']${name}["'][^>]*>`, "i"))?.[0];
  return tag?.match(/content=["']([^"']*)["']/i)?.[1]?.trim() || null;
}

function decodeEntities(text) {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

// ~220 words per minute, counting only the article body (<div class="prose">).
function estimateReadingMinutes(html) {
  const start = html.indexOf('class="prose"');
  const end = html.indexOf("</article>", start);
  const body = start === -1 ? html : html.slice(start, end === -1 ? undefined : end);
  const text = body.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]+>/g, " ");
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

function readEntries({ kind, dir }) {
  const fullDir = join(ROOT, dir);
  if (!existsSync(fullDir)) return [];

  return readdirSync(fullDir)
    .filter((f) => f.endsWith(".html"))
    .map((file) => {
      const fullPath = join(fullDir, file);
      const html = readFileSync(fullPath, "utf8");
      const metaDate = extractMeta(html, "date");
      const parsed = metaDate ? new Date(metaDate) : null;
      const date = parsed && !Number.isNaN(parsed.getTime()) ? parsed : statSync(fullPath).mtime;
      const description = extractMeta(html, "description");
      // Reading time is only meaningful for articles (presentations are slides).
      const readingMinutes = kind === "article" ? estimateReadingMinutes(html) : null;
      return {
        kind,
        file,
        href: `${dir}/${file}`,
        title: decodeEntities(extractTitle(html, file.replace(/\.html$/, ""))),
        description: description ? decodeEntities(description) : null,
        date: date.toISOString(),
        readingMinutes,
      };
    });
}

function build() {
  const entries = SECTIONS.flatMap(readEntries);
  entries.sort((a, b) => new Date(b.date) - new Date(a.date));

  writeFileSync(MANIFEST_PATH, JSON.stringify(entries, null, 2) + "\n");
  const counts = SECTIONS.map((s) => `${entries.filter((e) => e.kind === s.kind).length} ${s.kind}(s)`);
  console.log(`Wrote manifest.json: ${counts.join(", ")}.`);
}

build();
