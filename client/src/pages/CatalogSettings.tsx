import { Award, Tags } from "lucide-react";
import { TaxonomyManager } from "../components/TaxonomyManager";

export function CatalogSettings() {
  return (
    <div>
      <h2 className="mb-2 text-lg font-bold text-ink">Manage Categories & Brands</h2>
      <p className="mb-5 text-sm text-ink-muted">
        These power the dropdowns on the product form. A category or brand can&apos;t be deleted while a product still
        references it.
      </p>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TaxonomyManager title="Categories" apiPath="/categories" itemLabel="category" icon={<Tags className="size-[18px]" />} />
        <TaxonomyManager title="Brands" apiPath="/brands" itemLabel="brand" icon={<Award className="size-[18px]" />} />
      </div>
    </div>
  );
}
