import "../env";

import bcrypt from "bcryptjs";
import { faker } from "@faker-js/faker";
import { connectDB, disconnectDB } from "../config/db";
import { User, UserDocument } from "../models/User";
import { Category } from "../models/Category";
import { Brand } from "../models/Brand";
import { Product } from "../models/Product";
import { Customer } from "../models/Customer";
import { Order, OrderItem, StatusHistoryEntry } from "../models/Order";
import { SalesTarget } from "../models/SalesTarget";
import { SiteVisit } from "../models/SiteVisit";
import { calculateOrderTotals } from "../utils/orderCalculations";
import { generateDayKeys, generateMonthKeys } from "../utils/dateBuckets";
import { CUSTOMER_SEGMENTS, REGIONS, OrderStatus } from "../types";

const CATEGORY_NAMES = ["Electronics", "Apparel", "Home & Kitchen", "Sporting Goods", "Books"];
const BRAND_COUNT = 8;
const PRODUCT_COUNT = 40;
const CUSTOMER_COUNT = 50;
const ORDER_COUNT = 500;
const MONTHS_BACK = 18;

const REP_COUNT = 6;

// Order-status distribution weighted toward completed/settled outcomes, since most
// historical demo orders should read as "done" rather than perpetually in-flight.
const STATUS_WEIGHTS: Array<{ status: OrderStatus; weight: number }> = [
  { status: "delivered", weight: 60 },
  { status: "shipped", weight: 10 },
  { status: "processing", weight: 8 },
  { status: "pending", weight: 7 },
  { status: "cancelled", weight: 8 },
  { status: "returned", weight: 7 },
];

function pickWeightedStatus(): OrderStatus {
  const total = STATUS_WEIGHTS.reduce((sum, s) => sum + s.weight, 0);
  let roll = Math.random() * total;
  for (const entry of STATUS_WEIGHTS) {
    if (roll < entry.weight) return entry.status;
    roll -= entry.weight;
  }
  return "delivered";
}

function buildStatusHistory(finalStatus: OrderStatus, orderDate: Date): StatusHistoryEntry[] {
  const progression: OrderStatus[] =
    finalStatus === "cancelled"
      ? ["pending", "cancelled"]
      : finalStatus === "returned"
        ? ["pending", "processing", "shipped", "delivered", "returned"]
        : (["pending", "processing", "shipped", "delivered"].slice(
            0,
            ["pending", "processing", "shipped", "delivered"].indexOf(finalStatus) + 1
          ) as OrderStatus[]);

  return progression.map((status, i) => ({
    status,
    changedAt: new Date(orderDate.getTime() + i * 1000 * 60 * 60 * 24 * faker.number.int({ min: 0, max: 2 })),
  }));
}

// Demo sales reps exist only so seeded orders/customers have someone to reference -
// they are not meant to be logged into. Each gets a random, unrecoverable password
// (never printed or stored anywhere accessible) so no hardcoded credentials ship with
// the app. Real access always goes through POST /api/auth/register: the first account
// ever created becomes admin, and an admin can promote others via PATCH /api/users/:id/role.
async function seedSalesReps(): Promise<UserDocument[]> {
  const existing = await User.find({ role: { $in: ["sales_manager", "sales_executive"] } });
  if (existing.length > 0) {
    console.log(`[seed] demo sales reps already exist (${existing.length}) - skipping`);
    return existing;
  }

  const users: UserDocument[] = [];
  for (let i = 0; i < REP_COUNT; i++) {
    const role = i < 2 ? "sales_manager" : "sales_executive";
    const passwordHash = await bcrypt.hash(faker.internet.password({ length: 24 }), 10);
    const user = await User.create({
      name: faker.person.fullName(),
      email: faker.internet.email().toLowerCase(),
      passwordHash,
      role,
    });
    users.push(user);
  }
  console.log(`[seed] created ${users.length} demo sales reps (not loginable - register your own account instead)`);
  return users;
}

async function seedCatalog() {
  const categories =
    (await Category.find()).length > 0
      ? await Category.find()
      : await Category.insertMany(CATEGORY_NAMES.map((name) => ({ name })));

  const brandNames = Array.from({ length: BRAND_COUNT }, () => faker.company.name());
  const brands =
    (await Brand.find()).length > 0 ? await Brand.find() : await Brand.insertMany(brandNames.map((name) => ({ name })));

  let products = await Product.find();
  if (products.length === 0) {
    const docs = Array.from({ length: PRODUCT_COUNT }, () => {
      const costPrice = Number(faker.commerce.price({ min: 5, max: 300 }));
      const sellPrice = Number((costPrice * faker.number.float({ min: 1.2, max: 2.2, fractionDigits: 2 })).toFixed(2));
      return {
        name: faker.commerce.productName(),
        sku: faker.string.alphanumeric({ length: 8, casing: "upper" }),
        categoryId: faker.helpers.arrayElement(categories)._id,
        brandId: faker.helpers.arrayElement(brands)._id,
        costPrice,
        sellPrice,
        stockQuantity: faker.number.int({ min: 0, max: 500 }),
        reorderThreshold: faker.number.int({ min: 10, max: 50 }),
      };
    });
    products = await Product.insertMany(docs);
  }

  return { categories, brands, products };
}

