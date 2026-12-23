// servicio.js · Habla con la API. Es el ÚNICO módulo que usa fetch.
// Si mañana cambiamos de API, solo se toca este archivo.

import { ErrorApi, fetchResiliente } from "./api.js";

const URL_BASE = "https://dummyjson.com";

// Categorías de DummyJSON que sí son tecnología (la API también tiene ropa, comida, etc.)
export const CATEGORIAS_TECH = ["smartphones", "laptops", "tablets", "mobile-accessories"];

// Campos que necesitamos: pedir solo esos hace la respuesta más liviana
const CAMPOS = "title,price,category,thumbnail,stock,rating";

function validarYNormalizarProductos(datos, categoria) {
  if (!datos || typeof datos !== "object") {
    throw new ErrorApi("DATOS", `Respuesta inválida al pedir ${categoria}.`, { reintentable: false });
  }

  // 1. Verificar que la lista exista
  if (!Array.isArray(datos.products)) {
    throw new ErrorApi("DATOS", `La respuesta de ${categoria} no contiene la lista products.`, {
      reintentable: false,
    });
  }

  // 2. Validar campos obligatorios y aplicar valores por defecto con ??
  return datos.products.map((prod, i) => {
    if (!prod || typeof prod !== "object") {
      throw new ErrorApi("DATOS", `Producto inválido en ${categoria}[${i}].`, { reintentable: false });
    }
    if (prod.id === undefined || prod.id === null) {
      throw new ErrorApi("DATOS", `Falta el campo obligatorio 'id' en ${categoria}[${i}].`, {
        reintentable: false,
      });
    }

    return {
      ...prod,
      id: prod.id,
      title: prod.title ?? "Producto sin nombre",
      price: prod.price ?? 0,
      category: prod.category ?? categoria,
      thumbnail: prod.thumbnail ?? "",
      stock: prod.stock ?? 0,
      rating: prod.rating ?? 0,
    };
  });
}

// 1. Pedir los productos de UNA categoría (con timeout, reintentos temporales y validación)
export async function obtenerPorCategoria(categoria, { rutaOverride = null } = {}) {
  const url = rutaOverride
    ? `${URL_BASE}${rutaOverride}`
    : `${URL_BASE}/products/category/${categoria}?select=${CAMPOS}`;

  const { datos } = await fetchResiliente(
    url,
    { headers: { Accept: "application/json" } },
    { timeoutMs: 4500, maxReintentos: 2, backoffMs: 400 }
  );

  return validarYNormalizarProductos(datos, categoria);
}


// 2. Pedir todas las categorías de tecnología, una después de otra
export async function obtenerProductosTech() {
  const todos = [];
  for (const categoria of CATEGORIAS_TECH) {
    const productos = await obtenerPorCategoria(categoria);
    todos.push(...productos);
  }
  return todos;
}