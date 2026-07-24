#!/usr/bin/env node
// Scans /presentations for .html files and writes manifest.json
// used by index.html to render the list. No dependencies.

import { readdirSync, statSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PRESENTATIONS_DIR = join(ROOT, "presentations");
const MANIFEST_PATH = join(ROOT, "manifest.json");

function extractTitle(html, fallback) {
  const match = html.match(/<title>([^<]*)<\/title>/i);
  const title = match?.[1]?.trim();
  return title || fallback;
}

function build() {
  let files = [];
  try {
    files = readdirSync(PRESENTATIONS_DIR).filter((f) => f.endsWith(".html"));
  } catch {
    writeFileSync(MANIFEST_PATH, "[]\n");
    console.log("No presentations/ directory found, wrote empty manifest.");
    return;
  }

  const entries = files.map((file) => {
    const fullPath = join(PRESENTATIONS_DIR, file);
    const html = readFileSync(fullPath, "utf8");
    const stat = statSync(fullPath);
    return {
      file,
      title: extractTitle(html, file.replace(/\.html$/, "")),
      date: stat.mtime.toISOString(),
    };
  });

  entries.sort((a, b) => new Date(b.date) - new Date(a.date));

  writeFileSync(MANIFEST_PATH, JSON.stringify(entries, null, 2) + "\n");
  console.log(`Wrote manifest.json with ${entries.length} presentation(s).`);
}

build();
