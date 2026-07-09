import { AnimatePresence, motion } from "framer-motion";

interface ErrorBannerProps {
  message: string | null | undefined;
  className?: string;
  animated?: boolean;
}

const BANNER_CLASSES = "rounded-xl bg-danger-50 px-3 py-2.5 text-sm font-medium text-danger-700 dark:bg-danger-500/10 dark:text-danger-500";

export function ErrorBanner({ message, className = "", animated = false }: ErrorBannerProps) {
  if (!animated) {
    if (!message) return null;
    return (
      <div role="alert" className={`${BANNER_CLASSES} ${className}`}>
        {message}
      </div>
    );
  }

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className={`overflow-hidden rounded-xl bg-danger-50 text-sm font-medium text-danger-700 dark:bg-danger-500/10 dark:text-danger-500 ${className}`}
        >
          <div role="alert" className="px-3 py-2.5">
            {message}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
