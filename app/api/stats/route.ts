import { getStats } from "@/lib/content";

export async function GET() {
  return Response.json(await getStats(), {
    headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=86400" },
  });
}
