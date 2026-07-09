import { Award, Tags } from "lucide-react";
import { TaxonomyManager } from "../components/TaxonomyManager";
import { PageHeader } from "../components/ui/PageHeader";

export function CatalogSettings() {
  return (
    <div>
      <PageHeader
        title="Manage Categories & Brands"
        description="These power the dropdowns on the product form. A category or brand can't be deleted while a product still references it."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TaxonomyManager title="Categories" apiPath="/categories" itemLabel="category" icon={<Tags className="size-[18px]" />} />
        <TaxonomyManager title="Brands" apiPath="/brands" itemLabel="brand" icon={<Award className="size-[18px]" />} />
      </div>
    </div>
  );
}
