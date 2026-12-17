# Mi horario

Web personal que empezó siendo mi horario de la escuela de ingeniería (filtrado a mis asignaturas y grupos) y ahora tiene tres pestañas abajo:

- **Horario**: clases, entregas de Moodle, mis cosas, tareas, hábitos, plan de estudio y notas.
- **Entreno**: mis actividades del Garmin, forma física, salud y entrenamientos para el reloj.
- **Nutrición**: lo que como, mi peso y mi objetivo de calorías y macros.

Se puede instalar en el móvil como si fuera una app y abre sin internet. Si inicio sesión, todo se sincroniza entre dispositivos con Supabase.

## Qué hay en cada archivo

### La base

| Archivo | Para qué sirve |
|---|---|
| `index.html` | El esqueleto de la página: qué elementos hay en pantalla. |
| `styles.css` | Cómo se ve: colores, tamaños, versión móvil y modo oscuro. |
| `app.js` | El programa principal: lee el calendario, filtra mis clases y las dibuja. |
| `config.js` | **Mis datos**: asignaturas, grupo de prácticas, colores y categorías de mis cosas. Es el archivo que más se toca. |
| `secciones.js` | Las pestañas de abajo (Horario, Entreno, Nutrición). Para añadir una sección nueva se añade una línea aquí. |
| `sincronizar.js` | Inicio de sesión y copia de mis cosas en Supabase, para tenerlas iguales en todos los dispositivos. |
| `instalable.js`, `instalable.css`, `sw.js` | Lo que hace que se comporte como una app: abrir sin conexión, recargarse sola si hay versión nueva y explicar en el iPhone cómo añadirla a la pantalla de inicio. |
| `manifest.json`, `icono*` | Nombre e icono para "instalarla" en el móvil. |
| `privacidad.html` | Política de privacidad (en español e inglés). Garmin la pide para dar acceso a su API. |
| `vendor/` | Librerías copiadas tal cual: la de Supabase y `barcode-detector` (leer códigos de barras con la cámara; ZXing-C++ en WebAssembly, licencias MIT y Apache 2.0 en su carpeta). |

### Horario

| Archivo | Para qué sirve |
|---|---|
| `calendario.ics` | El calendario completo que exporta la escuela. |
| `moodle.js` | Lee mis entregas de Moodle y quita las de otros grupos de prácticas. |
| `moodle.ics` | Mi calendario de Moodle. Lo descarga solo el robot de GitHub. |
| `personal.js` | Guarda y lee mis cosas personales (estudio, entreno, comida...). |
| `tareas.js` | Tareas sin hora y hábitos diarios. |
| `resumen.js` | El resumen del día que aparece al abrir la web por primera vez cada día. |
| `semana.js` | El resumen de la semana (entreno, comida y peso) que sale domingo y lunes dentro del resumen del día. |
| `estudio.js` | El plan de estudio: busca huecos libres antes de un examen y propone bloques de repaso. |
| `estadisticas.js` | Estadísticas de horas por semana y calculadora de notas. |
| `avisos.js` | Notificaciones en el móvil (clases, exámenes, entregas, tareas...). |
| `hoy-linea.js` | La línea de arriba del Horario con el semáforo de hoy (entreno y comida). |
| `.github/workflows/moodle.yml` | El "robot" de GitHub que baja `moodle.ics` dos veces al día. |

### Entreno (`entreno/`)

| Archivo | Para qué sirve |
|---|---|
| `entreno.js`, `entreno.css` | La sección y sus apartados: Hoy, Resumen, Forma, Salud, Deportes, Actividades y Planes. |
| `fit.js` | Lee los archivos `.fit` del Garmin con el lector oficial de Garmin (FIT SDK). |
| `almacen.js` | Guarda las actividades: el resumen en localStorage y el detalle en IndexedDB y Supabase. |
| `garmin.js` | Recoge las actividades que la función `garmin` de Supabase ha traído solas. |
| `salud.js` | Datos de salud diarios del Garmin (pulso en reposo, sueño, VFC, Body Battery...). |
| `analisis.js` | Los cálculos: carga (TSS), forma, cansancio, zonas, récords... |
| `hoy.js` | El plan del día y el semáforo de recuperación (verde / ámbar / rojo). Lo usan también Nutrición y Horario. |
| `panel.js` | Dibuja Resumen, Forma, Salud y Deportes. |
| `graficas.js`, `series.js` | Gráficas (hechas a mano con SVG) y mapa. |
| `entrenos.js` | Diseñar entrenamientos y mandarlos al reloj (archivo `.fit` o vía Intervals.icu). |
| `vendor/leaflet` | La librería del mapa (Leaflet, licencia BSD). |

