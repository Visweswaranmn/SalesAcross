import { Link } from "react-router-dom";
import { ArrowRight, DollarSign, Package, Receipt, Users } from "lucide-react";
import { Card } from "../components/ui/Card";

const REPORTS = [
  { to: "/reports/sales", label: "Sales Report", description: "Order-level detail with status, region, and rep filters.", icon: Receipt },
  { to: "/reports/revenue", label: "Revenue Report", description: "Daily revenue and profit, filterable by region and rep.", icon: DollarSign },
  { to: "/reports/customers", label: "Customer Report", description: "Customers with orders/revenue in the selected period.", icon: Users },
  { to: "/reports/products", label: "Product Report", description: "Revenue, units sold, and margin per product.", icon: Package },
];

export function Reports() {
  return (
    <div>
      <h2 className="mb-5 text-lg font-bold text-ink">Reports</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {REPORTS.map((r) => (
          <Link key={r.to} to={r.to}>
            <Card hoverable className="group h-full">
              <div className="flex items-start justify-between">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400">
                  <r.icon className="size-5" />
                </span>
                <ArrowRight className="size-4 text-ink-subtle transition-transform group-hover:translate-x-1 group-hover:text-primary-600 dark:group-hover:text-primary-400" />
              </div>
              <h3 className="mt-3 text-base font-semibold text-ink">{r.label}</h3>
              <p className="mt-1 text-sm text-ink-muted">{r.description}</p>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
