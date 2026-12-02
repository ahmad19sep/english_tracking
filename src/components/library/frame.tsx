import { Fragment } from "react";

/** A sentence frame or gap prompt: runs of underscores become drawn blanks. */
export function Frame({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/_{2,}/);
  return (
    <span className={className}>
      {parts.map((part, i) => {
        // Punctuation right after a blank stays on the same line as the blank.
        const lead = i > 0 ? (part.match(/^[.,;:!?)\u2019"]+/)?.[0] ?? "") : "";
        const next = parts[i + 1];
        const tail = next?.match(/^[.,;:!?)\u2019"]+/)?.[0] ?? "";
        return (
          <Fragment key={i}>
            {part.slice(lead.length)}
            {i < parts.length - 1 && (
              <span className="whitespace-nowrap">
                <span className="mx-[0.15em] inline-block h-[0.14em] w-[2.1em] translate-y-[0.08em] rounded-full bg-writing/55" aria-hidden />
                <span className="sr-only">blank</span>
                {tail}
              </span>
            )}
          </Fragment>
        );
      })}
    </span>
  );
}
