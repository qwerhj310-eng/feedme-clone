import { beforeEach, describe, expect, test, vi } from "vitest";

const upsert = vi.fn();
const eqChain = { eq: vi.fn() };
const del = vi.fn(() => eqChain);
let claims: { sub: string } | null = { sub: "user-1" };

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getClaims: async () => ({ data: { claims } }) },
    from: () => ({ upsert, delete: del }),
  }),
}));

import { deleteArticle, saveArticle } from "./actions";

const input = { url: "https://a.com/x", title: "제목", author: "저자", markdown: "본문" };

beforeEach(() => {
  claims = { sub: "user-1" };
  upsert.mockReset().mockResolvedValue({ error: null });
  eqChain.eq.mockReset().mockReturnValue(eqChain);
  eqChain.eq.mockImplementationOnce(() => eqChain).mockImplementationOnce(async () => ({ error: null }));
});

describe("saveArticle (수용 기준 1, 3, 5)", () => {
  test("로그인 사용자의 글을 (user_id, url) 기준 upsert로 저장한다", async () => {
    expect(await saveArticle(input)).toEqual({ ok: true });
    const [row, opts] = upsert.mock.calls[0];
    expect(row).toMatchObject({ user_id: "user-1", ...input });
    expect(row.saved_at).toBeTruthy();
    expect(opts).toEqual({ onConflict: "user_id,url" });
  });

  test("비로그인이면 아무것도 저장하지 않는다", async () => {
    claims = null;
    expect(await saveArticle(input)).toEqual({ ok: false });
    expect(upsert).not.toHaveBeenCalled();
  });

  test("DB 오류는 실패로 돌려준다 (9)", async () => {
    upsert.mockResolvedValue({ error: { message: "boom" } });
    expect(await saveArticle(input)).toEqual({ ok: false });
  });
});

describe("deleteArticle (수용 기준 4, 8)", () => {
  test("id와 소유자 모두로 좁혀 삭제한다", async () => {
    expect(await deleteArticle("abc")).toEqual({ ok: true });
    expect(eqChain.eq).toHaveBeenNthCalledWith(1, "id", "abc");
    expect(eqChain.eq).toHaveBeenNthCalledWith(2, "user_id", "user-1");
  });

  test("비로그인이면 삭제하지 않는다", async () => {
    claims = null;
    expect(await deleteArticle("abc")).toEqual({ ok: false });
    expect(del).not.toHaveBeenCalled();
  });
});
