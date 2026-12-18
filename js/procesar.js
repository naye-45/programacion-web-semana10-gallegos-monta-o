// procesar.js · Transforma lo que llega de la API en lo que necesita la tienda.
// Funciones puras: reciben datos y devuelven datos (no tocan el DOM ni hacen fetch).

// Nombres en español para las categorías de la API
export const NOMBRES_CATEGORIA = {
  smartphones: "Celulares",
  laptops: "Laptops",
  tablets: "Tablets",
  "mobile-accessories": "Accesorios",
};

// 1. Adaptar: de la forma de la API a la forma de nuestra tienda
export function adaptarProducto(p) {
  return {
    id: p.id,
    nombre: p.title,
    precio: p.price,
    categoria: NOMBRES_CATEGORIA[p.category] || p.category,
    imagen: p.thumbnail,
    stock: p.stock,
    calificacion: p.rating,
  };
}

// 2. Lista de categorías sin repetir (para llenar el <select>)
export function categoriasUnicas(productos) {
  return [...new Set(productos.map((p) => p.categoria))].sort();
}

// 3. Ordenar sin modificar la lista original
export function ordenar(productos, criterio) {
  const copia = [...productos];
  if (criterio === "precio-asc") copia.sort((a, b) => a.precio - b.precio);
  if (criterio === "precio-desc") copia.sort((a, b) => b.precio - a.precio);
  if (criterio === "nombre") copia.sort((a, b) => a.nombre.localeCompare(b.nombre));
  if (criterio === "calificacion") copia.sort((a, b) => b.calificacion - a.calificacion);
  return copia;
}

// 4. Estadísticas del catálogo con reduce
export function estadisticas(productos) {
  if (productos.length === 0) return { total: 0, promedio: 0, masBarato: null, masCaro: null, agotados: 0 };
  const suma = productos.reduce((acumulado, p) => acumulado + p.precio, 0);
  const masBarato = productos.reduce((min, p) => (p.precio < min.precio ? p : min));
  const masCaro = productos.reduce((max, p) => (p.precio > max.precio ? p : max));
  return {
    total: productos.length,
    promedio: suma / productos.length,
    masBarato,
    masCaro,
    agotados: productos.filter((p) => p.stock === 0).length,
  };
}