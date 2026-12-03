"use client";

import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useState, useTransition } from "react";
import type { FormState } from "@/app/actions/auth";
import { publishSafety } from "@/app/actions/content";
import { buttonClass } from "@/components/button-styles";
import { Message } from "@/components/form";
import type { RichNode } from "@/lib/content";

export function SafetyEditor({ initial }: { initial?: RichNode }) {
  const [state, setState] = useState<FormState>({});
  const [pending, startTransition] = useTransition();
  const editor = useEditor({
    immediatelyRender: false,
    content: initial ?? "",
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        underline: false,
        link: {
          openOnClick: false,
          protocols: ["http", "https", "mailto", "tel"],
        },
      }),
    ],
    editorProps: {
      attributes: {
        "aria-label": "Safety and protocols",
        role: "textbox",
        "aria-multiline": "true",
        class:
          "min-h-30 rounded-control border border-muted p-2 [&_a]:underline [&_h2]:font-display [&_h2]:text-xl [&_h3]:font-display [&_h3]:text-lg [&_ol]:list-decimal [&_ol]:pl-3 [&_ul]:list-disc [&_ul]:pl-3",
      },
    },
  });
  const active = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e?.isActive("bold") ?? false,
      italic: e?.isActive("italic") ?? false,
      h2: e?.isActive("heading", { level: 2 }) ?? false,
      h3: e?.isActive("heading", { level: 3 }) ?? false,
      ul: e?.isActive("bulletList") ?? false,
      ol: e?.isActive("orderedList") ?? false,
      link: e?.isActive("link") ?? false,
    }),
  });

  if (!editor) return <p className="text-muted">Loading the editor…</p>;

  function setLink() {
    if (!editor) return;
    if (active?.link) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    if (editor.state.selection.empty) {
      setState({ message: "Select the text for the link first." });
      return;
    }
    const href = window.prompt("Link address", "https://")?.trim();
    if (!href) return;
    if (!/^(https?:\/\/|mailto:|tel:)/i.test(href)) {
      setState({ message: "Links start with https://, mailto: or tel:" });
      return;
    }
    editor.chain().focus().setLink({ href }).run();
  }

  const tools: [label: string, on: boolean | undefined, run: () => void][] = [
    ["Heading", active?.h2, () => editor.chain().focus().toggleHeading({ level: 2 }).run()],
    ["Subheading", active?.h3, () => editor.chain().focus().toggleHeading({ level: 3 }).run()],
    ["Bold", active?.bold, () => editor.chain().focus().toggleBold().run()],
    ["Italic", active?.italic, () => editor.chain().focus().toggleItalic().run()],
    ["List", active?.ul, () => editor.chain().focus().toggleBulletList().run()],
    ["Numbered list", active?.ol, () => editor.chain().focus().toggleOrderedList().run()],
    ["Link", active?.link, setLink],
  ];
  return (
    <div className="flex max-w-3xl flex-col gap-1">
      <div role="toolbar" aria-label="Formatting" className="flex flex-wrap gap-1">
        {tools.map(([label, on, run]) => (
          <button
            key={label}
            type="button"
            aria-pressed={on}
            onClick={run}
            className={`min-h-6 cursor-pointer rounded-control border px-1 text-sm ${on ? "border-ink bg-ink text-surface" : "border-muted"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <EditorContent editor={editor} />
      <Message state={state} />
      <button
        type="button"
        disabled={pending}
        className={buttonClass}
        onClick={() =>
          startTransition(async () => {
            try {
              // Through JSON, so only plain data crosses to the server.
              setState(
                await publishSafety(
                  JSON.parse(JSON.stringify(editor.getJSON())),
                ),
              );
            } catch {
              setState({ message: "Couldn't publish. Please try again." });
            }
          })
        }
      >
        {pending ? "Publishing…" : "Publish"}
      </button>
    </div>
  );
}
