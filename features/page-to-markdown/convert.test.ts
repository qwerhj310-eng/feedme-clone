// @vitest-environment node
import { afterEach, describe, expect, test, vi } from "vitest";

import { ConvertError, convertPage } from "./convert";

const article = `<!doctype html><html><head><title>Use the saw, fear the saw - Steph Ango</title>
<meta name="author" content="Steph Ango"><meta property="og:site_name" content="Steph Ango"></head>
<body><nav><a href="/">Home</a><a href="/about">About</a></nav>
<article><h1>Use the saw, fear the saw</h1>
<p>When I learned to use a table saw, my teacher impressed upon me that the machine wants to cut fingers. Fear the saw! Powerful tools can do powerful things. If you want to make handmade wooden furniture you will need sharp tools and a lot of care.</p>
<p>Respect for the tool is a skill. Fear keeps your hands in the right place, your eyes on the blade, and your speed under control.</p></article>
<footer>Subscribe to my newsletter</footer></body></html>`;

function mockFetch(impl: () => Promise<Response> | Response) {
  vi.stubGlobal("fetch", vi.fn(async () => impl()));
}
afterEach(() => vi.unstubAllGlobals());

describe("convertPage (수용 기준 1, 5)", () => {
  test("본문을 Markdown으로 추출하고 제목·저자를 돌려준다", async () => {
    mockFetch(() => new Response(article, { status: 200, headers: { "content-type": "text/html" } }));
    const page = await convertPage("https://stephango.com/saw");
    expect(page.title).toBe("Use the saw, fear the saw");
    expect(page.author).toBe("Steph Ango");
    expect(page.markdown).toContain("table saw");
    expect(page.markdown).not.toContain("newsletter");
    expect(page.wordCount).toBeGreaterThan(20);
    expect(page.url).toBe("https://stephango.com/saw");
  });

  test("HTTP 오류 응답은 fetch 오류로 알린다", async () => {
    mockFetch(() => new Response("no", { status: 403 }));
    await expect(convertPage("https://example.com/x")).rejects.toMatchObject({ code: "fetch" });
  });

  test("네트워크 실패는 fetch 오류로 알린다", async () => {
    mockFetch(() => Promise.reject(new TypeError("fetch failed")));
    await expect(convertPage("https://example.com/x")).rejects.toBeInstanceOf(ConvertError);
    await expect(convertPage("https://example.com/x")).rejects.toMatchObject({ code: "fetch" });
  });

  test("본문이 비어 있는 페이지는 empty 오류로 알린다", async () => {
    mockFetch(
      () =>
        new Response('<html><head><title>x</title></head><body><div id="root"></div></body></html>', {
          status: 200,
        }),
    );
    await expect(convertPage("https://example.com/spa")).rejects.toMatchObject({ code: "empty" });
  });

  test("제목이 없으면 도메인을 제목으로 쓴다", async () => {
    mockFetch(
      () =>
        new Response(
          "<html><body><article><p>" + "내용이 충분히 있는 문단입니다. ".repeat(20) + "</p></article></body></html>",
          { status: 200 },
        ),
    );
    const page = await convertPage("https://notitle.example.org/a");
    expect(page.title).toBe("notitle.example.org");
  });

  test("http/https가 아닌 주소는 invalid 오류", async () => {
    await expect(convertPage("ftp://example.com")).rejects.toMatchObject({ code: "invalid" });
  });
});
