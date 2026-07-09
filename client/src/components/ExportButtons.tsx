import { useState } from "react";
import { FileSpreadsheet, FileText, FileType } from "lucide-react";
import { downloadExport } from "../utils/download";
import { Button } from "./ui/Button";

interface ExportButtonsProps {
  path: string;
  params: Record<string, string | undefined>;
  filenameBase: string;
}

const FORMATS = [
  { format: "csv" as const, label: "CSV", icon: FileText },
  { format: "excel" as const, label: "Excel", icon: FileSpreadsheet },
  { format: "pdf" as const, label: "PDF", icon: FileType },
];

export function ExportButtons({ path, params, filenameBase }: ExportButtonsProps) {
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleExport(format: "csv" | "excel" | "pdf") {
    setError(null);
    setPending(format);
    try {
      await downloadExport(path, params, format, filenameBase);
    } catch {
      setError("Export failed");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="flex items-center gap-2">
      {FORMATS.map(({ format, label, icon: Icon }) => (
        <Button
          key={format}
          type="button"
          variant="outline"
          size="sm"
          onClick={() => handleExport(format)}
          disabled={pending !== null}
          isLoading={pending === format}
          icon={<Icon className="size-3.5" />}
        >
          {label}
        </Button>
      ))}
      {error && <span className="text-xs font-medium text-danger-600 dark:text-danger-500">{error}</span>}
    </div>
  );
}
