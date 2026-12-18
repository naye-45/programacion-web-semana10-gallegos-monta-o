// datos.js · Constantes y catálogo de la tienda
// Desde la semana 9 el catálogo YA NO se escribe a mano: llega desde la API (DummyJSON).

export const IVA = 0.15;

// El arreglo empieza vacío y se llena cuando responde la API.
// Es const porque nunca lo reemplazamos: solo cambiamos su contenido.
export const catalogo = [];

export function cargarCatalogo(productos) {
  catalogo.splice(0, catalogo.length, ...productos);
}