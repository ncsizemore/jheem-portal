import type { ReactNode } from "react";

/** A gap only the study team can fill. Visible on purpose; none may remain at launch. */
export default function Placeholder({
  children,
  inline = false,
}: {
  children: ReactNode;
  inline?: boolean;
}) {
  const Tag = inline ? "span" : "div";
  return (
    <Tag
      data-placeholder
      className={`${inline ? "inline-block px-2 py-0.5" : "block p-4"} border border-dashed border-amber-500 bg-amber-50 text-sm leading-relaxed text-amber-950`}
    >
      <span className="font-semibold">To come from the study team:</span>{" "}
      {children}
    </Tag>
  );
}
