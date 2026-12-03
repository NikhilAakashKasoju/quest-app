"use client";

import Link from "next/link";
import { useState } from "react";
import { saveRating } from "@/app/actions/ratings";
import { buttonClass } from "./button-styles";
import { Message, useForm } from "./form";

export function RatingForm({
  eventId,
  initialStars = 0,
  initialComment = "",
}: {
  eventId: string;
  initialStars?: number;
  initialComment?: string;
}) {
  const { state, pending, formProps } = useForm(saveRating);
  const [stars, setStars] = useState(initialStars);
  const [comment, setComment] = useState(initialComment);
  if (state.done) {
    return (
      <div className="flex w-full flex-col gap-2">
        <Message state={state} />
        <Link href="/home" className={buttonClass}>
          Done
        </Link>
      </div>
    );
  }
  return (
    <form {...formProps}>
      <input type="hidden" name="eventId" value={eventId} />
      <fieldset className="flex flex-col items-center">
        <legend className="mx-auto">How was it?</legend>
        <div className="flex">
          {[1, 2, 3, 4, 5].map((value) => (
            <label
              key={value}
              className="flex size-7 cursor-pointer items-center justify-center rounded-control has-focus-visible:outline-2"
            >
              <input
                type="radio"
                name="stars"
                value={value}
                checked={stars === value}
                onChange={() => setStars(value)}
                className="sr-only"
                aria-label={`${value} ${value === 1 ? "star" : "stars"}`}
              />
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="size-5 text-[var(--c-text)]"
                fill={value <= stars ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinejoin="round"
              >
                <path d="m12 3 2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.9 6.4 20l1.3-6.200L3 9.500l6.300-.7Z" />
              </svg>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex flex-col gap-0.5 text-left">
        Comment (optional)
        <textarea
          name="comment"
          rows={3}
          maxLength={500}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          className="w-full rounded-control border border-muted bg-transparent p-1"
        />
      </label>
      <Message state={state} />
      <button
        type="submit"
        disabled={pending || stars === 0}
        className={buttonClass}
      >
        {pending ? "Saving…" : "Submit rating"}
      </button>
    </form>
  );
}
