import { Product } from "../../../models/product.model";

/**
 * Asegura la existencia de un producto en la BD antes de insertar el invoice item.
 * Si ya existe, retorna el IdProduct. Si no, lo crea y luego retorna el nuevo IdProduct.
 */
export async function ensureProduct({
  description,
  productKey,
  unitCode,
  unitPrice,
  tenantId,
}: {
  description: string;
  productKey: string;
  unitCode: string;
  unitPrice: number;
  tenantId: number;
}) {
  // Busca el producto usando los campos clave
  let product = await Product.findOne({
    where: {
      IdTenant: tenantId,
      Description: description,
      SatClaveProdServ: productKey,
      ClaveUnidad: unitCode,
    },
  });

  if (!product) {
    // Si no existe, lo creamos
    product = await Product.create({
      IdTenant: tenantId,
      Description: description,
      SatClaveProdServ: productKey,
      ClaveUnidad: unitCode,
      DefaultPrice: unitPrice,
      createdAt: new Date(),
    });
  } else {
    console.log(`Producto ya existe: [${product.IdProduct}] ${description}`);
  }

  return product.IdProduct;
}
