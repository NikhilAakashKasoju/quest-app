import Image from "next/image";
import { Suspense } from "react";
import { getConnectItems } from "@/lib/content";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Connect" };

const KIND = {
  instagram: "Instagram",
  whatsapp: "WhatsApp",
  link: "Link",
  qr: "QR code",
} as const;

async function Connect() {
  await requireUser();
  const items = await getConnectItems();
  if (!items.length) {
    return <p className="text-muted">Nothing has been added yet.</p>;
  }
  return (
    <ul className="flex w-full flex-col gap-2">
      {items.map((item) => (
        <li key={item.id}>
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-7 flex-col items-center justify-center rounded-card border border-muted p-2"
          >
            {item.kind === "qr" && (
              <Image
                src={item.url}
                alt={`QR code: ${item.label}`}
                width={240}
                height={240}
                unoptimized
                className="size-30 object-contain"
              />
            )}
            <span className="font-semibold">{item.label}</span>
            <span className="text-sm text-muted">{KIND[item.kind]}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export default function ConnectPage() {
  return (
    <>
      <h1 className="font-display text-3xl">Connect</h1>
      <Suspense>
        <Connect />
      </Suspense>
    </>
  );
}