async function seedCustomers(reps: UserDocument[]) {
  let customers = await Customer.find();
  if (customers.length === 0) {
    const now = Date.now();
    const monthsBackMs = MONTHS_BACK * 30 * 24 * 60 * 60 * 1000;
    const docs = Array.from({ length: CUSTOMER_COUNT }, () => ({
      name: faker.person.fullName(),
      email: faker.internet.email().toLowerCase(),
      phone: faker.phone.number(),
      segment: faker.helpers.weightedArrayElement(
        CUSTOMER_SEGMENTS.map((segment) => ({
          value: segment,
          weight: segment === "New" ? 40 : segment === "Returning" ? 35 : segment === "VIP" ? 15 : 10,
        }))
      ),
      region: faker.helpers.arrayElement(REGIONS),
      ownerId: faker.helpers.arrayElement(reps)._id,
      createdAt: new Date(now - faker.number.int({ min: 0, max: monthsBackMs })),
    }));
    customers = await Customer.insertMany(docs);
    return customers;
  }

  // Backfill for customers seeded before ownerId existed on the schema.
  const missingOwner = customers.filter((c) => !c.ownerId);
  if (missingOwner.length > 0) {
    await Promise.all(
      missingOwner.map((c) => Customer.updateOne({ _id: c._id }, { ownerId: faker.helpers.arrayElement(reps)._id }))
    );
    console.log(`[seed] backfilled ownerId on ${missingOwner.length} existing customers`);
    customers = await Customer.find();
  }

  return customers;
}

async function seedOrders(
  customers: Awaited<ReturnType<typeof seedCustomers>>,
  products: Awaited<ReturnType<typeof seedCatalog>>["products"],
  reps: UserDocument[]
) {
  const existingCount = await Order.countDocuments();
  if (existingCount > 0) {
    console.log(`[seed] orders already exist (${existingCount}) - skipping order generation`);
    return;
  }

  const now = Date.now();
  const monthsBackMs = MONTHS_BACK * 30 * 24 * 60 * 60 * 1000;
  const docs = [];

  for (let i = 0; i < ORDER_COUNT; i++) {
    const orderDate = new Date(now - faker.number.int({ min: 0, max: monthsBackMs }));
    const customer = faker.helpers.arrayElement(customers);
    const rep = faker.helpers.arrayElement(reps);
    const status = pickWeightedStatus();

    const lineCount = faker.number.int({ min: 1, max: 4 });
    const chosenProducts = faker.helpers.arrayElements(products, lineCount);
    const items: OrderItem[] = chosenProducts.map((product) => ({
      productId: product._id,
      quantity: faker.number.int({ min: 1, max: 5 }),
      unitPrice: product.sellPrice,
      discount: faker.helpers.weightedArrayElement([
        { value: 0, weight: 60 },
        { value: 5, weight: 15 },
        { value: 10, weight: 15 },
        { value: 20, weight: 10 },
      ]),
    }));

    const productCostById = new Map(chosenProducts.map((p) => [String(p._id), p.costPrice]));
    const { totalAmount, profit } = calculateOrderTotals(
      items.map((item) => ({
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        discount: item.discount,
        costPrice: productCostById.get(String(item.productId)) ?? 0,
      }))
    );

    docs.push({
      customerId: customer._id,
      userId: rep._id,
      status,
      orderDate,
      totalAmount,
      profit,
      items,
      statusHistory: buildStatusHistory(status, orderDate),
    });
  }

  await Order.insertMany(docs);
  console.log(`[seed] created ${docs.length} orders`);
}

async function seedSalesTargetsAndVisits(reps: UserDocument[]): Promise<void> {
  const nonAdminReps = reps.filter((r) => r.role !== "admin");
  const months = generateMonthKeys(6);

  const existingTargets = await SalesTarget.countDocuments();
  if (existingTargets === 0) {
    const targetDocs = nonAdminReps.flatMap((rep) =>
      months.map((period) => ({
        userId: rep._id,
        period,
        targetAmount: faker.number.int({ min: 10000, max: 30000 }),
      }))
    );
    await SalesTarget.insertMany(targetDocs);
    console.log(`[seed] created ${targetDocs.length} sales targets across ${months.length} months`);
  } else {
    console.log(`[seed] sales targets already exist (${existingTargets}) - skipping`);
  }

  const existingVisits = await SiteVisit.countDocuments();
  if (existingVisits === 0) {
    const days = generateDayKeys(new Date(Date.now() - 180 * 24 * 60 * 60 * 1000), new Date());
    const visitDocs = days.map((date) => ({ date, visits: faker.number.int({ min: 50, max: 400 }) }));
    await SiteVisit.insertMany(visitDocs);
    console.log(`[seed] created ${visitDocs.length} days of site visit data`);
  } else {
    console.log(`[seed] site visits already exist (${existingVisits}) - skipping`);
  }
}

async function main(): Promise<void> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set in the environment");

  await connectDB(uri);

  const reps = await seedSalesReps();
  const { products } = await seedCatalog();
  const customers = await seedCustomers(reps);
  await seedOrders(customers, products, reps);
  await seedSalesTargetsAndVisits(reps);

  console.log("[seed] done");
  await disconnectDB();
}

main().catch((err) => {
  console.error("[seed] failed", err);
  process.exit(1);
});
