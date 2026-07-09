import api from "../api/api";

const EXTENSIONS: Record<string, string> = { csv: "csv", excel: "xlsx", pdf: "pdf" };

export async function downloadExport(
  path: string,
  params: Record<string, string | undefined>,
  format: "csv" | "excel" | "pdf",
  filenameBase: string
): Promise<void> {
  const response = await api.get(path, { params: { ...params, format }, responseType: "blob" });
  const url = URL.createObjectURL(response.data as Blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${filenameBase}.${EXTENSIONS[format]}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
