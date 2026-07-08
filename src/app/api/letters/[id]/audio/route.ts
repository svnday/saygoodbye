import { verifyAdminRequest } from "@/lib/admin-auth";
import { getLetterAudio } from "@/lib/letters";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const adminAccess = await verifyAdminRequest(request);
  const audio = await getLetterAudio(id, adminAccess);

  if (!audio) {
    return Response.json({ error: "Audio was not found." }, { status: 404 });
  }

  const body = new ArrayBuffer(audio.bytes.byteLength);
  new Uint8Array(body).set(audio.bytes);

  return new Response(body, {
    headers: {
      "Content-Type": audio.mimeType,
      "Cache-Control": adminAccess ? "no-store" : "public, max-age=300",
    },
  });
}
