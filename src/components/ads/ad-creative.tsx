import Image from "next/image";

export const defaults = {
  home: "banner",
  notifications: "icon",
  story: "compact",
  library: "cover",
  reader: "text",
} as const;
export const formats = {
  banner: "Wide banner",
  icon: "Round icon",
  cover: "Book cover",
  compact: "Square image",
  text: "Text only",
};
export type Variant = { layout?: keyof typeof formats; imageUrl?: string };
export type Variants = Partial<Record<keyof typeof defaults, Variant>>;

// Keep the reader and dashboard rendering identical. The parent handles clicks.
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
  const imageClass = {
    banner: "w-full aspect-[8/3] max-h-56 rounded-xl object-contain",
    icon: "rounded-full size-11 object-cover",
    cover: "w-16 aspect-[2/3] rounded-md object-cover",
    compact: "size-20 rounded-xl object-cover",
    text: "",
  }[format];
  return (
    <div
      className={
        "break-words rounded-2xl border border-current/15 bg-current/5 p-4 " +
        (format === "banner" ? "space-y-3" : "flex items-center gap-3")
      }
    >
      {format !== "text" && src?.startsWith("https://res.cloudinary.com/") && (
        <Image
          src={src}
          unoptimized
          alt=""
          width={800}
          height={300}
          className={"block shrink-0 " + imageClass}
        />
      )}
      <div className="min-w-0 flex-1">
        <span className="block text-[10px] uppercase tracking-widest opacity-75">
          Sponsored
        </span>
        <strong className="block mt-1 text-base leading-snug [overflow-wrap:anywhere]">
          {ad.title} <span aria-hidden>&#8599;</span>
        </strong>
        {ad.description && (
          <span className="block mt-1 text-sm leading-snug opacity-80 [overflow-wrap:anywhere]">
            {ad.description}
          </span>
        )}
      </div>
    </div>
  );
}
