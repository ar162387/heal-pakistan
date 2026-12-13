import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import { Node } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import Highlight from "@tiptap/extension-highlight";
import TextAlign from "@tiptap/extension-text-align";
import {
  Undo2,
  Redo2,
  Bold,
  Italic,
  Underline,
  Highlighter,
  List,
  ListOrdered,
  Quote,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Link2,
  Unlink,
  Table,
  ImagePlus,
} from "lucide-react";
import { uploadPublicationImage } from "@/api/publications";
import { articleBody } from "@/lib/article";

const embed = Node.create({
  name: "embed",
  group: "block",
  atom: true,
  addAttributes: () => ({ src: { default: null } }),
  parseHTML: () => [
    { tag: "iframe[src]", getAttrs: (el) => (articleBody(el.outerHTML, "").includes("<iframe") ? {} : false) },
  ],
  renderHTML: ({ HTMLAttributes }) => ["iframe", { src: HTMLAttributes.src, allowfullscreen: "true" }],
});
export function Writer({
  initial,
  onChange,
  busy,
}: {
  initial: string;
  onChange: (html: string) => void;
  busy: (state: boolean) => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [panel, open] = useState<"link" | File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, warn] = useState("");
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: { openOnClick: false, defaultProtocol: "https" } }),
      Image.configure({ inline: true }),
      TableKit,
      Highlight,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      embed,
    ],
    content: initial,
    shouldRerenderOnTransaction: true,
    editorProps: {
      attributes: {
        class: "article-copy px-5 md:px-10 min-h-[440px] py-4",
        "aria-label": "Publication body",
        role: "textbox",
        "aria-multiline": "true",
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });
  if (!editor) return null;
  const chain = () => editor.chain().focus();
  function link(url: string) {
    if (!/^(https?:\/\/[^\s/]+\S*|mailto:\S+)$/i.test(url)) return warn("Enter a full website or email link.");
    open(null);
    warn("");
    const cmd = chain().extendMarkRange("link");
    if (editor.state.selection.empty && !editor.isActive("link"))
      cmd.insertContent({ type: "text", text: url, marks: [{ type: "link", attrs: { href: url } }] }).run();
    else cmd.setLink({ href: url }).run();
  }
  async function upload(image: File, alt: string) {
    setUploading(true);
    busy(true);
    warn("");
    try {
      const src = await uploadPublicationImage(image);
      chain().setImage({ src, alt }).run();
      open(null);
    } catch {
      warn("Image upload failed. Try a smaller image or check your connection.");
    } finally {
      setUploading(false);
      busy(false);
    }
  }
  const tools = [
    ["Undo", Undo2, () => chain().undo().run()],
    ["Redo", Redo2, () => chain().redo().run()],
    ["Bold", Bold, () => chain().toggleBold().run(), "bold"],
    ["Italic", Italic, () => chain().toggleItalic().run(), "italic"],
    ["Underline", Underline, () => chain().toggleUnderline().run(), "underline"],
    ["Highlight", Highlighter, () => chain().toggleHighlight().run(), "highlight"],
    ["Bullets", List, () => chain().toggleBulletList().run(), "bulletList"],
    ["Numbered list", ListOrdered, () => chain().toggleOrderedList().run(), "orderedList"],
    ["Quotation", Quote, () => chain().toggleBlockquote().run(), "blockquote"],
    ["Align left", AlignLeft, () => chain().setTextAlign("left").run()],
    ["Center", AlignCenter, () => chain().setTextAlign("center").run()],
    ["Align right", AlignRight, () => chain().setTextAlign("right").run()],
    ["Add or edit link", Link2, () => open("link"), "link"],
    ["Remove link", Unlink, () => chain().extendMarkRange("link").unsetLink().run()],
    ["Insert image", ImagePlus, () => file.current.click()],
    ["Insert table", Table, () => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()],
  ] as const;
  return (
    <div className="border rounded-lg bg-white">
      <div
        className="tools sticky top-0 z-10 bg-muted flex flex-wrap gap-1 items-center p-2 border-b"
        role="group"
        aria-label="Text formatting"
      >
        <select
          aria-label="Paragraph style"
          className="rounded p-1"
          value={editor.getAttributes("heading").level || 0}
          onChange={(e) =>
            e.target.value === "0"
              ? chain().setParagraph().run()
              : chain()
                  .setHeading({ level: Number(e.target.value) as 2 | 3 })
                  .run()
          }
        >
          <option value="0">Paragraph</option>
          <option value="2">Heading</option>
          <option value="3">Subheading</option>
        </select>
        {tools.map(([name, Icon, run, mark]) => (
          <button
            type="button"
            title={name}
            aria-label={name}
            key={name}
            aria-pressed={mark ? editor.isActive(mark) : undefined}
            onClick={run}
          >
            <Icon size={17} />
          </button>
        ))}
        <input
          type="file"
          accept="image/*"
          hidden
          ref={file}
          onChange={(e) => {
            if (e.target.files[0]) open(e.target.files[0]);
            e.target.value = "";
          }}
        />
        {editor.isActive("table") && (
          <div className="flex flex-wrap text-sm w-full">
            <button onClick={() => chain().addRowAfter().run()}>+ Row</button>
            <button onClick={() => chain().addColumnAfter().run()}>+ Column</button>
            <button onClick={() => chain().deleteRow().run()}>Remove row</button>
            <button onClick={() => chain().deleteColumn().run()}>Remove column</button>
            <button onClick={() => chain().deleteTable().run()}>Delete table</button>
          </div>
        )}
      </div>
      <Dialog
        open={panel !== null}
        onOpenChange={(show) => {
          if (!show && !uploading) {
            warn("");
            open(null);
          }
        }}
      >
        <DialogContent
          aria-describedby={undefined}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            editor.commands.focus();
          }}
        >
          <DialogTitle>{panel === "link" ? "Insert or edit link" : "Insert image"}</DialogTitle>
          <form
            key={panel === "link" ? "link" : panel?.name || "closed"}
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const text = String(new FormData(e.currentTarget).get("text")).trim();
              if (panel === "link") link(text);
              else if (panel) upload(panel, text);
            }}
          >
            {panel === "link" ? (
              <label>
                Web or email address
                <Input
                  required
                  name="text"
                  defaultValue={editor.getAttributes("link").href || ""}
                  placeholder="https://example.org or mailto:name@example.org"
                />
              </label>
            ) : (
              <label>
                Image description for screen readers
                <Input name="text" placeholder="What does the image show?" />
              </label>
            )}
            {error && (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            )}
            <Button disabled={uploading}>
              {uploading ? "Uploading…" : panel === "link" ? "Apply link" : "Add image"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      <EditorContent editor={editor} />
      <p className="border-t p-3 text-sm text-muted-foreground">
        {editor.getText().match(/\S+/g)?.length || 0} words
      </p>
    </div>
  );
}
