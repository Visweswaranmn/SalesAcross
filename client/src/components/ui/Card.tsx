import type { HTMLAttributes, ReactNode } from "react";
import { motion } from "framer-motion";

type NativeDivProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart" | "onAnimationEnd" | "onAnimationIteration"
>;

interface CardProps extends NativeDivProps {
  children: ReactNode;
  hoverable?: boolean;
  padded?: boolean;
}

export function Card({ children, hoverable = false, padded = true, className = "", ...rest }: CardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      whileHover={hoverable ? { y: -3 } : undefined}
      className={`rounded-card border border-border bg-surface shadow-card transition-shadow ${
        hoverable ? "hover:shadow-card-hover" : ""
      } ${padded ? "p-5" : ""} ${className}`}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
