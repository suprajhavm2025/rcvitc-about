import { getDepartments } from "@/lib/content";

export async function GET() {
  return Response.json(await getDepartments(), {
    headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=86400" },
  });
}
