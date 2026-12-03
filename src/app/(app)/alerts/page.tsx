import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { getUserAlerts } from "@/lib/alerts";
import { requireUser } from "@/lib/session";
import { formatDateTime } from "@/lib/time";

export const metadata = { title: "Alerts" };

async function Alerts() {
  const user = await requireUser();
  const list = await getUserAlerts(user.id);
  if (!list.length) return <p className="text-muted">No alerts.</p>;
  return (
    <>
    <AutoRefresh seconds={30} />
    <ul className="flex w-full flex-col gap-2">
      {list.map((alert) => (
        <li key={alert.id} className="rounded-card border border-muted p-2">
          <h2 className="font-semibold">
            {alert.priority === "urgent" && "Urgent: "}
            {alert.title}
          </h2>
          <p className="break-words whitespace-pre-line">{alert.body}</p>
          <p className="text-sm text-muted">
            {formatDateTime(new Date(alert.sentAt))}
          </p>
        </li>
      ))}
    </ul>
    </>
  );
}

export default function AlertsPage() {
  return (
    <>
      <h1 className="font-display text-3xl">Alerts</h1>
      <Suspense>
        <Alerts />
      </Suspense>
    </>
  );
}
