export interface ParsedMarkdownPage {
  title: string;
  updated: string | null;
  description: string;
  body: string;
}

const META_LINE = /^(Source|Author|Updated):/;

/**
 * Splits a page served as `text/markdown` by esimrules.com:
 * `# Title`, `Source:/Author:/Updated:` lines, a `> summary` line, then the body.
 * Mirrors parseMarkdownPage in scripts/content/build-snapshot.mjs.
 */
export function parseMarkdownPage(markdown: string): ParsedMarkdownPage {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  let title = '';
  let updated: string | null = null;
  let description = '';
  let bodyStart = -1;

  for (let i = 0; i < Math.min(lines.length, 12); i++) {
    const line = lines[i];
    if (!title && line.startsWith('# ')) title = line.slice(2).trim();
    else if (line.startsWith('Updated:')) updated = line.slice(8).trim() || null;
    else if (line.startsWith('> ')) {
      description = line.slice(2).trim();
      bodyStart = i + 1;
      break;
    }
  }

  if (bodyStart < 0) {
    const meta = lines.findIndex((l, i) => i > 0 && META_LINE.test(l));
    bodyStart = meta < 0 ? 1 : lines.findIndex((l, i) => i > meta && !META_LINE.test(l));
  }

  const body = lines.slice(Math.max(bodyStart, 0)).join('\n').trim();
  return { title, updated, description, body };
}

export function isMarkdownDocument(text: string): boolean {
  return text.trimStart().startsWith('# ');
}
