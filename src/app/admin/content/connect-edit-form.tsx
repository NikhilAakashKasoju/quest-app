"use client";

import { updateConnectItem } from "@/app/actions/content";
import { primaryClass } from "@/components/button-styles";
import { Field, Message, useForm } from "@/components/form";
import type { ConnectItem } from "@/lib/content";

export function ConnectEditForm({ item }: { item: ConnectItem }) {
  const { state, pending, formProps } = useForm(
    updateConnectItem.bind(null, item.id),
  );
  const instagram = item.kind === "instagram";
  return (
    <form {...formProps} className="flex max-w-md flex-col gap-2 pt-1">
      <input type="hidden" name="kind" value={item.kind} />
      <Field
        label="Label"
        name="label"
        required
        maxLength={60}
        defaultValue={item.label}
        error={state.errors?.label}
      />
      {item.kind !== "qr" && (
        <Field
          label={instagram ? "Instagram handle" : "Link (https://)"}
          name="value"
          required
          maxLength={500}
          defaultValue={
            instagram ? new URL(item.url).pathname.split("/")[1] : item.url
          }
          error={state.errors?.value}
        />
      )}
      <Message state={state} />
      <button type="submit" disabled={pending} className={`${primaryClass} self-start`}>
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
