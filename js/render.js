// render.js · Dibuja la pantalla completa a partir del estado

import { catalogo } from "./datos.js";
import { estado } from "./estado.js";
import { formatoDinero, totalUnidades, calcularTotales } from "./calculos.js";
import { ordenar, categoriasUnicas, estadisticas } from "./procesar.js";
import { TarjetaProducto, ItemCarrito, LineaResumen } from "./componentes.js";
import { crearElemento } from "./dom.js";

// Elementos del DOM que este módulo actualiza (solo los usa render.js)
const contCatalogo = document.querySelector("#catalogo");
const sinResultados = document.querySelector("#sinResultados");
const estadoCarga = document.querySelector("#estadoCarga");
const btnReintentar = document.querySelector("#btnReintentar");
const panelEstadisticas = document.querySelector("#estadisticas");
const selectCategoria = document.querySelector("#categoria");
const listaCarrito = document.querySelector("#listaCarrito");
const carritoVacio = document.querySelector("#carritoVacio");
const resumen = document.querySelector("#resumen");
const btnConfirmar = document.querySelector("#btnConfirmar");
const btnVaciar = document.querySelector("#btnVaciar");
const badge = document.querySelector("#badge");

function productosVisibles() {
  const texto = estado.busqueda.toLowerCase();
  const filtrados = catalogo.filter((p) => {
    const coincideTexto = p.nombre.toLowerCase().includes(texto);
    const coincideCategoria = estado.categoria === "todas" || p.categoria === estado.categoria;
    return coincideTexto && coincideCategoria;
  });
  return ordenar(filtrados, estado.orden);
}

// Semana 9 · Estados de la comunicación: cargando, listo o error
export function renderCarga(fase, detalle = "") {
  estadoCarga.className = `estado-carga ${fase}`;
  estadoCarga.hidden = fase === "listo";
  btnReintentar.hidden = fase !== "error";
  if (fase === "cargando") estadoCarga.textContent = "⏳ Cargando productos desde la API…";
  if (fase === "error") estadoCarga.textContent = `⚠️ No se pudo cargar el catálogo. ${detalle}`;
}

// Semana 9 · Llenar el <select> con las categorías que llegaron
export function renderCategorias() {
  selectCategoria.replaceChildren(
    new Option("Todas las categorías", "todas"),
    ...categoriasUnicas(catalogo).map((c) => new Option(c, c))
  );
  selectCategoria.value = estado.categoria;
}

// Semana 9 · Datos procesados del catálogo visible
function renderEstadisticas(visibles) {
  const e = estadisticas(visibles);
  if (e.total === 0) {
    panelEstadisticas.replaceChildren();
    return;
  }
  panelEstadisticas.replaceChildren(
    crearElemento("span", { texto: `${e.total} productos` }),
    crearElemento("span", { texto: `Promedio ${formatoDinero(e.promedio)}` }),
    crearElemento("span", { texto: `Desde ${formatoDinero(e.masBarato.precio)}` }),
    crearElemento("span", { texto: `Hasta ${formatoDinero(e.masCaro.precio)}` })
  );
}

export function renderCatalogo() {
  const visibles = productosVisibles();
  contCatalogo.replaceChildren(
    ...visibles.map((p) => TarjetaProducto(p, estado.carrito.some((i) => i.id === p.id)))
  );
  sinResultados.hidden = visibles.length > 0 || catalogo.length === 0;
  renderEstadisticas(visibles);
}

function renderCarrito() {
  listaCarrito.replaceChildren(...estado.carrito.map(ItemCarrito));
  const vacio = estado.carrito.length === 0;
  carritoVacio.hidden = !vacio;
  btnConfirmar.disabled = vacio;
  btnVaciar.disabled = vacio;
}

export function renderResumen() {
  const t = calcularTotales(estado.carrito, estado.envio);
  resumen.replaceChildren(
    LineaResumen(`Subtotal (${totalUnidades(estado.carrito)} u.)`, formatoDinero(t.subtotal)),
    LineaResumen("Descuento", t.descuento > 0 ? `- ${formatoDinero(t.descuento)}` : "No aplica", "descuento"),
    LineaResumen("Envío", formatoDinero(t.envio)),
    LineaResumen("IVA (15 %)", formatoDinero(t.iva)),
    LineaResumen("Total", formatoDinero(t.total), "total")
  );
}

function renderBadge() {
  const nuevo = String(totalUnidades(estado.carrito));
  if (badge.textContent !== nuevo) {
    badge.textContent = nuevo;
    badge.classList.remove("pulso");
    void badge.offsetWidth; // reinicia la animación
    badge.classList.add("pulso");
  }
}

export function render() {
  renderCatalogo();
  renderCarrito();
  renderResumen();
  renderBadge();
}