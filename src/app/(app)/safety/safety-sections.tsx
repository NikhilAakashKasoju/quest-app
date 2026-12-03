import { HexIcon } from "@/components/hex-icon";
import { RichText } from "@/components/rich-text";
import type { RichNode } from "@/lib/content";
import { hexagon } from "@/lib/hexagon";
import {
  quietHours,
  type SafetySection,
  splitSafety,
} from "@/lib/safety-sections";

const asDoc = (content: RichNode[]): RichNode => ({ type: "doc", content });

/** The hexagon is a 24-hour clock; the quiet hours light up at the top. */
function QuietTime({
  hours,
  section,
}: {
  hours: NonNullable<ReturnType<typeof quietHours>>;
  section: SafetySection;
}) {
  return (
    <section className="w-full rounded-card bg-[var(--c-tint)] p-3">
      <div className="relative mx-auto size-25">
        <svg
          viewBox="-116 -116 232 232"
          aria-hidden="true"
          className="absolute inset-0"
          fill="none"
          strokeLinejoin="round"
        >
          <polygon points={hexagon(108)} stroke="var(--line)" strokeWidth="2" />
          <g className="light">
            <polygon
              points={hexagon(108)}
              pathLength={1}
              stroke="var(--c)"
              strokeWidth="8"
              strokeDasharray={`${hours.share} ${1 - hours.share}`}
              strokeDashoffset={hours.share / 2}
            />
          </g>
          <path
            d={section.icon[0]}
            transform="translate(-27 -66) scale(2.25)"
            stroke="var(--c-text)"
          />
        </svg>
        <p className="tabular absolute inset-x-0 top-1/2 font-display text-xl text-[var(--c-text)]">
          {hours.from}
          <br />
          to {hours.to}
        </p>
      </div>
      <h2 className="my-1 font-display text-2xl">{hours.title}</h2>
      <div className="text-left">
        <RichText doc={asDoc(section.nodes)} />
      </div>
    </section>
  );
}

export function SafetySections({ doc }: { doc: RichNode }) {
  const { intro, sections } = splitSafety(doc);
  const quiet = sections
    .map((section) => ({ section, hours: quietHours(section.title) }))
    .find(({ hours }) => hours);
  return (
    <>
      {intro.length > 0 && <RichText doc={asDoc(intro)} />}
      {quiet?.hours && <QuietTime hours={quiet.hours} section={quiet.section} />}
      <div className="w-full border-b border-line">
        {sections
          .filter((section) => section !== quiet?.section)
          .map((section, i) => (
            // Opens without JavaScript, so it also works offline.
            <details key={i} className="group border-t border-line">
              <summary className="grid min-h-9 cursor-pointer list-none grid-cols-[3rem_1fr_3rem] items-center [&::-webkit-details-marker]:hidden">
                <HexIcon
                  paths={section.icon}
                  urgent={section.urgent}
                  className="size-6"
                />
                <h2 className="font-display text-xl">{section.title}</h2>
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="size-3 justify-self-center transition-transform group-open:rotate-180"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </summary>
              <div className="pb-3 text-left">
                <RichText doc={asDoc(section.nodes)} />
              </div>
            </details>
          ))}
      </div>
    </>
  );
}
