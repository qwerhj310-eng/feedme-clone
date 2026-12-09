import { describe, expect, test } from "vitest";

import { parseHttpUrl } from "./url";

describe("parseHttpUrl (수용 기준 3)", () => {
  test("https 주소는 URL로 돌려준다", () => {
    expect(parseHttpUrl("https://stephango.com/saw")?.hostname).toBe("stephango.com");
  });

  test("앞뒤 공백은 무시한다", () => {
    expect(parseHttpUrl("  http://example.com/a  ")?.href).toBe("http://example.com/a");
  });

  test.each(["", "example.com", "ftp://example.com", "javascript:alert(1)", "https://", "not a url"])(
    "http/https가 아니거나 형식이 틀린 입력(%s)은 null",
    (input) => {
      expect(parseHttpUrl(input)).toBeNull();
    },
  );
});
