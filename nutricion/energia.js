// =====================================================================
// nutricion/energia.js — ENERGÍA DISPONIBLE (¿comes suficiente para lo
// que entrenas?)
// ---------------------------------------------------------------------
// Aquí solo se CALCULA (nada de pantalla). Lo dibuja energia-ui.js y lo
// usa también el semáforo de Entreno → Hoy (entreno/hoy.js).
//
// La idea (consenso del COI sobre RED-S):
//
//   energía disponible = (lo que comes − lo que gastas entrenando) ÷ masa magra
//                        (kcal)          (kcal, sin contar el reposo)   (kg)
//
// Es la energía que le queda a tu cuerpo para todo lo demás (hormonas,
// huesos, defensas, recuperarte...). En kcal por kg de masa magra y día:
//   ≥ 45      → óptima
//   30 – 45   → reducida (lo esperable si estás en déficit para perder grasa)
//   < 30      → baja: si dura, el cuerpo empieza a "recortar" (riesgo de RED-S)
//
// Es difícil de medir bien fuera de un laboratorio, así que lo usamos como
// AVISO DE TENDENCIA (media de 7 días), nunca como diagnóstico.
//
// De dónde sale cada dato:
//   - lo que comes → tu diario de Nutrición (datos.js)
//   - lo que gastas entrenando → las actividades de Garmin (almacen.js),
//     quitando lo que habrías gastado igualmente en reposo en ese rato
//   - masa magra → la báscula (o peso × (1 − % grasa), o una estimación)
//   - señales de apoyo → tu peso y lo que sabe el reloj (salud.js)
// =====================================================================
import * as D from "./datos.js";
import * as almacen from "../entreno/almacen.js";
import * as salud from "../entreno/salud.js";

// Los límites de las zonas (kcal por kg de masa magra al día)
export const LIMITE_BAJA = 30;
export const LIMITE_OPTIMA = 45;
const MIN_DIAS = 4;        // días bien anotados que hacen falta para dar un número
const KCAL_DIA_COMPLETO = 800; // con menos, el día está "a medias" (la misma regla que la revisión semanal)

const media = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

// ¿En qué zona cae un valor? (devuelve un id, un nombre y su color)
export function zona(ea) {
  if (ea == null) return null;
  if (ea < LIMITE_BAJA) return { id: "baja", nombre: "Baja", color: "var(--c-pulso, #e5383b)" };
  if (ea < LIMITE_OPTIMA) return { id: "reducida", nombre: "Reducida", color: "var(--sem-ambar, #f5b942)" };
  return { id: "optima", nombre: "Óptima", color: "var(--acento)" };
}

// ---------------------------------------------------------------------
// Masa magra (todo lo que no es grasa: músculo, huesos, órganos, agua)
// Devuelve { kg, peso, fuente, grasa } o null si no hay forma de saberla.
//   fuente: "bascula"  → el dato de masa magra que manda la báscula
//           "grasa"    → peso × (1 − % grasa)
//           "estimada" → fórmula de Boer (con tu peso y altura), sin % de grasa
// ---------------------------------------------------------------------
export function masaMagra(hasta = D.hoy()) {
  const ps = D.pesos();
  const fechas = Object.keys(ps).filter((f) => f <= hasta).sort().reverse(); // de la más nueva a la más vieja
  const fPeso = fechas.find((f) => ps[f].kg);
  const p = D.perfil();
  const peso = fPeso ? ps[fPeso].kg : p.peso;
  if (!peso) return null;
  // 1. La báscula: solo si es de las últimas 2 semanas y tiene sentido
  //    (entre el 60 % y el 98 % del peso; si no, seguramente es otra medida, como el músculo)
  const fMagra = fechas.find((f) => ps[f].magra);
  if (fMagra && (!fPeso || fMagra >= D.sumarDias(fPeso, -14))) {
    const m = ps[fMagra].magra, pesoDeEseDia = ps[fMagra].kg || peso;
    if (m >= pesoDeEseDia * 0.6 && m < pesoDeEseDia * 0.98) return { kg: m, peso: pesoDeEseDia, fuente: "bascula", grasa: ps[fMagra].grasa || null };
  }
  // 2. Peso × (1 − % de grasa)
  const fGrasa = fechas.find((f) => ps[f].grasa);
  const grasa = fGrasa ? ps[fGrasa].grasa : p.grasa;
  if (grasa) return { kg: peso * (1 - grasa / 100), peso, fuente: "grasa", grasa };
  // 3. Sin % de grasa: fórmula de Boer (solo necesita peso, altura y sexo)
  if (!p.altura) return null;
  const kg = p.sexo === "m" ? 0.252 * peso + 0.473 * p.altura - 48.3 : 0.407 * peso + 0.267 * p.altura - 19.2;
  return { kg, peso, fuente: "estimada", grasa: null };
}

// ---------------------------------------------------------------------
// Lo que gastas entrenando cada día, en NETO: las calorías de cada
// actividad (Garmin cuenta TODO lo gastado en ese rato) menos lo que
// habrías gastado igualmente sentado (tu basal repartido por horas).
// Devuelve { "2026-12-10": 640, ... }
// ---------------------------------------------------------------------
function ejercicioPorDia(desde, hasta, basalDia) {
  const porDia = {};
  for (const a of almacen.listar()) {
    if (!a.calorias || !a.inicio) continue;
    const f = D.aTexto(new Date(a.inicio));
    if (f < desde || f > hasta) continue;
    const reposo = (basalDia * (a.duracion || 0)) / 86400; // 86400 s = 1 día
    porDia[f] = (porDia[f] || 0) + Math.max(0, a.calorias - reposo);
  }
  return porDia;
}

