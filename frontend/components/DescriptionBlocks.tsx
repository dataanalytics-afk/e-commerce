import type { DescriptionBlock } from "@/lib/products";

type Props = {
  blocks: DescriptionBlock[];
  className?: string;
};

/**
 * Renders a product's structured description (headings, paragraphs, lists,
 * notes, dividers). Used on customer-facing product pages.
 */
export default function DescriptionBlocks({ blocks, className = "" }: Props) {
  return (
    <div className={`space-y-4 text-gray-600 leading-relaxed ${className}`}>
      {blocks.map((block, i) => {
        const key = block.id ?? `block-${i}`;

        switch (block.type) {
          case "heading": {
            const Tag = block.level === 3 ? "h3" : block.level === 4 ? "h4" : "h2";
            const size =
              Tag === "h2"
                ? "text-xl md:text-2xl font-bold text-gray-900 pt-2"
                : Tag === "h3"
                  ? "text-lg font-semibold text-gray-900 pt-1"
                  : "text-base font-semibold text-gray-800";
            return (
              <Tag key={key} className={size}>
                {block.content}
              </Tag>
            );
          }

          case "paragraph":
            return (
              <p key={key} className="whitespace-pre-line">
                {block.content}
              </p>
            );

          case "bullet_list":
            return (
              <ul key={key} className="list-disc pl-6 space-y-1.5 marker:text-amber-500">
                {block.items.map((item, j) => (
                  <li key={j}>{item}</li>
                ))}
              </ul>
            );

          case "numbered_list":
            return (
              <ol key={key} className="list-decimal pl-6 space-y-1.5 marker:text-amber-600 marker:font-semibold">
                {block.items.map((item, j) => (
                  <li key={j}>{item}</li>
                ))}
              </ol>
            );

          case "note":
            return (
              <div
                key={key}
                className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 whitespace-pre-line"
              >
                {block.content}
              </div>
            );

          case "divider":
            return <hr key={key} className="border-gray-200" />;
        }
      })}
    </div>
  );
}
