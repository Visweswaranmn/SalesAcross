export interface OrderLineInput {
  unitPrice: number;
  quantity: number;
  discount: number;
  costPrice: number;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculateLineRevenue(line: Pick<OrderLineInput, "unitPrice" | "quantity" | "discount">): number {
  return line.unitPrice * line.quantity * (1 - line.discount / 100);
}

export function calculateLineProfit(line: OrderLineInput): number {
  return (line.unitPrice - line.costPrice) * line.quantity * (1 - line.discount / 100);
}

export function calculateOrderTotals(lines: OrderLineInput[]): { totalAmount: number; profit: number } {
  const totalAmount = lines.reduce((sum, line) => sum + calculateLineRevenue(line), 0);
  const profit = lines.reduce((sum, line) => sum + calculateLineProfit(line), 0);
  return { totalAmount: round2(totalAmount), profit: round2(profit) };
}
