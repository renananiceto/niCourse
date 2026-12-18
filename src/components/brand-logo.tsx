import Image from "next/image";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
  badge?: string;
}

export function BrandLogo({
  size = "md",
  showSubtitle = false,
  badge,
}: BrandLogoProps) {
  const iconSize = size === "lg" ? 46 : size === "sm" ? 28 : 34;
  const textClass =
    size === "lg"
      ? "text-2xl sm:text-3xl"
      : size === "sm"
      ? "text-base sm:text-lg"
      : "text-lg sm:text-xl";

  return (
    <div className="inline-flex items-center gap-2 shrink-0 select-none">
      <Image
        src="/logo-icon.png"
        alt="niCourse"
        width={iconSize}
        height={iconSize}
        className="object-contain shrink-0"
        priority
      />
      <div className="flex flex-col leading-none">
        <div className="flex items-center gap-1.5">
          <span className={`${textClass} font-extrabold tracking-tight whitespace-nowrap`}>
            <span className="text-blue-500">ni</span>
            <span className="text-zinc-900 dark:text-white">Course</span>
          </span>
          {badge && (
            <span className="rounded-md bg-indigo-500/15 border border-indigo-500/30 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
              {badge}
            </span>
          )}
        </div>
        {showSubtitle && (
          <span className="mt-1 text-[10px] font-medium tracking-[0.22em] text-zinc-400 uppercase whitespace-nowrap">
            ONLINE LEARNING
          </span>
        )}
      </div>
    </div>
  );
}
