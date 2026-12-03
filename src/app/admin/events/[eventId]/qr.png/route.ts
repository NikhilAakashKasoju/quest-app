import QRCode from "qrcode";
import { checkinUrl, getEvent } from "@/lib/admin-events";
import { requireAdmin } from "@/lib/session";

export async function GET(
  _: Request,
  { params }: RouteContext<"/admin/events/[eventId]/qr.png">,
) {
  await requireAdmin();
  const event = await getEvent((await params).eventId);
  const png = await QRCode.toBuffer(checkinUrl(event.code), {
    width: 1200,
    margin: 4,
  });
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `attachment; filename="quest-app-${event.code}.png"`,
    },
  });
}
