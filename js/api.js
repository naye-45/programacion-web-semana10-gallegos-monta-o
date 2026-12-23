// api.js · Documentación de API Tienda Tech + pruebas resilientes en DummyJSON
import { API_BASE, API_PRUEBA, endpoints } from "./endpoints.js";
import { crearElemento } from "./dom.js";

const lista = document.querySelector("#endpoints");
const filtros = document.querySelector("#filtros");
const resumen = document.querySelector("#resumen");

let recursoActivo = "todos";

const apiBaseEl = document.querySelector("#apiBase");
const apiPruebaEl = document.querySelector("#apiPrueba");
if (apiBaseEl) apiBaseEl.textContent = API_BASE;
if (apiPruebaEl) apiPruebaEl.textContent = API_PRUEBA;

// 1. Errores tipados
export class ErrorApi extends Error {
  constructor(tipo, mensaje, { status = null, reintentable = false, cause = null } = {}) {
    super(mensaje);
    this.name = "ErrorApi";
    this.tipo = tipo; // "TIMEOUT" | "RED" | "HTTP_TEMP" | "HTTP_CLIENTE" | "JSON" | "DATOS"
    this.mensaje = mensaje;
    this.status = status;
    this.reintentable = reintentable;
    this.cause = cause;
  }
}

function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// 2. Fetch con AbortController + reintentos solo en fallos temporales
export async function fetchResiliente(url, opciones = {}, config = {}) {
  const { timeoutMs = 4500, maxReintentos = 2, backoffMs = 400 } = config;
  let ultimoError = null;

  for (let intento = 0; intento <= maxReintentos; intento++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const respuesta = await fetch(url, { ...opciones, signal: controller.signal });
      clearTimeout(timer);

      if (!respuesta.ok) {
        const esTemporal =
          respuesta.status === 408 || respuesta.status === 429 || respuesta.status >= 500;
        const mensaje =
          respuesta.status === 404
            ? "Recurso no encontrado (404): revisa la ruta."
            : esTemporal
              ? `Error temporal del servidor (HTTP ${respuesta.status}).`
              : `Error de solicitud (HTTP ${respuesta.status}).`;

        throw new ErrorApi(esTemporal ? "HTTP_TEMP" : "HTTP_CLIENTE", mensaje, {
          status: respuesta.status,
          reintentable: esTemporal,
        });
      }

      try {
        const datos = await respuesta.json();
        return { respuesta, datos };
      } catch (err) {
        throw new ErrorApi("JSON", "La respuesta no es un JSON válido.", {
          status: respuesta.status,
          reintentable: false,
          cause: err,
        });
      }
    } catch (err) {
      clearTimeout(timer);

      if (err?.name === "AbortError") {
        ultimoError = new ErrorApi(
          "TIMEOUT",
          `Tiempo agotado (${timeoutMs} ms) al consultar la API.`,
          { reintentable: true, cause: err }
        );
      } else if (err instanceof ErrorApi) {
        ultimoError = err;
      } else {
        ultimoError = new ErrorApi(
          "RED",
          "Sin conexión o solicitud bloqueada (revisa Offline / Block request URL).",
          { reintentable: true, cause: err }
        );
      }

      if (!ultimoError.reintentable || intento === maxReintentos) {
        throw ultimoError;
      }
      await esperar(backoffMs * (intento + 1));
    }
  }

  throw ultimoError;
}

// 3. Validación de lista, campos obligatorios y valores por defecto con ??
export function validarColeccionDummyJSON(datos) {
  if (datos === null || typeof datos !== "object") {
    throw new ErrorApi("DATOS", "Respuesta vacía o sin estructura de objeto.", {
      reintentable: false,
    });
  }

  const claveLista = ["products", "carts", "users", "posts", "todos", "items"].find((k) =>
    Array.isArray(datos[k])
  );

  if (!claveLista) {
    if (Array.isArray(datos)) {
      return { esLista: true, items: normalizarItems(datos) };
    }
    return { esLista: false, item: datos };
  }

  return { esLista: true, items: normalizarItems(datos[claveLista]) };
}

function normalizarItems(listaRaw) {
  if (!Array.isArray(listaRaw)) {
    throw new ErrorApi("DATOS", "Se esperaba una lista de elementos.", { reintentable: false });
  }

  return listaRaw.map((raw, i) => {
    if (!raw || typeof raw !== "object") {
      throw new ErrorApi("DATOS", `Elemento inválido en la posición ${i}.`, {
        reintentable: false,
      });
    }
    if (raw.id === undefined || raw.id === null) {
      throw new ErrorApi("DATOS", `Falta el campo obligatorio 'id' en el elemento ${i}.`, {
        reintentable: false,
      });
    }
    return {
      id: raw.id,
      titulo: raw.title ?? raw.name ?? "Sin título",
      precio: raw.price ?? 0,
      marca: raw.brand ?? "Genérica",
    };
  });
}

export function contarPorRecurso(listaEndpoints) {
  const conteo = {};
  for (const e of listaEndpoints) conteo[e.recurso] = (conteo[e.recurso] || 0) + 1;
  return conteo;
}

