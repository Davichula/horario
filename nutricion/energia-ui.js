// =====================================================================
// nutricion/energia-ui.js — la tarjeta "Energía disponible" de
// Nutrición → Semana
// ---------------------------------------------------------------------
// Solo DIBUJA (devuelve el HTML de la tarjeta). Los cálculos están en
// energia.js. No necesita botones: lo que se despliega va en <details>.
// =====================================================================
import * as D from "./datos.js";
import { energiaDisponible, zona, LIMITE_BAJA, LIMITE_OPTIMA } from "./energia.js";

const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const n0 = (x) => Math.round(x).toLocaleString("es-ES");
const n1 = (x) => (Math.round(x * 10) / 10).toLocaleString("es-ES", { maximumFractionDigits: 1 });
const fechaCorta = (f) => new Date(f + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "short" });
const diaCorto = (f) => new Date(f + "T12:00:00").toLocaleDateString("es-ES", { weekday: "narrow" }).toUpperCase();

const ESCALA = 60; // la barra de zonas va de 0 a 60 kcal/kg
const AVISO = `<em class="etq ea-aviso">aviso, no diagnóstico</em>`;

// lun = el lunes de la semana que estás mirando en Semana.
// Usamos los 7 días que acaban el domingo de esa semana, o AYER si la semana
// aún no ha terminado (hoy todavía no has acabado de comer).
export function htmlEnergia(lun = D.hoy()) {
  const ayer = D.sumarDias(D.hoy(), -1);
  const fin = D.sumarDias(lun, 6) < ayer ? D.sumarDias(lun, 6) : ayer;
  const r = energiaDisponible(fin, 7);
  const periodo = `${fechaCorta(r.desde)} – ${fechaCorta(r.hasta)}`;

  if (!r.suficiente) {
    return `<section class="tarjeta-entreno ea"><h2>Energía disponible ${AVISO}</h2>
      <p class="nota">Mira si comes lo suficiente para lo que entrenas (${esc(periodo)}). Para calcularla falta:</p>
      <ul class="ea-faltan">${r.faltan.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      <p class="nota">Las calorías de entreno salen solas de Garmin.</p></section>`;
  }

  const z = r.zona;
  const pos = Math.max(0, Math.min(ESCALA, r.media)) / ESCALA * 100;
  const bajaRapida = r.peso?.bajaRapida;

  // El veredicto, en una frase
  let veredicto;
  if (z.id === "optima") veredicto = "Comes suficiente para lo que entrenas. Así el cuerpo tiene energía para recuperarse y adaptarse.";
  else if (z.id === "reducida") veredicto = bajaRapida
    ? "Energía algo justa y estás bajando peso deprisa (más de un 1 % por semana): sube un poco lo que comes los días de entreno."
    : "Energía algo justa: es lo normal si estás en déficit para perder grasa, pero no conviene bajar más.";
  else veredicto = "Llevas días comiendo poco para lo que entrenas. Come más los días de entreno, sobre todo carbohidratos antes y después.";

  // Las señales que suelen acompañar (primero las que avisan)
  const senales = [...r.senales];
  if (r.peso) senales.unshift({ id: "peso", nombre: "Peso", valor: `${r.peso.pctSemana > 0 ? "+" : ""}${n1(r.peso.pctSemana)} % por semana`,
    sub: `${n1(r.peso.antes)} → ${n1(r.peso.ahora)} kg (media 7 días)`, alerta: r.peso.bajaRapida });
  senales.sort((a, b) => b.alerta - a.alerta);
  const conAlerta = senales.filter((s) => s.alerta).length;

  // Cada día: una barrita con su valor (los días a medias, en gris)
  const dias = r.dias.map((d) => {
    const zd = zona(d.ea);
    const alto = d.ea == null ? 4 : Math.max(6, Math.min(ESCALA, d.ea) / ESCALA * 75); // el 25 % de arriba es para el número
    const etiqueta = d.ea == null ? "a medias" : `${n0(d.ea)} kcal/kg`;
    return `<div class="ea-dia" aria-label="${esc(d.fecha)}: ${etiqueta}">
      <span class="ea-dia-barra"><b style="color:${zd ? zd.color : "var(--suave)"}">${d.ea == null ? "—" : n0(d.ea)}</b><i style="height:${alto}%;background:${zd ? zd.color : "var(--elevado)"}"></i></span><span>${diaCorto(d.fecha)}</span></div>`;
  }).join("");

  const m = r.magra;
  const textoMagra = m.fuente === "bascula" ? `${n1(m.kg)} kg, el dato de tu báscula`
    : m.fuente === "grasa" ? `${n1(m.peso)} kg × (1 − ${n1(m.grasa)} % de grasa) = ${n1(m.kg)} kg`
    : `${n1(m.kg)} kg, <b>estimada</b> con tu peso y altura (fórmula de Boer) porque no hay % de grasa de la báscula`;

  return `<section class="tarjeta-entreno ea"><h2>Energía disponible ${AVISO}</h2>
    <div class="ea-cifra"><b style="color:${z.color}">${n0(r.media)}</b><span>kcal por kg de masa magra al día<br>media de ${r.anotados} días · ${esc(periodo)}</span></div>
    <div class="ea-zonas" role="img" aria-label="Zona ${z.nombre}: ${n0(r.media)} de ${ESCALA}">
      <i style="width:${LIMITE_BAJA / ESCALA * 100}%;background:var(--c-pulso, #e5383b)"></i><i style="width:${(LIMITE_OPTIMA - LIMITE_BAJA) / ESCALA * 100}%;background:var(--sem-ambar, #f5b942)"></i><i style="flex:1;background:var(--acento)"></i>
      <span class="ea-marca" style="left:${pos.toFixed(1)}%"></span></div>
    <div class="ea-zonas-eje"><span style="left:${LIMITE_BAJA / ESCALA * 100}%">${LIMITE_BAJA}</span><span style="left:${LIMITE_OPTIMA / ESCALA * 100}%">${LIMITE_OPTIMA}</span></div>
    <p class="ea-veredicto"><b style="color:${z.color}">${z.nombre}.</b> ${esc(veredicto)}</p>
    <div class="ea-dias" role="img" aria-label="Energía disponible de cada día">${dias}</div>
    ${senales.length ? `<div class="ea-senales"><div class="nutri-etq">Señales que suelen acompañar${conAlerta ? ` · ${conAlerta} de ${senales.length} avisan` : ""}</div>
      ${senales.map((s) => `<div class="hoy-factor"><span class="hoy-punto" style="--c:${s.alerta ? "var(--sem-ambar, #f5b942)" : "var(--acento)"}"></span><span class="hoy-fn">${esc(s.nombre)}</span>
        <span class="hoy-fv">${esc(s.valor)}${s.sub ? `<br>${esc(s.sub)}` : ""}</span></div>`).join("")}</div>` : ""}
    <details class="explica"><summary>¿Qué es esto?</summary>
      <p>Es la energía que le queda a tu cuerpo para todo lo demás (hormonas, huesos, defensas, recuperarte) después de pagar el entreno:</p>
      <p class="ea-formula">(lo que comes − lo que gastas entrenando) ÷ masa magra<br>
        (${n0(r.comidoMedio)} − ${n0(r.ejercicioMedio)} kcal) ÷ ${n1(m.kg)} kg = <b>${n0(r.media)}</b> kcal/kg</p>
      <p><b>Lo que comes:</b> la media de tus días bien anotados (los de menos de 800 kcal cuentan como a medias y no entran).</p>
      <p><b>Lo que gastas entrenando:</b> las calorías de cada actividad de Garmin menos lo que habrías gastado igualmente en reposo en ese rato (tu basal: ${n0(r.basal)} kcal al día).</p>
      <p><b>Masa magra:</b> ${textoMagra}.</p>
      <p><b>Las zonas</b> (consenso del Comité Olímpico Internacional): 45 o más es lo óptimo; entre 30 y 45 está reducida; por debajo de 30 el cuerpo empieza a recortar (hormonas, huesos, defensas, rendimiento). Es lo que se llama RED-S, y los ciclistas y triatletas son de los grupos con más riesgo.</p>
      <p><b>Tómalo como tendencia, no como un número exacto:</b> Garmin suele pasarse con las calorías (así que la real puede ser algo más alta) y el % de grasa de la báscula tiene un error de ±3–5 %.</p>
      <p><b>Qué hacer:</b> si estás en un déficit buscado para perder grasa, entre 30 y 45 es normal. Si pasas semanas por debajo de 30, come más los días de entreno. Y si además notas cansancio que no se va, lesiones o catarros frecuentes, peor rendimiento o poco apetito sexual, coméntalo con un médico del deporte o un dietista-nutricionista.</p>
    </details></section>`;
}
