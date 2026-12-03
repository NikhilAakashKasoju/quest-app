"use client";

import { useState } from "react";
import { addConnectItem } from "@/app/actions/content";
import { linkClass } from "@/components/button-styles";
import { Field, Message, useForm } from "@/components/form";
import { Select } from "@/components/select";

const VALUE_LABEL: Record<string, string> = {
  instagram: "Instagram handle",
  whatsapp: "WhatsApp link",
  link: "Link (https://)",
};

export function ConnectForm() {
  const { state, pending, formProps } = useForm(addConnectItem);
  const [kind, setKind] = useState("instagram");
  return (
    <form {...formProps} className="flex max-w-md flex-col gap-1">
      <h3 className="font-semibold">Add an item</h3>
      <Select
        label="Type"
        name="kind"
        value={kind}
        onChange={(event) => setKind(event.target.value)}
        options={[
          ["instagram", "Instagram"],
          ["whatsapp", "WhatsApp"],
          ["link", "Other link"],
          ["qr", "QR image"],
        ]}
      />
      <Field label="Label" name="label" required maxLength={60} error={state.errors?.label} />
      {kind === "qr" ? (
        <Field key="image" label="Image" name="image" type="file" accept="image/png,image/jpeg,image/webp" hint="PNG, JPEG or WebP, under 3 MB." error={state.errors?.image} />
      ) : (
        <Field key={kind} label={VALUE_LABEL[kind]} name="value" required maxLength={500} error={state.errors?.value} />
      )}
      <Message state={state} />
      <button type="submit" disabled={pending} className={linkClass}>
        {pending ? "Adding…" : "Add"}
      </button>
    </form>
  );
}
