"use client";

import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useState, useTransition } from "react";
import type { FormState } from "@/app/actions/auth";
import { publishSafety } from "@/app/actions/content";
import {
  inputClass,
  primaryClass,
  secondaryClass,
} from "@/components/button-styles";
import type { RichNode } from "@/lib/content";

export function SafetyEditor({ initial }: { initial?: RichNode }) {
  const [state, setState] = useState<FormState>({});
  const [pending, startTransition] = useTransition();
  const [dirty, setDirty] = useState(false);
  const [href, setHref] = useState<string>();
  const editor = useEditor({
    immediatelyRender: false,
    content: initial ?? "",
    onUpdate: () => {
      setDirty(true);
      setState({});
    },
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
          "min-h-40 p-3 leading-relaxed outline-offset-[-2px] [&_h2]:mt-2 [&_h3]:mt-2 [&_p]:my-0.5 [&_a]:underline [&_h2]:font-display [&_h2]:text-xl [&_h3]:font-display [&_h3]:text-lg [&_ol]:list-decimal [&_ol]:pl-3 [&_ul]:list-disc [&_ul]:pl-3",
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

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (!editor) return <p className="p-3 text-muted">Loading the editor…</p>;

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
    setState({});
    setHref("https://");
  }

  function addLink() {
    const address = (href ?? "").trim();
    if (!/^(https?:\/\/|mailto:|tel:)\S/i.test(address)) {
      setState({ message: "Links start with https://, mailto: or tel:" });
      return;
    }
    setState({});
    setHref(undefined);
    editor?.chain().focus().setLink({ href: address }).run();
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
    <div className="flex flex-col">
      <div className="sticky top-7 z-10 border-b border-line bg-surface lg:top-0">
        <div
          role="toolbar"
          aria-label="Formatting"
          className="flex flex-wrap items-center gap-0.5 p-1"
        >
          {tools.map(([label, on, run]) => (
            <button
              key={label}
              type="button"
              aria-pressed={on}
              onClick={run}
              className={`min-h-5.5 cursor-pointer rounded-control px-1 text-sm ${on ? "bg-ink text-surface" : "hover:bg-ink/6"}`}
            >
              {label}
            </button>
          ))}
        </div>
        {href !== undefined && (
          <div className="flex flex-wrap gap-1 border-t border-line p-1">
            <div className="min-w-24 flex-1">
              <input
                autoFocus
                value={href}
                onChange={(event) => setHref(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") addLink();
                  if (event.key === "Escape") setHref(undefined);
                }}
                aria-label="Link address"
                placeholder="https://, mailto: or tel:"
                className={inputClass}
              />
            </div>
            <button type="button" className={primaryClass} onClick={addLink}>
              Add link
            </button>
            <button
              type="button"
              className={secondaryClass}
              onClick={() => setHref(undefined)}
            >
              Cancel
            </button>
          </div>
        )}
      </div>
      <EditorContent editor={editor} />
      <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-1 rounded-b-card border-t border-line bg-surface p-2">
        <p role="status" className="text-sm text-muted">
          {state.message ??
            (dirty ? "You have changes that aren't published." : "No changes.")}
        </p>
        <button
          type="button"
          disabled={pending || !dirty}
          className={primaryClass}
          onClick={() =>
            startTransition(async () => {
              try {
                // Through JSON, so only plain data crosses to the server.
                const result = await publishSafety(
                  JSON.parse(JSON.stringify(editor.getJSON())),
                );
                setState(result);
                if (result.done) setDirty(false);
              } catch {
                setState({ message: "Couldn't publish. Please try again." });
              }
            })
          }
        >
          {pending ? "Publishing…" : "Publish"}
        </button>
      </div>
    </div>
  );
}
