import { AppError } from "../../../shared/errors.js";
import * as repository from "./products.repository.js";

export async function getProduct(id: string) {
  const product = await repository.findProduct(id);
  if (!product) throw new AppError("Product not found", 404);
  return product;
}
export async function getVariant(productId: string, id: string) {
  await getProduct(productId);
  const variant = await repository.findVariant(productId, id);
  if (!variant) throw new AppError("Variant not found", 404);
  return variant;
}
export async function editProduct(id: string, name: string) {
  const row = await repository.changeProduct(id, name);
  if (!row) throw new AppError("Product not found", 404);
  return row;
}
export async function deleteProduct(id: string) {
  if (!await repository.removeProduct(id)) throw new AppError("Product not found", 404);
}
export async function addVariant(productId: string, name: string) {
  await getProduct(productId);
  return uniqueVariant(() => repository.insertVariant(productId, name));
}
export async function editVariant(productId: string, id: string, name: string) {
  await getProduct(productId);
  const row = await uniqueVariant(() => repository.changeVariant(productId, id, name));
  if (!row) throw new AppError("Variant not found", 404);
  return row;
}
export async function deleteVariant(productId: string, id: string) {
  await getProduct(productId);
  if (!await repository.removeVariant(productId, id)) throw new AppError("Variant not found", 404);
}
async function uniqueVariant<T>(operation: () => Promise<T>): Promise<T> {
  try { return await operation(); }
  catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "23505")
      throw new AppError("Variant name already exists for this product", 409);
    throw error;
  }
}
