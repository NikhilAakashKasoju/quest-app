import Image from "next/image";
import { Suspense } from "react";
import { HexIcon } from "@/components/hex-icon";
import { type ConnectItem, getConnectItems } from "@/lib/content";
import { requireUser } from "@/lib/session";
import { teamStyle } from "@/lib/team-style";

export const metadata = { title: "Connect" };

const ICONS = {
  instagram: [
    "M4 8a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Z",
    "M12 8.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7ZM16.5 7.5v.01",
  ],
  whatsapp: [
    "M4 20l1.2-4A8 8 0 1 1 8 18.8Z",
    "M9 9c0 3.5 2.5 6 6 6l.8-1.8-2-1-1 .8c-1-.4-1.600-1-2-2l.8-1-1-2Z",
  ],
  app: ["M8 3h8v18H8Z", "M11 18h2"],
  link: [
    "M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17Z",
    "M3.5 12h17M12 3.500c-5 5-5 12 0 17M12 3.500c5 5 5 12 0 17",
  ],
};

function describe(item: ConnectItem) {
  const url = new URL(item.url);
  const host = url.hostname.replace(/^www\./, "");
  if (item.kind === "instagram") {
    return { icon: ICONS.instagram, note: `@${url.pathname.split("/")[1]}` };
  }
  if (item.kind === "whatsapp") {
    return { icon: ICONS.whatsapp, note: "Tap to join" };
  }
  if (host === "play.google.com") {
    return { icon: ICONS.app, note: "Get it on Google Play" };
  }
  if (host === "apps.apple.com") {
    return { icon: ICONS.app, note: "Get it on the App Store" };
  }
  return { icon: ICONS.link, note: item.kind === "qr" ? "QR code" : host };
}

async function Connect() {
  const user = await requireUser();
  const items = await getConnectItems();
  if (!items.length) {
    return <p className="text-muted">Nothing has been added yet.</p>;
  }
  return (
    <ul
      className="grid w-full grid-cols-2 gap-2"
      style={teamStyle(user.team?.slug)}
    >
      {items.map((item) => {
        const { icon, note } = describe(item);
        return (
          <li key={item.id} className="grid min-w-0 grid-cols-1">
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-31 min-w-0 flex-col items-center gap-1 rounded-card border border-line p-2 transition-colors hover:bg-[var(--c-tint)]"
            >
              {item.kind === "qr" ? (
                <Image
                  src={item.url}
                  alt=""
                  width={240}
                  height={240}
                  unoptimized
                  className="aspect-square w-full rounded-control object-contain"
                />
              ) : (
                <HexIcon paths={icon} className="size-11" />
              )}
              <span className="font-display text-xl break-words">
                {item.label}
              </span>
              <span className="mt-auto max-w-full text-sm wrap-anywhere text-muted">
                {note}
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export default function ConnectPage() {
  return (
    <>
      <div>
        <h1 className="font-display text-4xl">Connect</h1>
        <p className="text-muted">Stay close between sessions.</p>
      </div>
      <Suspense>
        <Connect />
      </Suspense>
    </>
  );
}
