// =====================================================================
// nutricion/sudor.js — tu "test de sudor" y cuánto beber al entrenar
// ---------------------------------------------------------------------
// La forma más sencilla (y bastante exacta) de saber cuánto sudas es
// pesarte antes y después de entrenar:
//
//   sudor (L/h) = (peso antes − peso después + lo que bebiste − orina) / horas
//
// (1 kg de peso perdido ≈ 1 litro de sudor). Cada persona suda muy
// distinto (de 0,5 a más de 2 L/h) y cambia con el calor y la intensidad,
// así que lo mejor es medirlo TÚ en tus deportes.
//
// Se guarda en localStorage (y se sincroniza con Supabase, ver sincronizar.js):
//   "mi-horario:nutricion-sudor" → {
//     tests: [ { id, fecha, deporte, duracion (s), antes (kg), despues (kg),
//                bebido (ml), orina (ml), temperatura (°C o null),
//                intensidad?, actividadId?, tasa (L/h), perdidaPct } ],
//     salado: true | false | null   ← ¿te quedan marcas blancas de sal?
//   }
//
// Este archivo no pinta nada (eso va en sudor-ui.js): solo guarda y calcula,
// para que también lo pueda usar el plan del día de Entreno.
// =====================================================================
const CLAVE = "mi-horario:nutricion-sudor";
const leer = () => { try { return { tests: [], salado: null, ...JSON.parse(localStorage.getItem(CLAVE)) }; } catch { return { tests: [], salado: null }; } };
const escribir = (v) => localStorage.setItem(CLAVE, JSON.stringify(v));

// Cuánto suda cada deporte comparado con correr (a igual duración, valores
// típicos): en bici el aire refresca y se va algo más suave; nadando se suda
// bastante menos. Solo se usa si no tienes tests de ese deporte.
const FACTOR = { correr: 1, bici: 0.85, nadar: 0.5, gimnasio: 0.6, andar: 0.6, raqueta: 0.9, escalada: 0.5, nieve: 0.6, agua: 0.7, otro: 0.8 };
const factor = (d) => FACTOR[d] ?? FACTOR.otro;

// ----- Guardar y leer -----
export const tests = () => leer().tests.slice().sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id));
export const ultimoTest = () => tests()[0] || null;
export const salado = () => leer().salado ?? null;
export function guardarSalado(v) { const d = leer(); d.salado = v; escribir(d); }

// Guarda un test nuevo. Calcula tú mismo la tasa y el % perdido.
// Devuelve el test guardado (o null si los datos no tienen sentido).
export function guardarTest(t) {
  const c = calcularTest(t);
  if (!c.valido) return null;
  const test = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    fecha: t.fecha, deporte: t.deporte, duracion: Math.round(t.duracion),
    antes: t.antes, despues: t.despues, bebido: t.bebido || 0, orina: t.orina || 0,
    temperatura: t.temperatura ?? null,
    ...(t.intensidad ? { intensidad: t.intensidad } : {}),
    ...(t.actividadId ? { actividadId: t.actividadId } : {}),
    tasa: c.tasa, perdidaPct: c.perdidaPct,
  };
  const d = leer();
  d.tests.push(test);
  escribir(d);
  return test;
}
export function borrarTest(id) { const d = leer(); d.tests = d.tests.filter((t) => t.id !== id); escribir(d); }

// ----- Cálculos (funciones "puras": no leen ni guardan nada) -----

// Las cuentas de un test. Pesos en kg, bebido y orina en ml, duracion en s.
//   tasa       → litros de sudor por hora
//   perdidaPct → % de tu peso que perdiste (lo ideal: menos del 2 %)
//   sudado     → litros sudados en total
//   repuesto   → % de lo sudado que repusiste bebiendo
export function calcularTest({ antes, despues, bebido = 0, orina = 0, duracion }) {
  const horas = duracion / 3600;
  if (!(antes > 0 && despues > 0 && horas > 0)) return { valido: false };
  const sudado = antes - despues + (bebido || 0) / 1000 - (orina || 0) / 1000; // litros
  const tasa = Math.round((sudado / horas) * 100) / 100;
  const perdidaPct = Math.round(((antes - despues) / antes) * 1000) / 10;
  // Más de 4 L/h o un cambio de más de 6 kg casi seguro es un error al escribir
  const valido = sudado > 0 && tasa <= 4 && Math.abs(antes - despues) < 6;
  return { valido, tasa, perdidaPct, sudado: Math.round(sudado * 100) / 100, repuesto: sudado > 0 ? Math.round(((bebido || 0) / 1000 / sudado) * 100) : 0 };
}

