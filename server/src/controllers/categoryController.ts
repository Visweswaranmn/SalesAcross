import { Category } from "../models/Category";
import { Product } from "../models/Product";
import { buildTaxonomyController } from "./taxonomyController";

const { list: listCategories, create: createCategory, update: updateCategory, remove: deleteCategory } = buildTaxonomyController(
  Category,
  Product,
  { label: "category", responseKey: "category", relatedField: "categoryId" }
);

export { listCategories, createCategory, updateCategory, deleteCategory };
