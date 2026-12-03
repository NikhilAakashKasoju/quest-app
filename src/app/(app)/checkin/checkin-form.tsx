"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { checkIn, type CheckinResult } from "@/app/actions/checkin";
import { buttonClass, linkClass } from "@/components/button-styles";
import { Message } from "@/components/form";
import { RatingForm } from "@/components/rating-form";
import { parseCheckinCode } from "@/lib/checkin-code";
import type { TeamSlug } from "@/lib/teams";
import { CheckinSuccess } from "./checkin-success";
import { CodeCells } from "./code-cells";
import { QrScanner } from "./qr-scanner";

export function CheckinForm({ linkedCode }: { linkedCode: string | null }) {
  const [code, setCode] = useState(linkedCode ?? "");
  // The code that came from a QR; typing a different one counts as typed.
  const [qrCode, setQrCode] = useState(linkedCode);
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<CheckinResult>();
  const [pending, startTransition] = useTransition();

  function submit(value: string, method: "code" | "qr") {
    startTransition(async () => {
      try {
        setResult(await checkIn({ code: value, method }));
      } catch {
        setResult({
          ok: false,
          message: "Couldn't reach the server. Check your connection and try again.",
        });
      }
    });
  }

  if (result?.ok) {
    return (
      <>
        <CheckinSuccess
          slug={result.teamSlug as TeamSlug}
          title={result.title}
          teamName={result.teamName}
          checkins={result.teamCheckins}
          size={result.teamSize}
        />
        <div className="rise w-full [animation-delay:1200ms]">
          <RatingForm eventId={result.eventId} />
        </div>
        <Link href="/home" className={linkClass}>
          Skip for now
        </Link>
      </>
    );
  }

  return (
    <>
      {scanning ? (
        <QrScanner
          onCode={(text) => {
            setScanning(false);
            const scanned = parseCheckinCode(text);
            if (!scanned) {
              setResult({ ok: false, message: "That isn't a Quest App QR code." });
              return;
            }
            setCode(scanned);
            setQrCode(scanned);
            submit(scanned, "qr");
          }}
          onClose={() => setScanning(false)}
        />
      ) : (
        <form
          className="flex w-full flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const typed = parseCheckinCode(code);
            submit(code, typed !== null && typed === qrCode ? "qr" : "code");
          }}
        >
          <p className="text-muted">Enter the code shown on stage.</p>
          <CodeCells code={code} onChange={setCode} />
          <Message state={{ message: result?.message }} />
          <button type="submit" disabled={pending || code.length < 6}
            className={buttonClass}>
            {pending ? "Checking in…" : "Check in"}
          </button>
          <button
            type="button"
            className={linkClass}
            onClick={() => setScanning(true)}
          >
            Scan QR
          </button>
        </form>
      )}
    </>
  );
}
