import type { ReactNode } from "react";

type Tone = "success" | "warning" | "danger" | "info" | "neutral" | "primary" | "danger-solid";
type Size = "xs" | "sm" | "md";

interface BadgeProps {
  children: ReactNode;
  tone?: Tone;
  icon?: ReactNode;
  size?: Size;
}

const toneClasses: Record<Tone, string> = {
  success: "bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-500",
  warning: "bg-warning-50 text-warning-700 dark:bg-warning-500/10 dark:text-warning-500",
  danger: "bg-danger-50 text-danger-700 dark:bg-danger-500/10 dark:text-danger-500",
  info: "bg-info-50 text-info-700 dark:bg-info-500/10 dark:text-info-500",
  neutral: "bg-surface-hover text-ink-muted",
  primary: "bg-primary-50 text-primary-700 dark:bg-primary-500/10 dark:text-primary-400",
  "danger-solid": "bg-danger-500 text-white",
};

const sizeClasses: Record<Size, string> = {
  xs: "h-4 min-w-4 px-1 text-[10px]",
  sm: "px-1.5 py-0.5 text-[10px]",
  md: "px-2.5 py-1 text-xs",
};

export function Badge({ children, tone = "neutral", icon, size = "md" }: BadgeProps) {
  return (
    <span className={`inline-flex items-center justify-center gap-1 rounded-full font-semibold ${toneClasses[tone]} ${sizeClasses[size]}`}>
      {icon}
      {children}
    </span>
  );
}