### Nutrición (`nutricion/`)

| Archivo | Para qué sirve |
|---|---|
| `nutricion.js`, `nutricion.css` | La sección, con tres subpestañas: Hoy, Progreso y Objetivo. |
| `datos.js` | Guarda perfil, diario, alimentos propios, pesos y comidas guardadas, y calcula el objetivo. |
| `alimentos.js` | Más de 300 alimentos básicos con sus valores por 100 g (tablas BEDCA / USDA). |
| `buscador.js` | La búsqueda "inteligente": entiende tildes, plurales, erratas y sinónimos. |
| `openfoodfacts.js` | Productos de supermercado por código de barras o por nombre (Open Food Facts). |
| `sudor.js`, `sudor-ui.js` | El test de sudor y la recomendación de bebida y sal para cada sesión. |
| `energia.js`, `energia-ui.js` | La energía disponible de la semana (comida menos entreno, por kg de masa magra) y su aviso. |

### Supabase (`supabase/`)

| Archivo | Para qué sirve |
|---|---|
| `avisos.sql`, `functions/avisos` | Mandar las notificaciones aunque la app esté cerrada. |
| `garmin.sql`, `functions/garmin` | Traer solas las actividades y la salud del Garmin. |
| `intervals.sql`, `functions/intervals` | Mandar entrenamientos al calendario de Garmin Connect a través de Intervals.icu. |
| `peso.sql`, `functions/peso` | Recibir el peso de la báscula con un Atajo del iPhone. |

## Cómo probarlo en mi ordenador

Abrir una terminal en esta carpeta y ejecutar `python -m http.server`, luego abrir http://localhost:8000 en el navegador.

## Horario

### Cómo actualizar el calendario

Si la escuela cambia el horario, descarga el nuevo `.ics`, renómbralo a `calendario.ics` y sustituye el antiguo. Si cambio de asignaturas o de grupo de prácticas, se cambia en `config.js`.

### Mis cosas personales

Se añaden con el botón **＋** (o tocando un hueco de la semana). El tipo y el icono se eligen solos según el título ("Dentista" → 🦷 Salud); las palabras que reconoce están en `config.js`, en `CATEGORIAS`. Se guardan en el navegador y, si he iniciado sesión, también en Supabase. Desde el panel lateral puedo **exportar** una copia (.json) e **importarla** en otro dispositivo.

### Tareas y hábitos

En el panel de la izquierda: **tareas** sin hora (con fecha y asignatura opcionales) y **hábitos** que quiero hacer cada día. Las de hoy también salen arriba en la vista de día.

### Resumen del día y de la semana

La primera vez que abro la web cada día aparece una hoja con lo que tengo hoy, las tareas (y las atrasadas), los hábitos para marcar y lo importante de los próximos 14 días. El domingo y el lunes incluye además el resumen de la semana: entreno, comida y peso. Se vuelve a abrir con el botón 📋 de arriba y se puede desactivar.

### Plan de estudio, estadísticas y notas

En el panel lateral:

- **📚 Plan de estudio**: le digo cuántas horas quiero repasar para un examen y propone bloques en los huecos libres de los días anteriores. Si me gustan, los añade como cosas personales normales.
- **📊 Estadísticas**: horas de clase por asignatura y horas de mis cosas por categoría, con la evolución de las últimas 8 semanas.
- **🎯 Mis notas**: apunto las partes de la evaluación de cada asignatura (peso y nota) y calcula la media y lo que me falta para aprobar.

### Entregas de Moodle (automáticas)

Las entregas, cuestionarios y plazos de Moodle salen en el horario con borde discontinuo, y en el panel lateral en **Próximas entregas**. Las de otros grupos de prácticas (por ejemplo `CD2_ses4` cuando yo soy del 13) se quitan solas usando los grupos de `config.js`.

