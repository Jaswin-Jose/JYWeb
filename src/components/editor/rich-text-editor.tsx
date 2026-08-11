"use client";

import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { useEffect } from "react";

/**
 * Rich text editor with a floating toolbar: select any text and bold /
 * italic / heading / quote / link appear right above the selection.
 *
 * Stores HTML. Everything written here is sanitised again on render (see
 * lib/sanitize.ts) — blogs are member-authored, so the editor's own output
 * is never trusted on the way back out.
 */
export function RichTextEditor({
  value,
  onChange,
  placeholder = "Start writing…",
  minHeight = "20rem",
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
}) {
  const editor = useEditor({
    // Rendering on the server then hydrating causes a mismatch warning;
    // Tiptap wants this off for SSR frameworks.
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        // The site has its own type scale; these would fight it.
        horizontalRule: false,
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          rel: "noopener noreferrer nofollow",
          target: "_blank",
        },
      }),
      Placeholder.configure({ placeholder }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class: "prose-editor focus:outline-none",
        style: `min-height:${minHeight}`,
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });

  // Adopt externally-changed content (e.g. loading an existing reflection)
  // without clobbering what the person is currently typing.
  useEffect(() => {
    if (editor && value !== editor.getHTML() && !editor.isFocused) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [editor, value]);

  if (!editor) {
    return (
      <div
        className="field animate-pulse bg-sunk"
        style={{ minHeight }}
        aria-hidden
      />
    );
  }

  return (
    <div className="rich-editor field !p-0">
      <BubbleMenu
        editor={editor}
        className="flex items-center gap-0.5 rounded-xl border border-line-strong bg-elevated p-1 shadow-float"
      >
        <Btn
          editor={editor}
          active="bold"
          onClick={() => editor.chain().focus().toggleBold().run()}
          label="Bold"
        >
          <b>B</b>
        </Btn>
        <Btn
          editor={editor}
          active="italic"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          label="Italic"
        >
          <i>I</i>
        </Btn>
        <Btn
          editor={editor}
          active="strike"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          label="Strikethrough"
        >
          <s>S</s>
        </Btn>

        <span className="mx-1 h-5 w-px bg-line" />

        <Btn
          editor={editor}
          active="heading"
          activeAttrs={{ level: 2 }}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
          label="Heading"
        >
          H
        </Btn>
        <Btn
          editor={editor}
          active="blockquote"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          label="Quote"
        >
          &rdquo;
        </Btn>
        <Btn
          editor={editor}
          active="bulletList"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          label="Bullet list"
        >
          &bull;
        </Btn>

        <span className="mx-1 h-5 w-px bg-line" />

        <Btn
          editor={editor}
          active="link"
          onClick={() => {
            const previous = editor.getAttributes("link").href as
              | string
              | undefined;
            const url = window.prompt("Link URL", previous ?? "https://");
            if (url === null) return;
            if (url === "") {
              editor.chain().focus().unsetLink().run();
              return;
            }
            editor.chain().focus().setLink({ href: url }).run();
          }}
          label="Link"
        >
          🔗
        </Btn>
      </BubbleMenu>

      <EditorContent editor={editor} />
    </div>
  );
}

function Btn({
  editor,
  active,
  activeAttrs,
  onClick,
  label,
  children,
}: {
  editor: Editor;
  active: string;
  activeAttrs?: Record<string, unknown>;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  const isActive = activeAttrs
    ? editor.isActive(active, activeAttrs)
    : editor.isActive(active);

  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={isActive}
      className={`grid h-8 w-8 place-items-center rounded-lg text-sm transition-colors ${
        isActive
          ? "bg-maroon text-white"
          : "text-muted hover:bg-sunk hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}
