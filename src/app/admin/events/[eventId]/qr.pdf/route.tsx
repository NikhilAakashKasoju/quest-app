import {
  Document,
  Image as PdfImage,
  Page,
  renderToBuffer,
  Text,
} from "@react-pdf/renderer";
import QRCode from "qrcode";
import { checkinUrl, getEvent } from "@/lib/admin-events";
import { APP_NAME, INK } from "@/lib/brand";
import { requireAdmin } from "@/lib/session";

export async function GET(
  _: Request,
  { params }: RouteContext<"/admin/events/[eventId]/qr.pdf">,
) {
  await requireAdmin();
  const event = await getEvent((await params).eventId);
  const qr = await QRCode.toDataURL(checkinUrl(event.code), {
    width: 1200,
    margin: 2,
  });
  const pdf = await renderToBuffer(
    <Document title={`${APP_NAME}: ${event.title}`}>
      <Page
        size="A4"
        style={{
          alignItems: "center",
          justifyContent: "center",
          padding: 48,
          color: INK,
          textAlign: "center",
        }}
      >
        <Text style={{ fontSize: 28, marginBottom: 24 }}>{event.title}</Text>
        <PdfImage src={qr} style={{ width: 400, height: 400 }} />
        <Text style={{ fontSize: 64, marginTop: 24 }}>{event.code}</Text>
        <Text style={{ fontSize: 16, marginTop: 24 }}>
          Scan to check in, or enter the code in {APP_NAME}.
        </Text>
      </Page>
    </Document>,
  );
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="quest-app-${event.code}.pdf"`,
    },
  });
}
