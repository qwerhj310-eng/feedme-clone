import { ConvertError, convertPage, type ConvertErrorCode } from "@/features/page-to-markdown/convert";

const STATUS: Record<ConvertErrorCode, number> = { invalid: 400, fetch: 502, empty: 422 };

export async function POST(request: Request): Promise<Response> {
  const body: unknown = await request.json().catch(() => null);
  const url = typeof body === "object" && body !== null && "url" in body ? body.url : undefined;
  if (typeof url !== "string") return Response.json({ code: "invalid" }, { status: STATUS.invalid });

  try {
    return Response.json(await convertPage(url));
  } catch (error) {
    const code: ConvertErrorCode = error instanceof ConvertError ? error.code : "fetch";
    return Response.json({ code }, { status: STATUS[code] });
  }
}