Para que se actualicen solas, una vez:

1. En Moodle: **Calendario → Exportar calendario**. Elige *Todos los eventos* y *Eventos recientes y próximos* (o el periodo más largo que deje) y pulsa **Obtener URL del calendario**. Copia el enlace.
2. En GitHub: **Settings → Secrets and variables → Actions → New repository secret**. Nombre `MOODLE_ICS_URL`, valor el enlace. Guardar.
3. En la pestaña **Actions → Actualizar entregas de Moodle → Run workflow** para probarlo la primera vez.

Después el robot lo baja solo a las 5:00 y a las 17:00 (hora UTC) y guarda los cambios con un commit "Actualizar entregas de Moodle".

El enlace es privado (quien lo tenga puede ver tu calendario de Moodle, pero no entrar en tu cuenta), por eso va como secreto y nunca en el código.

### Avisos en el móvil

En el panel lateral, **🔔 Activar avisos aquí**. La web calcula qué avisos tocan (clases, exámenes, entregas, mis cosas y tareas) y la función `avisos` de Supabase los manda cada minuto, aunque la app esté cerrada. En el iPhone solo funciona con la app añadida a la pantalla de inicio (iOS 16.4 o más nuevo) y hay que abrirla de vez en cuando para que la lista de avisos se renueve.

## Sincronización entre dispositivos

Todo se guarda primero en el navegador (localStorage). Si inicio sesión con mi email y contraseña, cada cambio se sube también a la tabla `datos` de Supabase y, al abrir la app en otro dispositivo, se descarga; si dos dispositivos cambian lo mismo, gana lo más reciente. Qué se sincroniza está en la lista `CLAVES` de `sincronizar.js`.

La dirección del proyecto y la clave pública (`anon`) de Supabase están al principio de `sincronizar.js`. Esa clave está pensada para ir dentro de la web: no es secreta. Si se dejan vacías, la app funciona igual pero solo en ese dispositivo.

La app solo deja **entrar**, no crear cuentas: el registro está cerrado en Supabase (Authentication → Sign In / Providers → *Allow new users to sign up* desactivado). Para crear una cuenta nueva: Authentication → Users → **Add user**.

## Entreno (actividades del Garmin)

Apartados: **Hoy** (semáforo de recuperación), **Resumen**, **Forma** (forma física, cansancio, frescura y riesgo de lesión), **Salud**, **Deportes** (una página por deporte, con récords), **Actividades** y **Planes**.

### Subir actividades a mano

En **Actividades**, el botón **⬆ Subir** acepta archivos `.fit` o el `.zip` que da Garmin Connect con "Exportar original" (se pueden elegir varios). La lista se sincroniza como el resto; el detalle de cada actividad se guarda en Supabase con la clave `entreno:<id>` y solo se descarga al abrirla. El lector de archivos es el oficial de Garmin (FIT SDK) y se descarga de cdn.jsdelivr.net la primera vez, porque su licencia no permite copiarlo en el repositorio.

### Sincronización automática con Garmin

La función `garmin` de Supabase se ejecuta cada minuto (si no hay nada pendiente, solo pregunta a Garmin cada 3 minutos). Con mi clave personal de la API de Garmin descarga el archivo original de mis actividades nuevas (y poco a poco el historial) a la tabla `garmin_archivos`, y los datos de salud de cada día a `garmin_salud`. La pestaña Entreno los recoge al abrirse (`entreno/garmin.js`), los lee y los borra de `garmin_archivos`. La clave se pega en Entreno → ⚙️ Ajustes de entreno (hace falta haber iniciado sesión).

### Entrenamientos para el reloj (Planes)

En **Planes** diseño una sesión (calentamiento, series, recuperaciones...). Se puede descargar como archivo `.fit` de entrenamiento o mandarla al calendario de Garmin Connect a través de Intervals.icu (la función `intervals` de Supabase), y de ahí llega sola al reloj. La primera vez pide la API key de Intervals.icu (intervals.icu → Settings → Developer Settings).

## Nutrición

