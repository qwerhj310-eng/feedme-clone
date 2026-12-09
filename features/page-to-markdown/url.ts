/** http/https 주소만 허용한다. 그 밖의 입력은 null. */
export function parseHttpUrl(input: string): URL | null {
  const trimmed = input.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const url = new URL(trimmed);
    return url.hostname ? url : null;
  } catch {
    return null;
  }
}
