// =====================================================================
// nutricion/sudor-ui.js — la tarjeta "Test de sudor" (Nutrición → Progreso)
// ---------------------------------------------------------------------
// Las cuentas y el guardado están en sudor.js. Aquí solo:
//   htmlSudor()            → el HTML de la tarjeta (nutricion.js lo mete en Progreso)
//   activar(caja, repintar) → escucha los toques de la tarjeta (se llama UNA vez)
// Todos los botones de la tarjeta llevan data-sudor="..." (así no se mezclan
// con los data-acc de nutricion.js).
// =====================================================================
import * as S from "./sudor.js";
import * as D from "./datos.js";
import * as almacen from "../entreno/almacen.js";
import { DEPORTES } from "../entreno/fit.js";

const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const n1 = (x) => (Math.round(x * 10) / 10).toLocaleString("es-ES", { maximumFractionDigits: 1 });
const n2 = (x) => (Math.round(x * 100) / 100).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// "75,4" o "75.4" → 75.4 ; vacío → null
const num = (x) => (x == null || String(x).trim() === "" ? null : Number(String(x).trim().replace(",", ".")));
// Duración: "52" (minutos) o "1:30" (horas:minutos) → segundos
function segundos(t) {
  const s = String(t ?? "").trim();
  if (!s) return null;
  if (s.includes(":")) { const [h, m] = s.split(":").map(Number); return (h * 60 + (m || 0)) * 60; }
  const m = num(s);
  return m > 0 ? m * 60 : null;
}
const durTexto = (s) => { const m = Math.round(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`; };
const fechaCorta = (f) => new Date(f + "T12:00:00").toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" });
const nombreDeporte = (d) => (DEPORTES[d] || DEPORTES.otro).nombre;
const icono = (d) => (DEPORTES[d] || DEPORTES.otro).svg;
// Primero los del triatlón; luego el resto
const ORDEN = ["correr", "bici", "nadar", "gimnasio", ...Object.keys(DEPORTES).filter((d) => !["correr", "bici", "nadar", "gimnasio"].includes(d))];

// Lo que recuerda la tarjeta mientras la usas
const est = {
  abierto: false, // ¿se ve el formulario de "Nuevo test"?
  borrador: {},   // lo que llevas escrito (por si la pantalla se repinta)
};

// Tus actividades de Garmin de los últimos 14 días que aún no tienen test
function recientes() {
  const desde = new Date(Date.now() - 14 * 864e5).toISOString();
  const usadas = new Set(S.tests().map((t) => t.actividadId).filter(Boolean));
  return almacen.listar().filter((a) => a.inicio >= desde && a.duracion > 0 && !usadas.has(a.id)).slice(0, 6);
}

// =====================================================================
// Pintar
// =====================================================================
export function htmlSudor() {
  const lista = S.tests();
  const resumen = S.resumenPorDeporte(lista);
  return `<section class="tarjeta-entreno sudor" data-sudor-caja>
    <h2>Test de sudor</h2>
    <p class="nota">Cuánto sudas por hora en cada deporte. Con eso te digo cuánto beber y cuánta sal tomar en los entrenos largos y en las carreras.</p>
    ${resumen.length ? `<div class="sudor-resumen">${resumen.map((r) => {
      const rec = S.recomendacionBebida(r.deporte, 1.5);
      return `<div class="sudor-dep"><span class="sudor-ico">${icono(r.deporte)}</span>
        <div><b>${esc(nombreDeporte(r.deporte))}: ~${n1(r.tasa)} L/h</b> <small>(${r.n} ${r.n === 1 ? "test" : "tests"})</small>
        ${rec ? `<small class="sudor-dep-rec">En 1 h 30: bebe ~${rec.mlHora} ml/h${rec.sodioMgHora ? ` y ${rec.sodioMgHora} mg de sodio/h` : ""}</small>` : ""}</div></div>`;
    }).join("")}</div>` : ""}
    <details class="nutri-como sudor-como" ${lista.length ? "" : "open"}><summary>Cómo hacer el test</summary>
      <ol>
        <li>Elige un entreno de <b>60 min o más</b>, parecido a lo que harás en carrera (ritmo, calor, hora del día).</li>
        <li><b>Antes:</b> haz pis, sécate y pésate <b>sin ropa</b>. Apunta el peso.</li>
        <li><b>Durante:</b> bebe lo que quieras, pero apunta cuánto (mira el bidón). Si haces pis, calcula más o menos cuánto.</li>
        <li><b>Después:</b> sécate bien el sudor y pésate otra vez sin ropa, antes de comer o beber (en menos de 30 min).</li>
        <li>Repítelo en tus deportes y con frío y con calor: cada test afina tus números.</li>
      </ol>
      <p class="nota">Cuentas: sudor (L/h) = (peso antes − peso después + lo bebido − orina) ÷ horas. 1 kg perdido ≈ 1 litro de sudor.</p></details>
    ${est.abierto ? htmlFormulario() : `<button type="button" class="boton-principal sudor-nuevo" data-sudor="nuevo">Nuevo test</button>`}
    ${lista.length ? `<div class="sudor-lista"><h3 class="nutri-etq">Tus tests</h3>${lista.map(htmlTest).join("")}</div>` : ""}
    ${htmlSalado()}
    <p class="nota sudor-aviso"><b>Ojo con la báscula:</b> estas pesadas van solo al test, no a tu peso del día. Si te pesas en la Renpho después de entrenar con su app abierta, el Atajo del iPhone guardaría ese peso (más bajo) como el de hoy. Para el test, lee el número en la propia báscula con la app de Renpho cerrada y escríbelo aquí; si luego te aparece en «Últimas medidas», bórralo.</p>
    <p class="nota">Durante el ejercicio intenta no perder más del 2 % de tu peso, sin acabar pesando más que al empezar: bebe el 60–80 % de lo que sudas, a sorbos cada 15–20 min. Después repón 1,25–1,5 L por cada kg perdido en las horas siguientes, con algo de sal. Es una guía general, no un consejo médico.</p>
  </section>`;
}

function htmlTest(t) {
  const alto = t.perdidaPct > 2;
  return `<div class="sudor-test">
    <span class="sudor-ico">${icono(t.deporte)}</span>
    <div class="sudor-test-txt"><b>${esc(nombreDeporte(t.deporte))} · ${n2(t.tasa)} L/h</b>
      <small>${fechaCorta(t.fecha)} · ${durTexto(t.duracion)}${t.temperatura != null ? ` · ${n1(t.temperatura)} °C` : ""} · <span class="${alto ? "sudor-alto" : ""}">perdiste ${n1(t.perdidaPct)} %</span></small></div>
    <button type="button" class="nutri-quitar" data-sudor="borrar" data-v="${t.id}" aria-label="Borrar el test del ${fechaCorta(t.fecha)}">✕</button></div>`;
}

function htmlSalado() {
  const v = S.salado();
  const boton = (val, txt, activo) => `<button type="button" data-sudor="salado" data-v="${val}" class="${activo ? "activo" : ""}" aria-pressed="${activo}">${txt}</button>`;
  const explica = v === true
    ? "Sudas mucha sal: en sesiones de más de 2 h o con calor toma unos 500–1000 mg de sodio por hora (bebida isotónica, pastillas de sales o geles con sodio)."
    : v === false
      ? "Con 300–600 mg de sodio por hora en las sesiones largas suele bastar. En menos de 1 h, agua."
      : "Si te quedan, eres de «sudor salado» y necesitas más sodio en las sesiones largas.";
  return `<div class="sudor-sal"><p>¿Te quedan marcas blancas de sal en la ropa o la piel? <small>(o te pica el sudor en los ojos)</small></p>
    <div class="chips chips-mini">${boton("si", "Sí", v === true)}${boton("no", "No", v === false)}${boton("ns", "No lo sé", v == null)}</div>
    <p class="nota">${explica}</p></div>`;
}

function htmlFormulario() {
  const b = est.borrador;
  const acts = recientes();
  const peso = D.perfil().peso;
  const campo = (nombre, etiqueta, extra = "") => `<label>${etiqueta}<input name="${nombre}" type="text" value="${esc(b[nombre] ?? "")}" autocomplete="off" ${extra}></label>`;
  const opciones = ORDEN.map((d) => `<option value="${d}" ${b.deporte === d ? "selected" : ""}>${esc(nombreDeporte(d))}</option>`).join("");
  return `<form class="nutri-form sudor-form" data-sudor-form novalidate>
    <h3 class="nutri-etq">Nuevo test</h3>
    ${acts.length ? `<p class="nota">Elige el entreno de Garmin (rellena deporte, duración y temperatura) o escríbelos tú.</p>
      <div class="sudor-acts">${acts.map((a) => `<button type="button" class="sudor-act ${b.actividadId === a.id ? "activo" : ""}" data-sudor="act" data-v="${esc(a.id)}">
        <span class="sudor-ico">${icono(a.deporte)}</span>
        <span><b>${esc(a.nombre || nombreDeporte(a.deporte))}</b><small>${fechaCorta(D.aTexto(new Date(a.inicio)))} · ${durTexto(a.duracion)}${a.temperatura != null ? ` · ${n1(a.temperatura)} °C` : ""}</small></span></button>`).join("")}</div>`
      : `<p class="nota">No hay entrenos de Garmin de los últimos 14 días sin test: escribe tú el deporte y la duración.</p>`}
    <input type="hidden" name="actividadId" value="${esc(b.actividadId ?? "")}">
    <div class="nutri-campos">
      <label>Deporte<select name="deporte">${opciones}</select></label>
      <label>Día<input name="fecha" type="date" value="${esc(b.fecha || D.hoy())}" max="${D.hoy()}"></label>
      ${campo("minutos", "Duración (min)", `inputmode="numeric" placeholder="60"`)}
      ${campo("temperatura", "Temperatura (°C)", `inputmode="decimal" placeholder="opcional"`)}
      ${campo("antes", "Peso antes (kg)", `inputmode="decimal" placeholder="${peso ? n1(peso) : "70,0"}"`)}
      ${campo("despues", "Peso después (kg)", `inputmode="decimal" placeholder="${peso ? n1(peso - 0.8) : "69,2"}"`)}
    </div>
    <div>
      ${campo("bebido", "Bebiste (ml)", `inputmode="numeric" placeholder="0"`)}
      <div class="chips chips-mini sudor-chips">${[0, 250, 500, 750].map((ml) => `<button type="button" data-sudor="bebido" data-v="${ml}">${ml} ml</button>`).join("")}</div>
    </div>
    ${campo("orina", "Orina (ml, opcional)", `inputmode="numeric" placeholder="0"`)}
    <input type="hidden" name="intensidad" value="${esc(b.intensidad ?? "")}">
    <div><span class="sudor-etq">Intensidad (opcional)</span>
      <div class="chips chips-mini sudor-chips">${[["suave", "Suave"], ["media", "Media"], ["fuerte", "Fuerte"]].map(([v, t]) => `<button type="button" data-sudor="intensidad" data-v="${v}" class="${b.intensidad === v ? "activo" : ""}">${t}</button>`).join("")}</div></div>
    <div class="sudor-previa" aria-live="polite">${htmlPrevia(b)}</div>
    <p class="nota">La temperatura del reloj suele marcar unos grados más que el aire (le llega el calor de tu muñeca).</p>
    <button class="boton-principal" type="submit">Guardar test</button>
    <button class="boton-secundario" type="button" data-sudor="cancelar">Cancelar</button>
  </form>`;
}

// Lo que sale con los números que llevas escritos
function datosDe(b) {
  return { antes: num(b.antes), despues: num(b.despues), bebido: num(b.bebido) || 0, orina: num(b.orina) || 0, duracion: segundos(b.minutos) };
}
function htmlPrevia(b) {
  const d = datosDe(b);
  if (!(d.antes > 0 && d.despues > 0 && d.duracion > 0)) return `<p class="nota">Escribe la duración y los dos pesos y te enseño cuánto sudaste.</p>`;
  const c = S.calcularTest(d);
  if (!c.valido) return `<p class="sudor-mal">Estos números no cuadran (${c.tasa > 0 ? `saldrían ${n2(c.tasa)} L/h` : "no saldría sudor"}). Revisa los pesos y lo que bebiste.</p>`;
  const alto = c.perdidaPct > 2;
  return `<div class="sudor-cifras"><div><span>Sudor</span><b>${n2(c.tasa)} <small>L/h</small></b></div>
      <div><span>Peso perdido</span><b class="${alto ? "sudor-alto" : ""}">${n1(c.perdidaPct)} <small>%</small></b></div>
      <div><span>Repusiste</span><b>${c.repuesto} <small>%</small></b></div></div>
    <p class="nota">${c.perdidaPct < 0 ? "Pesas más que al empezar: bebiste más de lo que sudaste. La próxima vez puedes beber algo menos."
      : alto ? "Más del 2 % de tu peso: en sesiones así bebe algo más (a sorbos, cada 15–20 min)."
      : `Sudaste ${n1(c.sudado)} L en total.`}</p>`;
}

// =====================================================================
// Eventos (un solo "escuchador" por tipo en la caja de Nutrición)
// =====================================================================
export function activar(caja, repintar) {
  const formulario = () => caja.querySelector("[data-sudor-form]");
  // Guarda lo escrito y actualiza el resultado sin repintar (no se cierra el teclado)
  const refrescar = () => {
    const f = formulario();
    if (!f) return;
    est.borrador = Object.fromEntries(new FormData(f));
    f.querySelector(".sudor-previa").innerHTML = htmlPrevia(est.borrador);
  };
  const poner = (nombre, valor) => { const el = formulario()?.elements[nombre]; if (el) el.value = valor ?? ""; };

  caja.addEventListener("click", (e) => {
    const b = e.target.closest("[data-sudor]");
    if (!b || !caja.contains(b)) return;
    const v = b.dataset.v;
    switch (b.dataset.sudor) {
      case "nuevo":
        est.abierto = true; est.borrador = { fecha: D.hoy() };
        repintar();
        caja.querySelector("[data-sudor-form]")?.scrollIntoView({ block: "start", behavior: "smooth" });
        break;
      case "cancelar": est.abierto = false; est.borrador = {}; repintar(); break;
      case "act": {
        // Rellena deporte, día, duración y temperatura con los de esa actividad
        const a = almacen.buscar(v);
        if (!a) break;
        poner("actividadId", a.id); poner("deporte", a.deporte); poner("fecha", D.aTexto(new Date(a.inicio)));
        poner("minutos", Math.round(a.duracion / 60)); poner("temperatura", a.temperatura != null ? n1(a.temperatura) : "");
        b.parentElement.querySelectorAll(".sudor-act").forEach((x) => x.classList.toggle("activo", x === b));
        refrescar(); break;
      }
      case "bebido": poner("bebido", v); refrescar(); break;
      case "intensidad": {
        const ya = formulario()?.elements.intensidad.value === v;
        poner("intensidad", ya ? "" : v); // tocarla otra vez la quita
        b.parentElement.querySelectorAll("button").forEach((x) => x.classList.toggle("activo", !ya && x === b));
        refrescar(); break;
      }
      case "borrar":
        // Pide un segundo toque para no borrarlo por error
        if (b.dataset.seguro) { S.borrarTest(v); repintar(); }
        else { b.dataset.seguro = "1"; b.textContent = "Borrar"; b.classList.add("seguro"); }
        break;
      case "salado": S.guardarSalado(v === "si" ? true : v === "no" ? false : null); repintar(); break;
    }
  });

  caja.addEventListener("input", (e) => { if (e.target.closest("[data-sudor-form]")) refrescar(); });
  caja.addEventListener("change", (e) => {
    // Si cambias a mano el deporte, ya no es "esa" actividad de Garmin
    if (e.target.name === "deporte" && e.target.closest("[data-sudor-form]")) {
      const a = almacen.buscar(formulario().elements.actividadId.value);
      if (a && a.deporte !== e.target.value) { poner("actividadId", ""); formulario().querySelectorAll(".sudor-act").forEach((x) => x.classList.remove("activo")); }
    }
    if (e.target.closest("[data-sudor-form]")) refrescar();
  });

  caja.addEventListener("submit", (e) => {
    const f = e.target.closest("[data-sudor-form]");
    if (!f) return;
    e.preventDefault();
    const b = Object.fromEntries(new FormData(f));
    const d = datosDe(b);
    const t = d.duracion > 0 && d.antes > 0 && d.despues > 0 && S.guardarTest({
      ...d, fecha: b.fecha || D.hoy(), deporte: b.deporte, temperatura: num(b.temperatura),
      intensidad: b.intensidad || null, actividadId: b.actividadId || null,
    });
    if (!t) {
      f.querySelector(".sudor-previa").innerHTML = `<p class="sudor-mal">Faltan datos o no cuadran: revisa la duración y los dos pesos.</p>`;
      return;
    }
    est.abierto = false; est.borrador = {};
    repintar();
  });
}
