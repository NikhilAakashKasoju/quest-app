import { getUserAlerts } from "@/lib/alerts";
import { getCurrentUser } from "@/lib/session";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json([], { status: 401 });
  return Response.json(await getUserAlerts(user.id), {
    headers: { "Cache-Control": "private, no-store" },
  });
}