- **Hoy**: anillo de calorías, macros y las comidas del día. Los alimentos se buscan en la lista propia (`alimentos.js`), por código de barras con la cámara o en Open Food Facts. Las comidas que repito se pueden guardar con nombre y añadir de un toque. Al añadir o quitar algo sale un aviso abajo con **Deshacer**.
- **Progreso**: mi peso (media de 7 días) y su ritmo. Con unas semanas de datos ajusta el objetivo a mi gasto real.
- **Objetivo**: mis datos y cómo se calcula el objetivo de calorías y macros. Los días de entreno se suma lo que voy a gastar (con lo planeado en Planes y, cuando llega, lo real del Garmin).

### Comer según el entreno

- **Carbos por kg según el día**: el objetivo cambia con la carga del entreno (descanso 3–4 g/kg, ligera 4–5, moderada 5–7, exigente 6–10, muy larga 8–12). Los días de descanso se come algo menos y los duros sin déficit. En Hoy sale la carga del día y cómo repartir los carbos entre comidas (⚡ en las comidas de antes y después de entrenar). Se puede desactivar en Objetivo.
- **Comer durante la sesión**: en el plan del día, para sesiones de más de una hora, cuántos gramos de carbos por hora tomar y con qué (mis geles, barritas o bebidas primero). Al acabar, se apunta lo que tomé con un toque y la app sube poco a poco el ritmo según lo que ya he tolerado (entrenar el intestino).
- **Test de sudor** (en Progreso): pesarse antes y después de una sesión de al menos una hora y apuntar lo bebido. Con eso el plan dice cuánto beber por hora y cuánta sal, y cuánto beber al acabar.
- **Energía disponible** (en Semana): lo que como menos lo que gasto entrenando, por kg de masa magra, en los últimos 7 días. Por debajo de 30 kcal/kg avisa (riesgo de déficit de energía relativa, RED-S) y cuenta en el semáforo de Entreno.

### Escáner de códigos de barras

El botón de la cámara (al añadir un alimento) lee códigos EAN-13, EAN-8 y UPC y busca el producto en Open Food Facts. Usa el lector del propio navegador si lo trae (Chrome en Android) y, si no (el iPhone), la copia de `barcode-detector` de `vendor/barcode-detector`, que solo se descarga la primera vez que abres el escáner y luego funciona sin conexión. Lee la zona del recuadro verde, comprueba el dígito de control y exige ver el mismo código dos veces para no equivocarse. Si la cámara lo permite, aplica zoom ×2 y enfoque continuo (en los iPhone Pro conviene separar el producto unos 15–20 cm) y enseña un botón de linterna. La cámara se pide una vez y queda en pausa 2 minutos por si escaneas otro producto.

### Peso automático desde la báscula

La báscula (Renpho) guarda el peso en Apple Salud, que una web no puede leer, pero un Atajo del iPhone sí. En Nutrición → Progreso, **Preparar mi enlace** crea un enlace secreto; los pasos para crear el Atajo salen ahí mismo. Cada vez que me peso, el Atajo manda peso y % de grasa a la función `peso`, que los apunta en mis datos de nutrición.

## Puesta en marcha en Supabase

Cada parte se instala una sola vez y es independiente de las demás:

1. En Supabase → **SQL Editor**, ejecutar el `.sql` de la parte que quiera (`avisos.sql`, `garmin.sql`, `intervals.sql`, `peso.sql`). Algunos llevan al final instrucciones para actualizar una instalación antigua.
2. En Supabase → **Edge Functions → Deploy a new function → Via Editor**, crear la función con el mismo nombre (`avisos`, `garmin`, `intervals` o `peso`) y pegar su `index.ts` entero.
3. La función `peso` se despliega **sin comprobar JWT** (desactivar *Verify JWT*), porque la llama el Atajo sin sesión; su seguridad es el token del enlace.
4. La llamada automática de `garmin` (cada minuto) lleva una clave secreta de la tabla `cron_secreto`, que crea `garmin.sql`. Sin ella la función no sincroniza a nadie, aunque se la llame con la clave pública.
5. Las claves (Garmin, Intervals.icu) se pegan desde la app, en su sección. Se guardan en tablas que solo la función puede leer: la web nunca las ve.

La tabla `datos`, donde se sincroniza todo, no tiene un `.sql` en este repositorio.
