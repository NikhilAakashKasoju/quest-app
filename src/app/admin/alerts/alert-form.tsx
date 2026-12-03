"use client";

import { useState } from "react";
import { sendAlert } from "@/app/actions/alerts";
import { buttonClass } from "@/components/button-styles";
import { Field, Message, useForm } from "@/components/form";
import { Select } from "@/components/select";
import { TEAMS } from "@/lib/teams";

export function AlertForm() {
  const { state, pending, formProps } = useForm(sendAlert);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState("all");
  const [sent, setSent] = useState<typeof state>();
  // Empty the message once sent, so it isn't sent twice by accident.
  if (state.done && state !== sent) {
    setSent(state);
    setTitle("");
    setBody("");
  }
  return (
    <form
      {...formProps}
      className="flex max-w-xl flex-col gap-2"
      onSubmit={(event) => {
        const who = audience === "all" ? "everyone" : "the chosen teams";
        if (!window.confirm(`Send this alert to ${who}? It can't be unsent.`)) {
          event.preventDefault();
          return;
        }
        formProps.onSubmit(event);
      }}
    >
      <Field label="Title" name="title" required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} error={state.errors?.title} />
      <label className="flex flex-col gap-0.5">
        Message
        <textarea
          name="body"
          rows={3}
          required
          maxLength={280}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="w-full rounded-control border border-muted bg-transparent p-1"
        />
        <span className="tabular text-sm text-muted">{body.length} / 280</span>
        {state.errors?.body && (
          <span className="text-sm font-semibold">⚠ {state.errors.body}</span>
        )}
      </label>
      <div className="grid gap-2 sm:grid-cols-2">
        <Select
          label="Priority"
          name="priority"
          defaultValue="normal"
          options={[
            ["normal", "Normal"],
            ["urgent", "Urgent (red, stays until “Got it”)"],
          ]}
        />
        <Select
          label="Audience"
          name="audience"
          value={audience}
          onChange={(e) => setAudience(e.target.value)}
          options={[
            ["all", "Everyone"],
            ["teams", "Chosen teams"],
          ]}
        />
      </div>
      {audience === "teams" && (
        <fieldset>
          <legend>Teams</legend>
          <div className="grid grid-cols-2">
            {TEAMS.map((team) => (
              <label key={team.slug} className="flex min-h-6 items-center gap-1">
                <input type="checkbox" name="teams" value={team.slug} className="size-3 accent-ink" />
                <span style={{ color: `var(--team-${team.slug}-text)` }}>
                  {team.name}
                </span>
              </label>
            ))}
          </div>
          {state.errors?.teams && (
            <p className="text-sm font-semibold">⚠ {state.errors.teams}</p>
          )}
        </fieldset>
      )}
      <Message state={state} />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Sending…" : "Send alert"}
      </button>
    </form>
  );
}
