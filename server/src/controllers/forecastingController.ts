import { Request, Response } from "express";
import { Order } from "../models/Order";
import { parseDateRange } from "../utils/dateRange";
import { generateDayKeys } from "../utils/dateBuckets";
import { getMonthlySalesSeries, getRevenueTrendSeries } from "./analyticsController";
import { predictNext, projectSeries, seasonalIndex } from "../services/forecasting";

const METRICS = ["nextMonthSales", "revenueTrendForecast", "seasonal"] as const;
type Metric = (typeof METRICS)[number];

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function nextMonthKey(lastMonthKey: string): string {
  const [year, month] = lastMonthKey.split("-").map(Number);
  const next = new Date(Date.UTC(year, month, 1)); // month is already 1-based, so this rolls forward one month
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
}

async function getNextMonthSalesForecast() {
  const historicalMonths = await getMonthlySalesSeries(12);
  const revenues = historicalMonths.map((m) => m.revenue);
  const forecastRevenue = predictNext(revenues, 1);
  const forecastMonth = nextMonthKey(historicalMonths[historicalMonths.length - 1].month);

  return {
    historicalMonths,
    forecast: { month: forecastMonth, revenue: forecastRevenue },
    method: "linear-regression",
    isEstimate: true,
  };
}

async function getRevenueTrendForecast(from: Date, to: Date, daysAhead: number) {
  const historical = await getRevenueTrendSeries(from, to);
  const revenues = historical.map((d: { revenue: number }) => d.revenue);
  const projectedValues = projectSeries(revenues, daysAhead);

  const futureFrom = new Date(to.getTime() + 24 * 60 * 60 * 1000);
  const futureTo = new Date(to.getTime() + daysAhead * 24 * 60 * 60 * 1000);
  const futureDays = generateDayKeys(futureFrom, futureTo);

  const projected = futureDays.map((date, i) => ({ date, revenue: projectedValues[i] }));

  return {
    historical,
    projected,
    method: "linear-regression",
    isEstimate: true,
    historicalWindow: { from, to },
  };
}

async function getSeasonalPerformance() {
  const results = await Order.aggregate([
    { $match: { status: "delivered" } },
    { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$orderDate" } }, total: { $sum: "$totalAmount" } } },
  ]);

  const monthlyTotals = results.map((r) => ({
    monthNumber: Number((r._id as string).split("-")[1]),
    total: r.total as number,
  }));

  const index = seasonalIndex(monthlyTotals);

  return {
    data: index.map((entry) => ({
      monthNumber: entry.monthNumber,
      monthName: MONTH_NAMES[entry.monthNumber - 1],
      average: entry.average,
      indexVsOverall: entry.indexVsOverall,
      yearsOfData: entry.yearsOfData,
    })),
    historicalMonthsUsed: monthlyTotals.length,
    isEstimate: true,
  };
}

export async function getForecast(req: Request, res: Response): Promise<void> {
  const metric = req.query.metric;
  if (typeof metric !== "string" || !METRICS.includes(metric as Metric)) {
    res.status(400).json({ error: `metric must be one of: ${METRICS.join(", ")}` });
    return;
  }

  if (metric === "nextMonthSales") {
    res.status(200).json(await getNextMonthSalesForecast());
    return;
  }

  if (metric === "seasonal") {
    res.status(200).json(await getSeasonalPerformance());
    return;
  }

  // revenueTrendForecast
  const range = parseDateRange(req.query.from, req.query.to);
  if (!range) {
    res.status(400).json({ error: "from and to are required as valid ISO date query params, with from <= to" });
    return;
  }

  let daysAhead = 7;
  if (req.query.daysAhead !== undefined) {
    daysAhead = Number(req.query.daysAhead);
    if (!Number.isInteger(daysAhead) || daysAhead < 1 || daysAhead > 30) {
      res.status(400).json({ error: "daysAhead must be an integer between 1 and 30" });
      return;
    }
  }

  res.status(200).json(await getRevenueTrendForecast(range.from, range.to, daysAhead));
}