// ---------------------------------------------------------------------
// Señales que suelen acompañar a comer poco para lo que entrenas.
// Cada una solo aparece si hay datos. alerta = true si apunta en esa dirección.
// ---------------------------------------------------------------------
// Tu peso: media de estos 7 días frente a la de los 7 anteriores
function tendenciaPeso(hasta) {
  const ps = D.pesos();
  const ventana = (fin) => {
    const v = [];
    for (let i = 0; i < 7; i++) { const m = ps[D.sumarDias(fin, -i)]; if (m?.kg) v.push(m.kg); }
    return v;
  };
  const ahora = ventana(hasta), antes = ventana(D.sumarDias(hasta, -7));
  if (ahora.length < 2 || antes.length < 2) return null; // con una sola pesada por semana no nos fiamos
  const mA = media(ahora), mB = media(antes);
  const pctSemana = ((mA - mB) / mB) * 100;
  return { ahora: mA, antes: mB, pctSemana, bajaRapida: pctSemana < -1 };
}

// Lo que sabe el reloj: la semana frente a las 4 anteriores
function senalesReloj(desde, hasta) {
  const dias = salud.enCache();
  const semana = dias.filter((d) => d.fecha >= desde && d.fecha <= hasta);
  const antes = dias.filter((d) => d.fecha < desde && d.fecha >= D.sumarDias(desde, -28));
  const r = [];
  // VFC nocturna: más de un 7 % por debajo de tu normal
  const vfc = semana.map((d) => d.vfc?.noche).filter(Boolean), vfcNormal = antes.map((d) => d.vfc?.noche).filter(Boolean);
  if (vfc.length >= 3 && vfcNormal.length >= 7) {
    const m = media(vfc), n = media(vfcNormal);
    r.push({ id: "vfc", nombre: "VFC nocturna", valor: `${Math.round(m)} ms`, sub: `tu normal ${Math.round(n)}`, alerta: m < n * 0.93,
      texto: m < n * 0.93 ? "por debajo de lo normal" : "normal" });
  }
  // Pulso en reposo: 3 ppm o más por encima de tu normal (solo días con el reloj puesto)
  const fc = semana.filter(salud.fiable).map((d) => d.fcReposo).filter(Boolean), fcNormal = antes.filter(salud.fiable).map((d) => d.fcReposo).filter(Boolean);
  if (fc.length >= 3 && fcNormal.length >= 7) {
    const m = media(fc), n = media(fcNormal);
    r.push({ id: "fc", nombre: "Pulso en reposo", valor: `${Math.round(m)} ppm`, sub: `tu normal ${Math.round(n)}`, alerta: m - n >= 3,
      texto: m - n >= 3 ? "más alto de lo normal" : "normal" });
  }
  // Sueño: menos de 7 h de media
  const sueno = semana.map((d) => d.sueno?.total).filter(Boolean).map((s) => s / 3600);
  if (sueno.length >= 3) {
    const m = media(sueno);
    r.push({ id: "sueno", nombre: "Sueño", valor: `${m.toLocaleString("es-ES", { maximumFractionDigits: 1 })} h`, sub: "media de la semana", alerta: m < 7,
      texto: m < 7 ? "duermes poco" : "suficiente" });
  }
  return r;
}

// ---------------------------------------------------------------------
// LO PRINCIPAL: la energía disponible de los últimos "dias" días hasta "hasta"
// (por defecto, la semana que acaba AYER: hoy aún no has terminado de comer)
// ---------------------------------------------------------------------
export function energiaDisponible(hasta = D.sumarDias(D.hoy(), -1), dias = 7) {
  const desde = D.sumarDias(hasta, -(dias - 1));
  const p = D.perfil();
  const magra = masaMagra(hasta);
  // El basal: el mismo cálculo que tu objetivo; si falta la edad, Katch-McArdle con la masa magra
  const basal = D.basal(p) || (magra ? Math.round(370 + 21.6 * magra.kg) : 0);
  const ejercicio = ejercicioPorDia(desde, hasta, basal);
  const diario = D.diario();

  const lista = [];
  for (let i = 0; i < dias; i++) {
    const f = D.sumarDias(desde, i);
    const comido = D.totales(diario[f] || []).kcal;
    const ej = Math.round(ejercicio[f] || 0);
    const anotado = comido >= KCAL_DIA_COMPLETO;
    lista.push({ fecha: f, comido, ejercicio: ej, anotado, ea: anotado && magra ? (comido - ej) / magra.kg : null });
  }
  const buenos = lista.filter((d) => d.anotado);

  const r = { desde, hasta, dias: lista, anotados: buenos.length, magra, basal,
    peso: tendenciaPeso(hasta), senales: senalesReloj(desde, hasta) };

  const faltan = [];
  if (buenos.length < MIN_DIAS) faltan.push(`anotar la comida completa al menos ${MIN_DIAS} de los últimos ${dias} días (llevas ${buenos.length})`);
  if (!magra) faltan.push("tu peso y tu altura (en Nutrición → Objetivo), o pesarte con la báscula");
  if (faltan.length) return { ...r, suficiente: false, faltan };

  const comidoMedio = media(buenos.map((d) => d.comido));
  const ejercicioMedio = media(buenos.map((d) => d.ejercicio));
  const m = media(buenos.map((d) => d.ea));
  return { ...r, suficiente: true, faltan, comidoMedio, ejercicioMedio, media: m, zona: zona(m) };
}
