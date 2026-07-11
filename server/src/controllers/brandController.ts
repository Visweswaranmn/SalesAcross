import { Brand } from "../models/Brand";
import { Product } from "../models/Product";
import { buildTaxonomyController } from "./taxonomyController";

const { list: listBrands, create: createBrand, update: updateBrand, remove: deleteBrand } = buildTaxonomyController(
  Brand,
  Product,
  { label: "brand", responseKey: "brand", relatedField: "brandId" }
);

export { listBrands, createBrand, updateBrand, deleteBrand };
