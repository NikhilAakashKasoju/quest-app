"use client";

import { useRef, useState } from "react";
import { sendAlert } from "@/app/actions/alerts";
import { Icon } from "@/components/admin/icon";
import { Panel } from "@/components/admin/ui";
import { primaryClass } from "@/components/button-styles";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Emblem } from "@/components/emblem";
import { Field, Message, useForm } from "@/components/form";
import { HexagonMark } from "@/components/hexagon-mark";
import { APP_NAME } from "@/lib/brand";
import { teamStyle } from "@/lib/team-style";
import { TEAMS } from "@/lib/teams";

const choice =
  "flex min-h-6 flex-1 cursor-pointer items-center gap-1 rounded-control border border-line px-1 has-checked:border-ink has-checked:bg-ink/6";

/** Write on the left, see the banner as people will on the right. */
export function AlertForm() {
  const { state, pending, formProps } = useForm(sendAlert);
  const form = useRef<HTMLFormElement>(null);
  const confirmed = useRef(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [urgent, setUrgent] = useState(false);
  const [audience, setAudience] = useState("all");
  const [teams, setTeams] = useState<string[]>([]);
  const [asking, setAsking] = useState(false);
  const [sent, setSent] = useState<typeof state>();
  // Empty the message once sent, so it isn't sent twice by accident.
  if (state.done && state !== sent) {
    setSent(state);
    setTitle("");
    setBody("");
  }
  const who =
    audience === "all"
      ? "everyone"
      : new Intl.ListFormat("en").format(
          TEAMS.filter((t) => teams.includes(t.slug)).map((t) => t.name),
        ) || "the chosen teams";
  return (
    <form
      {...formProps}
      ref={form}
      className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_22rem]"
      onSubmit={(event) => {
        if (!confirmed.current) {
          event.preventDefault();
          setAsking(true);
          return;
        }
        confirmed.current = false;
        formProps.onSubmit(event);
      }}
    >
      <Panel title="New alert">
        <div className="flex flex-col gap-2">
          <Field
            label="Title"
            name="title"
            required
            maxLength={80}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            error={state.errors?.title}
          />
          <label className="flex flex-col gap-0.5">
            <span className="flex justify-between gap-1">
              Message
              <span className="tabular text-sm text-muted">
                {body.length} / 280
              </span>
            </span>
            <textarea
              name="body"
              rows={4}
              required
              maxLength={280}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-control border border-muted bg-transparent p-1"
            />
            {state.errors?.body && (
              <span className="text-sm font-semibold">⚠ {state.errors.body}</span>
            )}
          </label>
          <fieldset>
            <legend className="mb-0.5">Priority</legend>
            <div className="flex flex-col gap-1 sm:flex-row">
              {[
                ["normal", "Normal", "Can be dismissed"],
                ["urgent", "Urgent", "Red, stays until “Got it”"],
              ].map(([value, label, hint]) => (
                <label key={value} className={choice}>
                  <input
                    type="radio"
                    name="priority"
                    value={value}
                    checked={urgent === (value === "urgent")}
                    onChange={() => setUrgent(value === "urgent")}
                    className="size-2.5 accent-ink"
                  />
                  <span className="py-0.5">
                    <span className="block font-medium">{label}</span>
                    <span className="block text-sm text-muted">{hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-0.5">Who receives it</legend>
            <div className="flex gap-1">
              {[
                ["all", "Everyone"],
                ["teams", "Chosen teams"],
              ].map(([value, label]) => (
                <label key={value} className={choice}>
                  <input
                    type="radio"
                    name="audience"
                    value={value}
                    checked={audience === value}
                    onChange={() => setAudience(value)}
                    className="size-2.5 accent-ink"
                  />
                  {label}
                </label>
              ))}
            </div>
            {audience === "teams" && (
              <div className="mt-1 grid gap-1 sm:grid-cols-2">
                {TEAMS.map((team) => (
                  <label
                    key={team.slug}
                    style={teamStyle(team.slug)}
                    className="flex min-h-6 cursor-pointer items-center gap-1 rounded-control border border-line px-1 has-checked:border-[var(--c)] has-checked:bg-[var(--c-tint)]"
                  >
                    <input
                      type="checkbox"
                      name="teams"
                      value={team.slug}
                      checked={teams.includes(team.slug)}
                      onChange={(e) => {
                        const { checked } = e.target;
                        setTeams((list) =>
                          checked
                            ? [...list, team.slug]
                            : list.filter((slug) => slug !== team.slug),
                        );
                      }}
                      className="size-2.5 accent-ink"
                    />
                    <Emblem team={team.slug} className="size-3.5" />
                    {team.name}
                  </label>
                ))}
              </div>
            )}
            {state.errors?.teams && (
              <p className="mt-0.5 text-sm font-semibold">
                ⚠ {state.errors.teams}
              </p>
            )}
          </fieldset>
          <Message state={state} />
          <button
            type="submit"
            disabled={pending}
            className={`${primaryClass} self-end`}
          >
            <Icon name="alerts" className="size-2" />
            {pending ? "Sending…" : "Send alert"}
          </button>
        </div>
      </Panel>
      <Panel title="Preview" note={`To ${who}`}>
        <div
          aria-hidden="true"
          className="mx-auto flex min-h-38 max-w-38 flex-col gap-1 overflow-hidden rounded-card border border-muted p-1"
        >
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-0.5 font-display">
              <HexagonMark className="size-2.5" />
              {APP_NAME}
            </span>
            <Icon name="alerts" className="size-2" />
          </div>
          <div
            className={`rounded-card border p-1 text-center text-sm ${urgent ? "border-transparent bg-urgent text-urgent-on" : "border-muted"}`}
          >
            <p className="font-semibold break-words">
              {urgent && "Urgent: "}
              {title || "Title"}
            </p>
            <p className="break-words whitespace-pre-line">
              {body || "Your message appears here."}
            </p>
            <p className="mt-1 underline underline-offset-4">
              {urgent ? "Got it" : "Dismiss"}
            </p>
          </div>
        </div>
      </Panel>
      {asking && (
        <ConfirmDialog
          question={`Send this alert to ${who}? You can remove it from the app later, but not from phones that already showed it.`}
          action="Send alert"
          danger={urgent}
          onConfirm={() => {
            confirmed.current = true;
            form.current?.requestSubmit();
          }}
          onClose={() => setAsking(false)}
        />
      )}
    </form>
  );
}
