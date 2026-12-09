/** 페이지 제목으로 다운로드 파일명을 만든다. */
export function markdownFilename(title: string): string {
  const name = title
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[-.\s]+|[-.\s]+$/g, "");
  return `${name || "page"}.md`;
}
