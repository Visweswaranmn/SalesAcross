import { isAxiosError } from "axios";

export function extractErrorMessage(err: unknown, fallback: string): string {
  return isAxiosError(err) && err.response?.data?.error ? err.response.data.error : fallback;
}
