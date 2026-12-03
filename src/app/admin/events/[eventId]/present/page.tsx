import Link from "next/link";
import QRCode from "qrcode";
import { Suspense } from "react";
import { linkClass } from "@/components/button-styles";
import { checkinUrl, getEvent } from "@/lib/admin-events";
import { requireAdmin } from "@/lib/session";
import { TEAMS } from "@/lib/teams";
import { FullScreenButton } from "./full-screen-button";

export const metadata = { title: "Check-in code" };

type Props = PageProps<"/admin/events/[eventId]/present">;

async function Present({ params }: Pick<Props, "params">) {
  await requireAdmin();
  const event = await getEvent((await params).eventId);
  const qr = await QRCode.toDataURL(checkinUrl(event.code), {
    width: 900,
    margin: 2,
  });
  return (
    <>
      <h1 className="font-display text-[clamp(1.5rem,4vw,3rem)]">
        {event.title}
      </h1>
      {/* eslint-disable-next-line @next/next/no-img-element -- generated inline */}
      <img
        src={qr}
        alt="Check-in QR code"
        className="h-[34dvh] max-w-full rounded-card object-contain"
      />
      <p className="sr-only">Code {[...event.code].join(" ")}</p>
      <div aria-hidden="true" className="flex w-full max-w-6xl justify-center gap-[1.5vw]">
        {[...event.code].map((letter, i) => (
          <span
            key={i}
            className="hex rise grid aspect-[0.866] w-[min(14vw,24dvh)] place-items-center font-display text-[min(8vw,13dvh)]"
            style={{
              background: `var(--team-${TEAMS[i].slug})`,
              color: `var(--team-${TEAMS[i].slug}-on)`,
              animationDelay: `${i * 120}ms`,
            }}
          >
            {letter}
          </span>
        ))}
      </div>
      <p className="text-[clamp(1rem,2vw,1.5rem)]">
        Open Quest App and enter the code
      </p>
      <div className="flex gap-3">
        <FullScreenButton />
        <Link href={`/admin/events/${event.id}`} className={linkClass}>
          Back
        </Link>
      </div>
    </>
  );
}

export default function PresentPage({ params }: Props) {
  return (
    <div className="fixed inset-0 z-10 flex flex-col items-center justify-center gap-2 overflow-auto bg-surface p-2 text-center">
      <Suspense>
        <Present params={params} />
      </Suspense>
    </div>
  );
}
