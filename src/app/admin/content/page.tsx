import Link from "next/link";
import { Suspense } from "react";
import { moveConnectItem, removeConnectItem } from "@/app/actions/content";
import { Icon } from "@/components/admin/icon";
import { Tabs } from "@/components/admin/tabs";
import { Badge, Empty, PageHeader, Panel } from "@/components/admin/ui";
import { secondaryClass } from "@/components/button-styles";
import { ConfirmButton } from "@/components/confirm-button";
import { getConnectItems, getSafety } from "@/lib/content";
import { requireAdmin } from "@/lib/session";
import { formatDateTime } from "@/lib/time";
import { ConnectEditForm } from "./connect-edit-form";
import { ConnectForm } from "./connect-form";
import { SafetyEditor } from "./safety-editor";

export const metadata = { title: "Content" };

const KINDS = {
  instagram: "Instagram",
  whatsapp: "WhatsApp",
  link: "Link",
  qr: "QR image",
};

async function Content() {
  await requireAdmin();
  const [safety, items] = await Promise.all([getSafety(), getConnectItems()]);
  return (
    <Tabs
      label="Content"
      tabs={[
        {
          title: "Safety & Protocols",
          content: (
            <Panel
              title="Safety & Protocols"
              note={
                safety
                  ? `Last published ${formatDateTime(safety.updatedAt)}. Each subheading becomes a section in the app.`
                  : "Not published yet. Each subheading becomes a section in the app."
              }
              action={
                <Link href="/safety" className={secondaryClass}>
                  View in app
                </Link>
              }
              flush
            >
              <SafetyEditor initial={safety?.doc} />
            </Panel>
          ),
        },
        {
          title: "Connect",
          content: (
            <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_22rem]">
              <Panel
                title="Links"
                note="Shown in this order. Changes appear in the app at once."
                action={
                  <Link href="/connect" className={secondaryClass}>
                    View in app
                  </Link>
                }
                flush
              >
                {items.length === 0 && (
                  <Empty icon="content" title="No links yet">
                    Add Instagram, WhatsApp, a website or a QR image.
                  </Empty>
                )}
                <ul className="divide-y divide-line">
                  {items.map((item, i) => (
                    <li key={item.id} className="p-2">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <div className="min-w-0 flex-1 basis-28">
                          <p className="flex flex-wrap items-center gap-1">
                            <span className="font-medium break-words">
                              {item.label}
                            </span>
                            <Badge>{KINDS[item.kind]}</Badge>
                          </p>
                          {item.kind !== "qr" && (
                            <p className="truncate text-sm text-muted">
                              {item.url}
                            </p>
                          )}
                        </div>
                        <div className="flex gap-0.5">
                          {(
                            [
                              [-1, "up", i === 0],
                              [1, "down", i === items.length - 1],
                            ] as const
                          ).map(([step, way, off]) => (
                            <form
                              key={way}
                              action={moveConnectItem.bind(null, item.id, step)}
                            >
                              <button
                                type="submit"
                                disabled={off}
                                aria-label={`Move ${item.label} ${way}`}
                                className={`${secondaryClass} w-5.5 px-0`}
                              >
                                <Icon name={way} className="size-2" />
                              </button>
                            </form>
                          ))}
                          <form action={removeConnectItem.bind(null, item.id)}>
                            <ConfirmButton
                              danger
                              className={secondaryClass}
                              question={`Remove ${item.label}?`}
                              label={`Remove ${item.label}`}
                            >
                              Remove
                            </ConfirmButton>
                          </form>
                        </div>
                      </div>
                      <details>
                        <summary className="inline-flex min-h-5.5 cursor-pointer items-center text-sm underline underline-offset-4">
                          Edit
                        </summary>
                        <ConnectEditForm item={item} />
                      </details>
                    </li>
                  ))}
                </ul>
              </Panel>
              <Panel title="Add a link">
                <ConnectForm key={items.length} />
              </Panel>
            </div>
          ),
        },
      ]}
    />
  );
}

export default function ContentPage() {
  return (
    <>
      <PageHeader
        title="Content"
        description="What people read on the Safety and Connect pages."
      />
      <Suspense>
        <Content />
      </Suspense>
    </>
  );
}
