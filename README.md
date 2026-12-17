# 🌳 Ecocistema Arrayán — Plataforma de notas

Aplicación web **y app instalable en el celular** para el **Colegio Montessori Ecocistema Arrayán**.
Permite registrar notas con **porcentaje (ponderación)** para **5° Básico, 6° Básico, 7° Básico, 8° Básico y 1° Medio**,
con tres tipos de acceso por **RUT + clave**:

| Rol | Qué puede hacer |
|---|---|
| **Dirección (dueña)** | Acceso total: crea y edita cursos, asignaturas, estudiantes, profesores y apoderados; edita **todas** las notas; restablece claves; configura la escala; descarga respaldos y ve el historial de cada cambio. |
| **Profesor/a** | Ve sus cursos; crea evaluaciones con su porcentaje y pone notas **solo en sus asignaturas**; publica comunicados a sus cursos. El profesor/a jefe puede ver todas las notas de su curso. |
| **Apoderado/a** | Ve las notas, porcentajes y promedios **solo de sus pupilos**, las próximas evaluaciones y los comunicados. Puede imprimir el informe de notas. |

<p align="center">
  <img src="docs/capturas/escritorio-inicio.png" width="62%" alt="Panel de dirección">
  <img src="docs/capturas/celular-apoderado.png" width="25%" alt="Vista de apoderado en el celular">
</p>
<p align="center">
  <img src="docs/capturas/escritorio-libro-de-notas.png" width="62%" alt="Libro de notas con porcentajes">
  <img src="docs/capturas/celular-notas.png" width="25%" alt="Notas en el celular">
</p>

## ✨ Funciones

- **Libro de notas editable** tipo planilla: cada evaluación tiene nombre, fecha, tipo y **porcentaje**. Se escribe la nota y se guarda sola (escribe `55` y queda 5,5). Muestra si la suma de porcentajes del período llega a 100%.
- **Promedios automáticos**: promedio ponderado por período (semestre o trimestre), promedio anual y promedio general. Escala 1,0–7,0 con aprobación 4,0 (configurable). Notas en **azul** (aprobadas) y **rojo** (bajo 4,0).
- **Resumen de notas del curso** (estudiantes × asignaturas) y **exportación a Excel (CSV)**.
- **Informe de calificaciones** imprimible / PDF, con logo, firmas y detalle de cada evaluación.
- **Evaluaciones ocultas**: el profesor puede ingresar notas y publicarlas a los apoderados cuando quiera.
- **Estudiantes por curso**, con carga rápida pegando una lista desde Excel o Google Sheets.
- **Apoderados vinculados** a uno o varios pupilos; al crearlos se genera una **clave temporal** que deben cambiar al primer ingreso.
- **Comunicados** para todo el colegio o un curso, y **próximas evaluaciones** en calendario.
- **Panel de dirección**: totales, promedios por curso, estudiantes que **requieren acompañamiento** y actividad reciente.
- **Historial (auditoría)**: queda registrado quién ingresó o cambió cada nota y cuándo.
- **Respaldo y restauración** completos en un archivo.
- Validación de **RUT chileno** (dígito verificador).
- Diseño **Montessori**: madera, lino, verde bosque y la corteza canela del arrayán; cada curso lleva el color de su perla en la **escalera de perlas** (5 celeste, 6 lila, 7 perla, 8 café, 9 = 1° Medio azul). Ilustraciones de la torre rosa, las barras numéricas y las perlas doradas.
- **App instalable** (PWA) en Android, iPhone y computador, sin pasar por tiendas de aplicaciones.
- Seguridad: claves cifradas (scrypt), sesiones seguras, límite de intentos de ingreso, protección CSRF y permisos verificados en el servidor.

## 🧪 Versión de prueba en línea (sin servidor)

**https://vicenteom237-ops.github.io/Ecocistema-arrayan-/notas/**

Es la misma plataforma, pero funciona entera dentro del navegador: la API (`src/api.js`) se empaqueta para el navegador y usa
SQLite en WebAssembly. Los datos se guardan **solo en ese dispositivo**, por eso sirve para probar y pedir cambios, no para notas reales.
En la pantalla de ingreso hay botones para entrar con un clic como **Dirección**, **Profesor/a** o **Apoderado/a**, y en cualquier
momento se puede **Reiniciar datos** para volver a los datos de ejemplo.

Se publica sola con `.github/workflows/pages.yml` cada vez que hay cambios en `main` (el piano queda en la raíz del mismo sitio).
Para armarla localmente: `npm install && npm run build:pages` (queda en `_site/`).

## 🚀 Probarla en tu computador

