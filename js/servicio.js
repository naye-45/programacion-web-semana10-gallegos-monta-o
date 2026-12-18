// servicio.js · Habla con la API. Es el ÚNICO módulo que usa fetch.
// Si mañana cambiamos de API, solo se toca este archivo.

const URL_BASE = "https://dummyjson.com";

// Categorías de DummyJSON que sí son tecnología (la API también tiene ropa, comida, etc.)
export const CATEGORIAS_TECH = ["smartphones", "laptops", "tablets", "mobile-accessories"];

// Campos que necesitamos: pedir solo esos hace la respuesta más liviana
const CAMPOS = "title,price,category,thumbnail,stock,rating";

// 1. Pedir los productos de UNA categoría
export async function obtenerPorCategoria(categoria) {
  const respuesta = await fetch(`${URL_BASE}/products/category/${categoria}?select=${CAMPOS}`);
  if (!respuesta.ok) {
    throw new Error(`La API respondió ${respuesta.status} al pedir ${categoria}`);
  }
  const datos = await respuesta.json(); // { products: [...], total, skip, limit }
  return datos.products;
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