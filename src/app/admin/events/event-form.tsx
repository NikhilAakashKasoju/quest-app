"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormState } from "@/app/actions/auth";
import { Panel } from "@/components/admin/ui";
import { primaryClass, secondaryClass } from "@/components/button-styles";
import { Emblem } from "@/components/emblem";
import { Field, Message, useForm } from "@/components/form";
import { teamStyle } from "@/lib/team-style";
import { TEAMS } from "@/lib/teams";

export type EventValues = {
  title: string;
  description: string;
  venue: string;
  facilitator: string;
  startsAt: string;
  endsAt: string;
  windowMinutes: number;
  weight: number;
  teams: string[];
  hasCover: boolean;
};

export function EventForm({
  action,
  values,
}: {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  values?: EventValues;
}) {
  const { state, pending, formProps } = useForm(action);
  const [selected, setSelected] = useState<string[]>(values?.teams ?? []);
  const errors = state.errors;
  const all = selected.length === TEAMS.length;
  return (
    <form {...formProps} className="flex w-full max-w-4xl flex-col gap-3">
      <Panel title="Details">
      <div className="flex flex-col gap-2">
      <Field label="Title" name="title" required maxLength={120} defaultValue={values?.title} error={errors?.title} />
      <label className="flex flex-col gap-0.5">
        Description (optional)
        <textarea
          name="description"
          rows={4}
          maxLength={2000}
          defaultValue={values?.description}
          className="w-full rounded-control border border-muted bg-transparent p-1"
        />
      </label>
      </div>
      </Panel>
      <Panel title="When and where">
      <div className="grid gap-2 md:grid-cols-2">
        <Field label="Starts (India time)" name="startsAt" type="datetime-local" required defaultValue={values?.startsAt} error={errors?.startsAt} />
        <Field label="Ends (India time)" name="endsAt" type="datetime-local" required defaultValue={values?.endsAt} error={errors?.endsAt} />
        <Field label="Venue" name="venue" required maxLength={200} defaultValue={values?.venue} error={errors?.venue} />
        <Field label="Facilitator (optional)" name="facilitator" maxLength={120} defaultValue={values?.facilitator} error={errors?.facilitator} />
        <Field label="Check-in window (minutes)" name="windowMinutes" type="number" min={1} max={30} required defaultValue={values?.windowMinutes ?? 30} hint="Opens when the event ends, or when you open it." error={errors?.windowMinutes} />
        <Field label="Weight" name="weight" type="number" min={0.1} max={10} step={0.1} required defaultValue={values?.weight ?? 1} hint="2 makes this event count double." error={errors?.weight} />
      </div>
      </Panel>
      <Panel title="Who it is for">
      <fieldset>
        <legend className="sr-only">Teams</legend>
        <label className="flex min-h-5.5 items-center gap-1 font-medium">
          <input
            type="checkbox"
            checked={all}
            onChange={() => setSelected(all ? [] : TEAMS.map((t) => t.slug))}
            className="size-2.5 accent-ink"
          />
          All teams
        </label>
        <div className="mt-1 grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-3">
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
                checked={selected.includes(team.slug)}
                onChange={(event) => {
                  const { checked } = event.target;
                  setSelected((list) =>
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
        {errors?.teams && (
          <p className="text-sm font-semibold">⚠ {errors.teams}</p>
        )}
      </fieldset>
      </Panel>
      <Panel title="Cover image">
      <Field label="Cover image (optional)" name="cover" type="file" accept="image/png,image/jpeg,image/webp" hint="PNG, JPEG or WebP, under 3 MB." error={errors?.cover} />
      {values?.hasCover && (
        <label className="flex min-h-6 items-center gap-1">
          <input type="checkbox" name="removeCover" className="size-3 accent-ink" />
          Remove the current cover
        </label>
      )}
      </Panel>
      <Message state={state} />
      <div className="sticky bottom-0 flex flex-wrap justify-end gap-1 border-t border-line bg-surface py-2">
        <Link href="/admin/events" className={secondaryClass}>
          Cancel
        </Link>
        <button type="submit" disabled={pending} className={primaryClass}>
          {pending ? "Saving…" : "Save event"}
        </button>
      </div>
    </form>
  );
}