// Lo que sudas de media en cada deporte: [{ deporte, tasa, n }]
export function resumenPorDeporte(lista = tests()) {
  const grupos = {};
  for (const t of lista) (grupos[t.deporte] ||= []).push(t.tasa);
  return Object.entries(grupos)
    .map(([deporte, ts]) => ({ deporte, tasa: Math.round((ts.reduce((s, x) => s + x, 0) / ts.length) * 100) / 100, n: ts.length }))
    .sort((a, b) => b.n - a.n);
}

// Media de las tasas dando más peso a los tests con una temperatura
// parecida a la de hoy (a 5 °C de diferencia cuentan la mitad, a 10 °C un 20 %).
// "escala" sirve para pasar la tasa de un deporte a otro.
// Nadando, el reloj mide la temperatura del AGUA: no se compara con la del aire.
function mediaPonderada(lista, deporte, temperatura, escala = () => 1) {
  let suma = 0, pesos = 0;
  for (const t of lista) {
    const tt = (t.deporte === "nadar") === (deporte === "nadar") ? t.temperatura : null;
    let w = 1;
    if (temperatura != null) w = tt == null ? 0.5 : 1 / (1 + ((tt - temperatura) / 5) ** 2);
    suma += w * t.tasa * escala(t); pesos += w;
  }
  return pesos ? suma / pesos : null;
}
const a50 = (x) => Math.round(x / 50) * 50;

// La recomendación, a partir de unos tests y de si eres "salado" (pura).
export function recomendarCon(lista, esSalado, deporte, horas, temperatura = null) {
  if (!(horas >= 0.75)) return null; // menos de 45 min: bebe si tienes sed y listo
  const validos = lista.filter((t) => t.tasa > 0);
  const mismos = validos.filter((t) => t.deporte === deporte);
  let tasa, fuente;
  if (mismos.length) { tasa = mediaPonderada(mismos, deporte, temperatura); fuente = "tus tests"; }
  else if (validos.length) { tasa = mediaPonderada(validos, deporte, temperatura, (t) => factor(deporte) / factor(t.deporte)); fuente = "estimación"; }
  else { tasa = null; fuente = "estimación"; }

  // Beber entre el 60 y el 80 % de lo que sudas (usamos el 70 %): así no
  // pierdes más del ~2 % del peso y no acabas pesando más que al empezar.
  // Más de 1 L/h el estómago no lo vacía bien; menos de 250 no merece la pena contar.
  let mlHora = tasa == null ? (deporte === "nadar" ? 300 : 500) : a50(tasa * 1000 * 0.7);
  mlHora = Math.min(1000, Math.max(250, mlHora));

  // Sodio: en sesiones de menos de 1 h basta con agua. Si sudas mucha sal
  // (marcas blancas) o la sesión es larga o hace calor, hace falta más.
  // (en natación la temperatura es la del agua: ahí no cuenta como "calor")
  const largo = horas > 2 || (deporte !== "nadar" && temperatura != null && temperatura >= 25);
  const sodioMgHora = horas < 1 ? 0 : esSalado ? (largo ? 800 : 500) : (largo ? 500 : 300);
  const despuesPorKg = largo || esSalado ? 1.5 : 1.25;

  const cada15 = Math.round(mlHora / 4 / 25) * 25;
  const texto = `Bebe unos ${mlHora} ml por hora (≈${cada15} ml cada 15 min)` +
    (sodioMgHora ? ` con ${sodioMgHora} mg de sodio por hora.` : `; con agua basta.`);
  return { mlHora, sodioMgHora, texto, fuente, despuesPorKg, tasa: tasa == null ? null : Math.round(tasa * 100) / 100, nTests: mismos.length };
}

// Cuánto beber (y cuánta sal) en una sesión de "horas" de ese deporte.
//   deporte     → "correr", "bici", "nadar", "gimnasio"... (como en entreno/fit.js)
//   horas       → duración prevista (1.5 = hora y media)
//   temperatura → °C previstos, si los sabes (los tests con un calor parecido cuentan más)
// Devuelve null si la sesión dura menos de 45 min; si no:
//   { mlHora, sodioMgHora, texto, fuente: "tus tests" | "estimación", despuesPorKg, tasa, nTests }
export function recomendacionBebida(deporte, horas, temperatura = null) {
  const d = leer();
  return recomendarCon(d.tests, d.salado === true, deporte, horas, temperatura);
}
