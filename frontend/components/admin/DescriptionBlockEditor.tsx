"use client";

import {
  newBlock,
  type BlockForm,
} from "@/components/admin/productTypes";
import type { DescriptionBlockType } from "@/lib/products";

type Props = {
  blocks: BlockForm[];
  onChange: (blocks: BlockForm[]) => void;
};

const ADD_OPTIONS: { type: DescriptionBlockType; label: string }[] = [
  { type: "heading", label: "Heading" },
  { type: "paragraph", label: "Paragraph" },
  { type: "bullet_list", label: "Bullets" },
  { type: "numbered_list", label: "Numbered" },
  { type: "note", label: "Note" },
  { type: "divider", label: "Divider" },
];

const TYPE_LABEL: Record<DescriptionBlockType, string> = {
  heading: "Heading",
  paragraph: "Paragraph",
  bullet_list: "Bullet list",
  numbered_list: "Numbered list",
  note: "Note",
  divider: "Divider",
};

const inputClass =
  "w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-amber-500 outline-none bg-white";

export default function DescriptionBlockEditor({ blocks, onChange }: Props) {
  const update = (index: number, patch: Partial<BlockForm>) =>
    onChange(blocks.map((b, i) => (i === index ? { ...b, ...patch } : b)));

  const remove = (index: number) =>
    onChange(blocks.filter((_, i) => i !== index));

  const move = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const add = (type: DescriptionBlockType) => onChange([...blocks, newBlock(type)]);

  return (
    <div>
      <div className="flex justify-between items-end mb-2">
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Detailed description
          </label>
          <p className="text-xs text-gray-400">
            Add sections in order. Empty blocks are skipped when you save.
          </p>
        </div>
      </div>

      {blocks.length === 0 ? (
        <div className="px-4 py-6 rounded-xl border border-dashed border-gray-300 text-center text-xs text-gray-400">
          No sections yet. Add a heading or paragraph below.
        </div>
      ) : (
        <div className="space-y-2">
          {blocks.map((block, i) => (
            <div
              key={block.key}
              className="p-3 rounded-xl bg-gray-50 border border-gray-100 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-gray-500">
                  {i + 1}. {TYPE_LABEL[block.type]}
                </span>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => move(i, -1)}
                    disabled={i === 0}
                    className="text-gray-500 disabled:opacity-30 hover:text-gray-800"
                    aria-label="Move up"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => move(i, 1)}
                    disabled={i === blocks.length - 1}
                    className="text-gray-500 disabled:opacity-30 hover:text-gray-800"
                    aria-label="Move down"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(i)}
                    className="text-red-500 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              </div>

              {block.type === "heading" && (
                <div className="grid grid-cols-[7rem_1fr] gap-2">
                  <select
                    value={block.level}
                    onChange={(e) => update(i, { level: Number(e.target.value) })}
                    className={inputClass}
                  >
                    <option value={2}>Large</option>
                    <option value={3}>Medium</option>
                    <option value={4}>Small</option>
                  </select>
                  <input
                    value={block.content}
                    onChange={(e) => update(i, { content: e.target.value })}
                    placeholder="Section heading"
                    className={inputClass}
                  />
                </div>
              )}

              {(block.type === "paragraph" || block.type === "note") && (
                <textarea
                  rows={3}
                  value={block.content}
                  onChange={(e) => update(i, { content: e.target.value })}
                  placeholder={
                    block.type === "note"
                      ? "Highlighted tip or warning"
                      : "Write a paragraph"
                  }
                  className={`${inputClass} resize-y`}
                />
              )}

              {(block.type === "bullet_list" || block.type === "numbered_list") && (
                <textarea
                  rows={4}
                  value={block.content}
                  onChange={(e) => update(i, { content: e.target.value })}
                  placeholder={"One item per line\nFirst item\nSecond item"}
                  className={`${inputClass} resize-y`}
                />
              )}

              {block.type === "divider" && (
                <p className="text-xs text-gray-400">Horizontal line between sections.</p>
              )}
            </div>
          ))}
        </div>
      )}
       <div className="flex flex-wrap gap-1.5 mb-3">
        {ADD_OPTIONS.map((opt) => (
          <button
            key={opt.type}
            type="button"
            onClick={() => add(opt.type)}
            className="px-2.5 py-1 rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-700 hover:border-amber-400 hover:text-amber-700 transition"
          >
            + {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}
