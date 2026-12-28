"use client";
import Image from "next/image";
import { useState } from "react";
import { ArrowUpRight, BookOpen } from "lucide-react";

export const defaults = {
  home: "card",
  notifications: "icon",
  story: "compact",
  library: "cover",
  reader: "text",
} as const;
export const formats = {
  card: "Story card",
  carousel: "Only on Storytime slide",
  banner: "Slim banner",
  icon: "Round icon",
  cover: "Mini book cover",
  compact: "Square thumbnail",
  text: "Text only",
};
export type Variant = { layout?: keyof typeof formats; imageUrl?: string };
export type Variants = Partial<Record<keyof typeof defaults, Variant>>;

function Art({ src, wide = false }: { src: string; wide?: boolean }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="absolute inset-0 grid place-items-center bg-gradient-to-br from-stone-100 to-orange-100 text-orange-900/50">
      {src?.startsWith("https://res.cloudinary.com/") && !failed ? (
        <Image
          unoptimized
          fill
          alt=""
          src={src}
          onError={() => setFailed(true)}
          className={wide ? "object-contain" : "object-cover"}
        />
      ) : (
        <BookOpen size={20} strokeWidth={1.5} />
      )}
    </span>
  );
}

export function AdCreative({
  ad,
  placement,
}: {
  ad: {
    title: string;
    description: string;
    imageUrl: string;
    variants?: Variants;
  };
  placement: keyof typeof defaults;
}) {
  const variant = ad.variants?.[placement];
  const format = variant?.layout ?? defaults[placement];
  const src = variant?.imageUrl || ad.imageUrl;
  const art = <Art key={src} src={src} wide={format === "banner"} />;
  const arrow = <ArrowUpRight aria-hidden size={13} className="shrink-0" />;
  const attrs = { "data-layout": format, "data-placement": placement };
  if (format === "card")
    return (
      <div {...attrs} className="w-full min-w-0 text-primary-colour">
        <div className="relative h-28 overflow-hidden rounded-lg">
          {art}
          <span className="absolute left-2 top-2 rounded-md bg-black/65 px-2 py-0.5 text-[10px] font-medium text-white">
            Sponsored
          </span>
        </div>
        <div className="mt-2 flex items-center gap-1 text-sm font-semibold">
          <span className="truncate">{ad.title}</span>
          {arrow}
        </div>
        <p className="mt-1 text-xs opacity-70 line-clamp-2 [overflow-wrap:anywhere]">
          {ad.description}
        </p>
      </div>
    );
  if (format === "carousel")
    return (
      <div
        {...attrs}
        className="relative h-full w-full overflow-hidden rounded-xl text-white"
      >
        {art}
        <div className="absolute inset-0 flex flex-col items-center justify-end gap-1 bg-gradient-to-t from-black/85 via-black/20 to-transparent px-10 pb-4 text-center">
          <span className="rounded bg-black/60 px-2 py-0.5 text-[10px]">
            Sponsored
          </span>
          <div className="flex max-w-full items-center gap-1 font-semibold text-lg">
            <span className="truncate">{ad.title}</span>
            {arrow}
          </div>
          {ad.description && (
            <p className="line-clamp-2 text-xs [overflow-wrap:anywhere]">
              {ad.description}
            </p>
          )}
        </div>
      </div>
    );
  const thumb = {
    banner: "w-20 h-9 rounded",
    icon: "size-9 rounded-full",
    compact: "size-11 rounded-lg order-last",
    cover: "w-8 h-12 rounded-sm",
    text: "",
  }[format];
  return (
    <div
      {...attrs}
      className={
        "flex items-center gap-3 h-[68px] px-3 text-current " +
        (placement === "reader"
          ? "border-y border-current/15"
          : placement === "notifications"
            ? "border-b border-current/10"
            : "bg-current/5 rounded-xl")
      }
    >
      {format !== "text" && (
        <span className={"relative shrink-0 overflow-hidden " + thumb}>
          {art}
        </span>
      )}
      <div
        className={"min-w-0 flex-1 " + (format === "text" ? "text-center" : "")}
      >
        <div className="text-[10px] font-medium tracking-wide opacity-65">
          Sponsored
        </div>
        <div
          className={
            "flex items-center gap-1 text-sm font-semibold " +
            (format === "text" ? "justify-center" : "")
          }
        >
          <span className="truncate">{ad.title}</span>
          {arrow}
        </div>
        {ad.description && (
          <p className="truncate text-xs opacity-75">{ad.description}</p>
        )}
      </div>
    </div>
  );
}
