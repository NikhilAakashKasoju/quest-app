import { Fragment } from "react";
import type { RichNode } from "@/lib/content";

function Children({ node }: { node: RichNode }) {
  return node.content?.map((child, i) => <Node key={i} node={child} />);
}

/** Draws saved content as React elements; no HTML is ever injected. */
function Node({ node }: { node: RichNode }): React.ReactNode {
  switch (node.type) {
    case "heading":
      return node.attrs?.level === 3 ? (
        <h3 className="font-display text-lg">
          <Children node={node} />
        </h3>
      ) : (
        <h2 className="pt-1 font-display text-xl">
          <Children node={node} />
        </h2>
      );
    case "paragraph":
      return (
        <p>
          <Children node={node} />
        </p>
      );
    case "bulletList":
      return (
        <ul className="list-disc pl-3 text-left">
          <Children node={node} />
        </ul>
      );
    case "orderedList":
      return (
        <ol className="list-decimal pl-3 text-left">
          <Children node={node} />
        </ol>
      );
    case "listItem":
      return (
        <li>
          <Children node={node} />
        </li>
      );
    case "hardBreak":
      return <br />;
    case "text":
      return (node.marks ?? []).reduce<React.ReactNode>((inner, mark) => {
        if (mark.type === "bold") return <strong>{inner}</strong>;
        if (mark.type !== "link") return <em>{inner}</em>;
        return (
          <a
            href={mark.attrs.href}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4"
          >
            {inner}
          </a>
        );
      }, node.text);
    default:
      return (
        <Fragment>
          <Children node={node} />
        </Fragment>
      );
  }
}

export function RichText({ doc }: { doc: RichNode }) {
  return (
    <div className="flex w-full flex-col gap-1 break-words">
      <Node node={doc} />
    </div>
  );
}