Necesitas **Node.js 22.13 o superior** (https://nodejs.org). No hay que instalar nada más.

```bash
npm start
```

Abre http://localhost:3000. La primera vez se te pedirá **crear la cuenta de dirección** (tu RUT y tu clave).

### Con datos de demostración

```bash
npm run demo -- --force   # ⚠ borra la base local y crea una demo
npm start
```

Todas las cuentas de la demo usan la clave `arrayan2026`:
- Dirección: RUT **11.111.111-1**
- Profesor/a: RUT **12.000.000-4**
- Apoderado/a: RUT **15.000.000-9**

## 🎹 Piano Arrayán — app para aprender piano (`/piano/`)

El mismo servidor publica una segunda app, **independiente de las notas**, en `https://<tu-dominio>/piano/`.
Es un profesor de piano de bolsillo para alumnos de **3 a 20 años** (y adultos), pensada para usarse con el
celular en el atril mientras se toca el piano real. Se instala en el celular (PWA) y funciona sin conexión.

| Sección | Qué hace |
|---|---|
| **Ruta** | 42 lecciones en 5 etapas por edad: *Semillas musicales* (3–5), *Primeros pasos* (6–8), *Exploradores* (9–12), *Intérprete* (13–16) y *Artista* (17–20). Cada lección explica, da pasos de práctica y un consejo para el adulto que acompaña. |
| **Jugar (la app escucha)** | Las notas caen hacia el teclado; el alumno las toca en su piano y la app las reconoce **por el micrófono** (o por cable MIDI, o tocando la pantalla). Modo *Aprender* (espera cada nota) y modo *Desafío* (a tempo, con precisión de ritmo). Al final: estrellas, lo bueno, lo que hay que mejorar (compás con más errores, notas confundidas, si se adelanta o se atrasa) y el siguiente paso. 16 canciones de dominio público agrupadas en *Primeros sonidos*, *Canciones infantiles de Chile y Latinoamérica* (Los pollitos dicen, Sol solecito, Que llueva, Witsi witsi araña, Noche de paz…), *Clásicos* y *Mis canciones*; varias muestran la letra sílaba por sílaba; transportables a 12 tonalidades y con tempo ajustable. |
| **Profe IA** | Aprende de cada acierto y error del alumno (nota por nota, lectura, oído, ritmo, pulso adelantado/atrasado). Muestra lo que cuesta y lo que ya domina, arma un **plan del día**, otorga logros, compara cada intento con el anterior y hace la práctica **adaptativa** (lo que cuesta aparece más seguido). Tiene chat por texto o **voz** (el Profe habla en voz alta y te escucha con el micrófono). Puede **actuar en la app**: marcar teclas, tocar melodías, mostrar escalas y acordes en un piano dentro del chat, abrir canciones y secciones. Sin internet responde un profe local que entiende órdenes; con IA conectada (Claude en el servidor, o la clave propia del usuario guardada solo en su celular) conversa y explica de todo. |
| **Escúchame tocar** (en Profe IA) | Eliges una canción (o le dices «quiero tocar Estrellita»): el Profe muestra las teclas y el ritmo de cada nota (ta, ta-a, ti), te escucha tocar en tu piano real a tu propio ritmo y luego te dice qué notas cambiaste o saltaste, qué notas acortaste, cómo estuvo tu pulso y qué compás practicar. |
| **Piano Tiles ❤️** (en Jugar) | Las notas bajan con música de fondo (bajo y acordes); tú las tocas en tu piano real. Cada nota que se pasa resta una vida; con 3 se acaba. Al terminar se sube de nivel, más rápido. |
| **Campanas Montessori** | Material sensorial de Montessori: *parejas* de sonidos (con control del error), *ordenar* de grave a agudo y *lección en tres tiempos* para aprender los nombres. |
| **Mis canciones** | Agrega canciones (por ejemplo, las que se cantan en el jardín) escribiéndolas con Do-Re-Mi (`Do Re Mi-2 Sol5 Fa# Sib S-1`) o **tocándolas en el piano**: la app las escucha y las escribe. Luego se juegan como las demás. |
| **Teclado** | Piano táctil que se desliza con una barra, con modo **«Piano de lado»** a pantalla completa (todas las teclas visibles, de 1 a 4 octavas); con escalas (mayor, 3 menores, pentatónicas, blues, 7 modos, cromática), 11 tipos de acorde con inversiones y 6 progresiones (cadencia, pop, ii–V–I, canon, blues) en las 12 tonalidades, con grados, digitación, pentagrama y sonido. |
| **Oído** | Agudo/grave, ¿qué nota es?, intervalos y acordes, por niveles. |
| **Ritmo** | Patrones con sílabas Kodály (ta, ti-ti, ta-a…), con palmas en la pantalla o tocando el piano. |
| **Leer notas** | Clave de Sol y de Fa, líneas adicionales y alteraciones; 20 notas o contrarreloj. |
| **Metrónomo, detector/afinador, progreso y guía del profesor** | Compases y subdivisiones; nota y afinación en vivo; minutos, racha, estrellas y nivel por alumno; resumen de los métodos Suzuki, Kodály, Orff, Dalcroze, Faber/Alfred y la rutina de práctica por edad. |

- Varios alumnos por celular, cada uno con su progreso (se guarda solo en ese dispositivo).
- Nombres de notas en **Do-Re-Mi** o **C-D-E**, colores por nota para los más pequeños.
- Diseño de estilo **Montessori**: colores naturales (madera, verde bosque, papel), calma y autocorrección.
- **IA conectada (opcional):** en Render agrega la variable secreta `ANTHROPIC_API_KEY` (en el panel de Render, nunca en el repositorio). Sin ella, el Profe funciona en modo local.
- **Enlace directo sin servidor (GitHub Pages):** el flujo `.github/workflows/pages.yml` publica `public/piano` al subir cambios a `main`. Actívalo una vez en *Settings → Pages → Source: GitHub Actions*. Queda en `https://vicenteom237-ops.github.io/Ecocistema-arrayan-/` (con micrófono; el Profe IA funciona en modo local).
- El micrófono exige **HTTPS** (o `localhost`). Solo `/piano/` tiene permiso de micrófono y MIDI; el resto del sitio no.
- Para escuchar mejor: celular a 30–80 cm del piano, sala tranquila; si cuesta, sube la *sensibilidad* en Ajustes. Con piano digital, el cable USB-MIDI (Chrome en Android o computador) es lo más preciso.


## 🌐 Publicarla en internet

La aplicación es un solo servidor Node.js sin dependencias externas y guarda todo en un archivo SQLite
(`DATA_DIR/arrayan.db`). **Debe tener un disco permanente** para no perder las notas.

### Opción A — Render.com (recomendada, la más simple)
1. Crea una cuenta en https://render.com e inicia sesión con GitHub.
2. **New → Blueprint** y elige este repositorio. Render leerá `render.yaml` y creará el servicio con un disco de 1 GB.
3. Al terminar tendrás una dirección como `https://ecocistema-arrayan.onrender.com`. Ábrela y crea la cuenta de dirección.
4. (Opcional) En *Settings → Custom Domains* puedes usar un dominio propio, por ejemplo `notas.ecocistemaarrayan.cl`.

> El plan con disco permanente es de pago (aprox. USD 7/mes). Los planes gratuitos **borran los datos** al reiniciar.

### Opción B — Docker (Railway, Fly.io, un VPS, etc.)
```bash
docker build -t arrayan .
docker run -d -p 3000:3000 -v arrayan-datos:/data --restart unless-stopped arrayan
```
Monta siempre un volumen en `/data`. Pon un proxy HTTPS delante (Caddy, Nginx o el del proveedor).

### Variables de entorno
| Variable | Por defecto | Descripción |
|---|---|---|
| `PORT` | `3000` | Puerto del servidor |
| `DATA_DIR` | `./data` | Carpeta donde se guarda la base de datos |
| `COOKIE_SECURE` | — | `1` para forzar cookies seguras (se activa solo si el proxy envía `X-Forwarded-Proto: https`) |
| `TRUST_PROXY` | `1` | `0` si el servidor está expuesto directamente sin proxy |

## 📱 Instalar la app en el celular
- **Android (Chrome):** abre la página → menú ⋮ → *Instalar aplicación*.
- **iPhone (Safari):** botón Compartir → *Agregar a pantalla de inicio*.

## 🧭 Primeros pasos como dirección
1. **Configuración → Colegio**: revisa nombre, año escolar, dirección y teléfono.
2. **Usuarios → Nuevo usuario**: crea a los profesores (se genera una clave temporal para entregarles).
3. **Cursos → (curso) → Asignaturas → ✏️**: asigna el profesor/a de cada asignatura y el profesor/a jefe.
4. **Cursos → (curso) → Estudiantes → Pegar lista**: carga a los estudiantes desde Excel.
5. Edita cada estudiante para **vincular a su apoderado** (se crea su acceso con clave temporal).
6. Los profesores crean sus evaluaciones con porcentaje y ponen las notas.
7. **Configuración → Respaldos**: descarga un respaldo cada semana.

## 🗂 Estructura
```
server.js              servidor HTTP (API + archivos)
src/db.js              base de datos y valores iniciales (cursos y asignaturas)
src/api.js             rutas de la API y permisos por rol
src/auth.js            claves, sesiones, límite de intentos
src/grades.js          promedios ponderados
src/rut.js             validación de RUT
public/                aplicación web (HTML, CSS, JS sin compilar) + PWA
public/piano/          app para aprender piano (independiente, instalable)
src/demo-data.js       datos de demostración (los usa scripts/demo.js y la versión de prueba)
src/browser/           piezas para correr la API en el navegador (versión de prueba)
scripts/demo.js        crea la base con datos de demostración
scripts/build-pages.js arma el sitio de GitHub Pages en _site/
test/                  pruebas automáticas (npm test)
```

## ✅ Pruebas
```bash
npm test
```
