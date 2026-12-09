// @vitest-environment node
import { afterEach, expect, test, vi } from "vitest";

import { ConvertError, convertPage } from "@/features/page-to-markdown/convert";

import { POST } from "./route";

vi.mock("@/features/page-to-markdown/convert", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/page-to-markdown/convert")>();
  return { ...actual, convertPage: vi.fn() };
});

const post = (body: unknown) =>
  POST(new Request("http://localhost/api/convert", { method: "POST", body: JSON.stringify(body) }));

afterEach(() => vi.mocked(convertPage).mockReset());

test("변환 결과를 200 JSON으로 돌려준다", async () => {
  const page = { url: "https://a.com/", title: "T", author: "A", site: "S", wordCount: 3, markdown: "# T" };
  vi.mocked(convertPage).mockResolvedValue(page);
  const res = await post({ url: "https://a.com/" });
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual(page);
});

test.each([
  ["invalid", 400],
  ["fetch", 502],
  ["empty", 422],
] as const)("%s 오류는 %i 상태와 code를 돌려준다 (수용 기준 5)", async (code, status) => {
  vi.mocked(convertPage).mockRejectedValue(new ConvertError(code));
  const res = await post({ url: "https://a.com/" });
  expect(res.status).toBe(status);
  expect(await res.json()).toEqual({ code });
});

test("url이 없는 요청은 400 invalid", async () => {
  const res = await post({});
  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ code: "invalid" });
});
