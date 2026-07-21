"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";

/**
 * The house rich-text editor (TipTap) — used for journal articles, policy
 * pages, concern education and product stories. Emits clean HTML.
 */
export function RichText({
  value,
  onChange,
  minHeight = 220,
}: {
  value: string;
  onChange: (html: string) => void;
  minHeight?: number;
}) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: false }),
      Link.configure({ openOnClick: false, autolink: true }),
    ],
    content: value || "<p></p>",
    immediatelyRender: false, // SSR-safe
    onUpdate: ({ editor: e }) => onChange(e.getHTML()),
    editorProps: {
      attributes: {
        class:
          "prose-admin outline-none px-4 py-3 font-body text-sm text-oj-ink leading-relaxed [&_h2]:font-display [&_h2]:text-xl [&_h2]:text-oj-forest [&_h3]:font-display [&_h3]:text-lg [&_a]:text-oj-gold [&_a]:underline [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2",
        style: `min-height:${minHeight}px`,
      },
    },
  });

  if (!editor) {
    return (
      <div className="border border-oj-forest/25 bg-white/70 px-4 py-3 font-body text-sm text-oj-ink/40" style={{ minHeight }}>
        Loading editor…
      </div>
    );
  }

  const btn = (active: boolean) =>
    `px-2.5 py-1.5 font-body text-[11px] font-600 uppercase tracking-[0.08em] transition-colors ${
      active ? "bg-oj-forest text-oj-sand" : "text-oj-forest hover:text-oj-gold"
    }`;

  return (
    <div className="border border-oj-forest/25 bg-white/70">
      <div className="flex flex-wrap gap-1 border-b border-oj-forest/15 px-2 py-1.5" role="toolbar" aria-label="Formatting">
        <button type="button" className={btn(editor.isActive("bold"))} onClick={() => editor.chain().focus().toggleBold().run()}>
          B
        </button>
        <button type="button" className={`${btn(editor.isActive("italic"))} italic`} onClick={() => editor.chain().focus().toggleItalic().run()}>
          I
        </button>
        <button type="button" className={btn(editor.isActive("heading", { level: 2 }))} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
          H2
        </button>
        <button type="button" className={btn(editor.isActive("heading", { level: 3 }))} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
          H3
        </button>
        <button type="button" className={btn(editor.isActive("bulletList"))} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          • List
        </button>
        <button type="button" className={btn(editor.isActive("orderedList"))} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          1. List
        </button>
        <button
          type="button"
          className={btn(editor.isActive("link"))}
          onClick={() => {
            if (editor.isActive("link")) {
              editor.chain().focus().unsetLink().run();
              return;
            }
            const url = window.prompt("Link URL");
            if (url) editor.chain().focus().setLink({ href: url }).run();
          }}
        >
          Link
        </button>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
