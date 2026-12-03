import { proseBlocks } from "@/features/factory/view";

/** Admin plain text: one paragraph per line, 16 apart; "- " lines are a bulleted list (proseBlocks). */
export function Prose({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-4 text-body-md text-gray-700 [overflow-wrap:anywhere]">
      {proseBlocks(text).map((b, i) =>
        b.type === "p" ? (
          <p key={i}>{b.text}</p>
        ) : (
          <ul key={i} className="flex list-disc flex-col gap-4 pl-6">
            {b.items.map((item, k) => (
              <li key={k}>{item}</li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}
