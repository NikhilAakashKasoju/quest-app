"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { linkClass } from "@/components/button-styles";

export function QrScanner({
  onCode,
  onClose,
}: {
  onCode: (text: string) => void;
  onClose: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState(false);
  const handleCode = useEffectEvent(onCode);

  useEffect(() => {
    let stopped = false;
    let stop: (() => void) | undefined;
    (async () => {
      const { BrowserQRCodeReader } = await import("@zxing/browser");
      if (stopped || !video.current) return;
      const controls = await new BrowserQRCodeReader().decodeFromConstraints(
        { video: { facingMode: "environment" } },
        video.current,
        (result) => {
          if (!result || stopped) return;
          stopped = true;
          stop?.();
          handleCode(result.getText());
        },
      );
      stop = () => controls.stop();
      if (stopped) stop();
    })().catch(() => {
      if (!stopped) setError(true);
    });
    return () => {
      stopped = true;
      stop?.();
    };
  }, []);

  return (
    <div className="flex w-full flex-col items-center gap-1">
      {error ? (
        <p role="alert">
          The camera isn&apos;t available. Allow camera access, or type the code.
        </p>
      ) : (
        <>
          <video
            ref={video}
            muted
            playsInline
            aria-label="Camera"
            className="aspect-square w-full rounded-card bg-ink object-cover"
          />
          <p>Point your camera at the QR code.</p>
        </>
      )}
      <button type="button" className={linkClass} onClick={onClose}>
        Type the code instead
      </button>
    </div>
  );
}
