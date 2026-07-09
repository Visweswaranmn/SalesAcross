import { useState, type FormEvent } from "react";
import { REGIONS, type Region } from "../types";
import { extractErrorMessage } from "../utils/apiError";
import { Card } from "./ui/Card";
import { Input } from "./ui/Input";
import { Select } from "./ui/Select";
import { Button } from "./ui/Button";
import { ErrorBanner } from "./ui/ErrorBanner";

export interface CustomerFormValues {
  name: string;
  email: string;
  phone: string;
  region: Region;
}

interface CustomerFormProps {
  initialValues?: Partial<CustomerFormValues>;
  submitLabel: string;
  onSubmit: (values: CustomerFormValues) => Promise<void>;
}

export function CustomerForm({ initialValues, submitLabel, onSubmit }: CustomerFormProps) {
  const [name, setName] = useState(initialValues?.name ?? "");
  const [email, setEmail] = useState(initialValues?.email ?? "");
  const [phone, setPhone] = useState(initialValues?.phone ?? "");
  const [region, setRegion] = useState<Region>(initialValues?.region ?? REGIONS[0]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await onSubmit({ name: name.trim(), email: email.trim(), phone: phone.trim(), region });
    } catch (err) {
      setError(extractErrorMessage(err, "Something went wrong"));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorBanner message={error} animated />

        <Input label="Name" required value={name} onChange={(e) => setName(e.target.value)} />
        <Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input label="Phone" required value={phone} onChange={(e) => setPhone(e.target.value)} />
        <Select label="Region" value={region} onChange={(e) => setRegion(e.target.value as Region)}>
          {REGIONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </Select>

        <Button type="submit" isLoading={isSubmitting} className="w-full">
          {isSubmitting ? "Saving..." : submitLabel}
        </Button>
      </form>
    </Card>
  );
}
