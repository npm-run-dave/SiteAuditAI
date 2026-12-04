import { cn } from "@/lib/utils/cn";

export function Skeleton({ className, ...props }) {
  return <div className={cn("skeleton rounded-lg", className)} {...props} />;
}
