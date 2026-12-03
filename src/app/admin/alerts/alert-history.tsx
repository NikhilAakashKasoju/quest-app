"use client";

import { useState, useTransition } from "react";
import { removeAlerts } from "@/app/actions/alerts";
import { Badge, Empty, Meter, Panel } from "@/components/admin/ui";
import { dangerClass, secondaryClass } from "@/components/button-styles";
import { ConfirmDialog } from "@/components/confirm-dialog";

type Item = {
  id: string;
  title: string;
  body: string;
  urgent: boolean;
  sentAt: string;
  note: string;
  seen: number;
  audience: number;
};

const count = (n: number) => `${n} ${n === 1 ? "alert" : "alerts"}`;
const EFFECT =
  "It disappears from everyone's app. This can't be undone. Phones that already showed the notification keep it.";
const EFFECTS = EFFECT.replace("It disappears", "They disappear");

/** The history, where alerts are removed one by one, together, or all. */
export function AlertHistory({
  alerts,
  total,
  audience,
  audienceLabel,
}: {
  alerts: Item[];
  total: number;
  audience: string;
  audienceLabel: string;
}) {
  const [marked, setMarked] = useState<string[]>([]);
  const [asking, setAsking] = useState<{
    question: string;
    action: string;
    input: Parameters<typeof removeAlerts>[0];
  }>();
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  // Another admin may have removed some already.
  const selected = alerts.filter((a) => marked.includes(a.id));
  const all = alerts.length > 0 && selected.length === alerts.length;

  function askAll() {
    const which = audience
      ? audience === "everyone"
        ? " sent to everyone"
        : ` sent to ${audienceLabel}`
      : "";
    const shared =
      audience && audience !== "everyone"
        ? " Alerts shared with other teams go from those teams too."
        : "";
    setAsking({
      question: `Remove all ${count(total)}${which}? ${EFFECTS}${shared}`,
      action: "Remove all",
      input: { audience, upTo: alerts[0].sentAt },
    });
  }

  function remove(input: Parameters<typeof removeAlerts>[0]) {
    startTransition(async () => {
      try {
        const { removed } = await removeAlerts(input);
        setMarked([]);
        setMessage(`Removed ${count(removed)}.`);
      } catch {
        setMessage("Couldn't remove. Please try again.");
      }
    });
  }

  return (
    <Panel
      title="History"
      note={
        total > alerts.length
          ? `The latest ${alerts.length} of ${total}`
          : count(total)
      }
      action={
        alerts.length > 0 && (
          <button
            type="button"
            disabled={pending}
            className={dangerClass}
            onClick={askAll}
          >
            {audience ? "Remove all in this list" : "Remove all alerts"}
          </button>
        )
      }
      flush
    >
      <p role="status" className={message ? "px-2 pt-1 text-sm" : "sr-only"}>
        {message}
      </p>
      {alerts.length === 0 ? (
        <Empty icon="alerts" title="No alerts">
          Alerts you send appear here, with how many people have seen them.
        </Empty>
      ) : (
        <>
          <div className="flex min-h-7 flex-wrap items-center justify-between gap-1 border-b border-line px-2">
            <label className="flex min-h-5.5 cursor-pointer items-center gap-1 text-sm">
              <input
                type="checkbox"
                checked={all}
                onChange={() => setMarked(all ? [] : alerts.map((a) => a.id))}
                className="size-2.5 accent-ink"
              />
              {selected.length ? `${selected.length} selected` : "Select all shown"}
            </label>
            {selected.length > 0 && (
              <button
                type="button"
                disabled={pending}
                className={dangerClass}
                onClick={() =>
                  setAsking({
                    question: `Remove ${count(selected.length)}? ${selected.length === 1 ? EFFECT : EFFECTS}`,
                    action: "Remove",
                    input: { ids: selected.map((a) => a.id) },
                  })
                }
              >
                Remove selected
              </button>
            )}
          </div>
          <ul className="divide-y divide-line">
            {alerts.map((a) => (
              <li
                key={a.id}
                className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-1 gap-y-1 p-2 has-checked:bg-ink/6 lg:grid-cols-[2.75rem_minmax(0,1fr)_12rem_auto] lg:items-center"
              >
                <label className="-ml-1 flex size-5.5 cursor-pointer items-center justify-center">
                  <input
                    type="checkbox"
                    checked={marked.includes(a.id)}
                    onChange={() =>
                      setMarked((list) =>
                        list.includes(a.id)
                          ? list.filter((id) => id !== a.id)
                          : [...list, a.id],
                      )
                    }
                    aria-label={`Select ${a.title}`}
                    className="size-2.5 accent-ink"
                  />
                </label>
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-1">
                    {a.urgent && <Badge tone="urgent">Urgent</Badge>}
                    <span className="min-w-0 font-medium break-words">
                      {a.title}
                    </span>
                  </p>
                  <p className="text-sm break-words whitespace-pre-line">
                    {a.body}
                  </p>
                  <p className="mt-0.5 text-sm text-muted">{a.note}</p>
                </div>
                <div className="tabular col-start-2 text-sm lg:col-start-auto">
                  <p>
                    Seen by <strong>{a.seen}</strong> of {a.audience}
                  </p>
                  <div className="mt-0.5">
                    <Meter value={a.seen} total={a.audience} />
                  </div>
                </div>
                <div className="col-start-2 lg:col-start-auto">
                  <button
                    type="button"
                    disabled={pending}
                    aria-label={`Remove ${a.title}`}
                    className={secondaryClass}
                    onClick={() =>
                      setAsking({
                        question: `Remove this alert? ${EFFECT}`,
                        action: "Remove",
                        input: { ids: [a.id] },
                      })
                    }
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {asking && (
        <ConfirmDialog
          danger
          question={asking.question}
          action={asking.action}
          onConfirm={() => remove(asking.input)}
          onClose={() => setAsking(undefined)}
        />
      )}
    </Panel>
  );
}
