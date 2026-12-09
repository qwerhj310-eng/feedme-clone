import { parseHTML } from "linkedom";
import { Defuddle } from "defuddle/node";

import { parseHttpUrl } from "./url";

export type PageMarkdown = {
  url: string;
  title: string;
  author: string;
  site: string;
  wordCount: number;
  markdown: string;
};

export type ConvertErrorCode = "invalid" | "fetch" | "empty";

export class ConvertError extends Error {
  code: ConvertErrorCode;
  constructor(code: ConvertErrorCode) {
    super(code);
    this.code = code;
  }
}

const FETCH_TIMEOUT_MS = 15_000;

async function fetchHtml(url: URL): Promise<string> {
  try {
    const res = await fetch(url, {
      headers: { "user-agent": "Mozilla/5.0 (compatible; FeedMe/1.0)", accept: "text/html,*/*" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) throw new ConvertError("fetch");
    return await res.text();
  } catch (error) {
    throw error instanceof ConvertError ? error : new ConvertError("fetch");
  }
}

/** URL의 본문을 defuddle로 추출해 Markdown으로 돌려준다. */
export async function convertPage(input: string): Promise<PageMarkdown> {
  const url = parseHttpUrl(input);
  if (!url) throw new ConvertError("invalid");

  const html = await fetchHtml(url);
  const { document } = parseHTML(html);
  const result = await Defuddle(document, url.href, { markdown: true });

  const markdown = (result.content ?? "").trim();
  if (!markdown) throw new ConvertError("empty");

  return {
    url: url.href,
    title: result.title?.trim() || url.hostname,
    author: result.author?.trim() ?? "",
    site: result.site?.trim() || url.hostname,
    wordCount: result.wordCount ?? 0,
    markdown,
  };
}
