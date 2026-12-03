import { Suspense } from "react";
import { moveConnectItem, removeConnectItem } from "@/app/actions/content";
import { linkClass } from "@/components/button-styles";
import { ConfirmButton } from "@/components/confirm-button";
import { getConnectItems, getSafety } from "@/lib/content";
import { requireAdmin } from "@/lib/session";
import { formatDateTime } from "@/lib/time";
import { ConnectEditForm } from "./connect-edit-form";
import { ConnectForm } from "./connect-form";
import { SafetyEditor } from "./safety-editor";

export const metadata = { title: "Content" };

async function Content() {
  await requireAdmin();
  const [safety, items] = await Promise.all([getSafety(), getConnectItems()]);
  return (
    <>
      <section className="flex flex-col gap-1">
        <h2 className="font-display text-xl">Safety &amp; Protocols</h2>
        <p className="text-sm text-muted">
          {safety
            ? `Last published ${formatDateTime(safety.updatedAt)}`
            : "Not published yet"}
        </p>
        <SafetyEditor initial={safety?.doc} />
      </section>
      <section className="flex flex-col gap-1">
        <h2 className="font-display text-xl">Connect</h2>
        <ul>
          {items.map((item, i) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center gap-x-2 border-b border-muted"
            >
              <span className="font-semibold">{item.label}</span>
              <span className="text-sm break-all text-muted">
                {item.kind === "qr" ? "QR image" : item.url}
              </span>
              {i > 0 && (
                <form action={moveConnectItem.bind(null, item.id, -1)}>
                  <button
                    type="submit"
                    aria-label={`Move ${item.label} up`}
                    className={linkClass}
                  >
                    Up
                  </button>
                </form>
              )}
              {i < items.length - 1 && (
                <form action={moveConnectItem.bind(null, item.id, 1)}>
                  <button
                    type="submit"
                    aria-label={`Move ${item.label} down`}
                    className={linkClass}
                  >
                    Down
                  </button>
                </form>
              )}
              <form action={removeConnectItem.bind(null, item.id)}>
                <ConfirmButton
                  className={linkClass}
                  question={`Remove ${item.label}?`}
                >
                  Remove
                </ConfirmButton>
              </form>
              <details className="w-full pb-1">
                <summary className="flex min-h-6 cursor-pointer items-center underline underline-offset-4">
                  Edit
                </summary>
                <ConnectEditForm item={item} />
              </details>
            </li>
          ))}
        </ul>
        <ConnectForm key={items.length} />
      </section>
    </>
  );
}

export default function ContentPage() {
  return (
    <>
      <h1 className="font-display text-3xl">Content</h1>
      <Suspense>
        <Content />
      </Suspense>
    </>
  );
}
