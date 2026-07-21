import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface ChapterAvatarProps {
  src?: string | null;
  alt: string;
  icon: LucideIcon;
  size?: number;
  shape?: "circle" | "square";
  className?: string;
}

export const ChapterAvatar = ({ src, alt, icon: Icon, size = 96, shape = "circle", className }: ChapterAvatarProps) => {
  // Square tiles are used for chapter logos, which are graphic marks (often with
  // embedded text) that must stay fully visible rather than being cropped to fill
  // the frame — circles are used for people photos, where cropping to fill reads better.
  const isLogo = shape === "square";

  return (
    <div
      className={cn(
        "overflow-hidden bg-primary/10 flex items-center justify-center shrink-0",
        isLogo ? "rounded-xl p-1.5" : "rounded-full",
        className
      )}
      style={{ width: size, height: size }}
    >
      {src ? (
        <img src={src} alt={alt} className={cn("w-full h-full", isLogo ? "object-contain" : "object-cover")} />
      ) : (
        <Icon className="text-primary" style={{ width: size * 0.42, height: size * 0.42 }} />
      )}
    </div>
  );
};