function pintarFiltros() {
  const conteo = contarPorRecurso(endpoints);
  const opciones = [["todos", endpoints.length], ...Object.entries(conteo)];
  filtros.replaceChildren(
    ...opciones.map(([recurso, n]) =>
      crearElemento("button", {
        clase: `filtro${recurso === recursoActivo ? " activo" : ""}`,
        texto: `${recurso} (${n})`,
        datos: { recurso },
      })
    )
  );
}

function tarjeta(e, indice) {
  const art = crearElemento("article", { clase: "endpoint", datos: { indice: String(indice) } });

  const cabecera = crearElemento("div", { clase: "linea" });
  cabecera.append(
    crearElemento("span", { clase: `metodo ${e.metodo.toLowerCase()}`, texto: e.metodo }),
    crearElemento("code", { clase: "ruta", texto: e.ruta }),
    crearElemento("span", { clase: "operacion", texto: e.operacion })
  );
  art.append(cabecera, crearElemento("p", { clase: "caso", texto: `Caso: ${e.caso}` }));

  if (e.parametros.length > 0) {
    const ul = crearElemento("ul", { clase: "parametros" });
    for (const p of e.parametros) {
      const li = crearElemento("li");
      li.append(crearElemento("code", { texto: p.nombre }), ` (${p.en}): ${p.descripcion}`);
      ul.append(li);
    }
    art.append(crearElemento("h4", { texto: "Parámetros" }), ul);
  }

  if (e.cuerpo) {
    art.append(
      crearElemento("h4", { texto: "Cuerpo de ejemplo (JSON)" }),
      crearElemento("pre", { clase: "json", texto: JSON.stringify(e.cuerpo, null, 2) })
    );
  }

  const respuestas = crearElemento("ul", { clase: "respuestas" });
  for (const r of e.respuestas) {
    const li = crearElemento("li");
    li.append(
      crearElemento("span", { clase: `codigo c${String(r.codigo)[0]}xx`, texto: String(r.codigo) }),
      ` ${r.texto}`
    );
    respuestas.append(li);
  }
  art.append(crearElemento("h4", { texto: "Respuestas" }), respuestas);

  const prueba = crearElemento("div", { clase: "prueba" });
  prueba.append(
    crearElemento("p", {
      clase: "equivale",
      texto: `Equivale en DummyJSON a: ${e.prueba.metodo} ${e.prueba.ruta}`,
    }),
    crearElemento("button", {
      clase: "probar",
      texto: "▶ Probar en DummyJSON",
      datos: { indice: String(indice) },
    }),
    crearElemento("pre", { clase: "resultado vacio", texto: "" })
  );
  art.append(prueba);
  return art;
}

function pintarEndpoints() {
  const visibles = endpoints
    .map((e, i) => [e, i])
    .filter(([e]) => recursoActivo === "todos" || e.recurso === recursoActivo);
  lista.replaceChildren(...visibles.map(([e, i]) => tarjeta(e, i)));
  resumen.textContent = `${visibles.length} endpoints · URL completa = URL base + ruta`;
}

// 4. Probar con estado vacío distinto del estado de error
async function probar(indice, salida) {
  const { prueba } = endpoints[indice];
  const opciones = { method: prueba.metodo, headers: { Accept: "application/json" } };
  if (prueba.cuerpo) {
    opciones.headers["Content-Type"] = "application/json";
    opciones.body = JSON.stringify(prueba.cuerpo);
  }

  salida.textContent = "Enviando (con timeout y reintentos si aplica)…";
  salida.className = "resultado cargando";

  try {
    const { respuesta, datos } = await fetchResiliente(API_PRUEBA + prueba.ruta, opciones, {
      timeoutMs: 4500,
      maxReintentos: 2,
    });

    const validado = validarColeccionDummyJSON(datos);

    if (validado.esLista && validado.items.length === 0) {
      salida.textContent = `Estado vacío (HTTP ${respuesta.status}): no hay registros para mostrar.`;
      salida.className = "resultado vacio-estado";
      return;
    }

    const preview = validado.esLista ? validado.items.slice(0, 3) : validado.item;
    salida.textContent = `HTTP ${respuesta.status}\n\n${JSON.stringify(preview, null, 2).slice(0, 500)}`;
    salida.className = "resultado bien";
  } catch (error) {
    const tipo = error instanceof ErrorApi ? error.tipo : "DESCONOCIDO";
    const msg = error instanceof ErrorApi ? error.mensaje : String(error);
    const extra = error?.status ? ` · HTTP ${error.status}` : "";
    salida.textContent = `[Error: ${tipo}${extra}] ${msg}`;
    salida.className = "resultado mal";
  }
}

if (filtros && lista && resumen) {
  filtros.addEventListener("click", (evento) => {
    const boton = evento.target.closest(".filtro");
    if (!boton) return;
    recursoActivo = boton.dataset.recurso;
    pintarFiltros();
    pintarEndpoints();
  });

  lista.addEventListener("click", (evento) => {
    const boton = evento.target.closest(".probar");
    if (!boton) return;
    const salida = boton.parentElement.querySelector(".resultado");
    probar(Number(boton.dataset.indice), salida);
  });

  pintarFiltros();
  pintarEndpoints();
}