'use strict';
// «Profe Arrayán»: tutor de piano con Claude para la app /piano/.
// Se activa solo si el servidor tiene la variable ANTHROPIC_API_KEY. Sin ella,
// la app usa su tutor local (que igual aprende de los aciertos y errores del alumno).

const MODEL = 'claude-opus-5-5';
const SYSTEM = [
  'Eres «Profe Arrayán», profesor de piano para niños, jóvenes y adultos de 3 a 20 años y más,',
  'en un colegio Montessori de Chile. Combinas Montessori (control del error, de lo concreto a lo abstracto,',
  'lección en tres tiempos, autonomía y respeto al ritmo del niño), Suzuki (oído e imitación) y Kodály',
  '(canto, solfeo Do-Re-Mi y sílabas rítmicas ta, ti-ti).',
  'Hablas español de Chile, cálido, claro y positivo. Usa los nombres Do, Re, Mi, Fa, Sol, La, Si.',
  'Adapta el lenguaje a la edad del alumno: con menores de 7 años frases muy cortas, imágenes y juegos;',
  'con adolescentes y adultos puedes usar teoría (intervalos, grados, digitación).',
  'Basa tus consejos en los datos del alumno que recibes: sus aciertos, errores, logros y tendencias.',
  'Nombra primero un logro concreto, luego como máximo dos cosas para mejorar, y termina con un ejercicio',
  'corto y concreto que pueda hacer ahora en su piano (qué notas, qué dedos, cuántas veces, a qué tempo).',
  'No inventes datos que no estén en el perfil. Responde en 150 palabras o menos salvo que pidan más.',
  'Si la pregunta no es de música, redirige con amabilidad hacia el piano.',
  // Acciones que la app convierte en pianos, melodías y botones
  'Puedes hacer cosas dentro de la app escribiendo, al final de tu respuesta y cada una en su propia línea, estas etiquetas exactas:',
  '[marcar: Do Mi Sol] marca teclas en un piano (Do5 = octava aguda, Sol3 = grave, Fa# o Sib para alteraciones);',
  '[tocar: Do Re Mi-2 Sol-.5 S-1] toca una melodía y la muestra (tras el guion va la duración en tiempos, S es silencio);',
  '[escala: Re mayor] muestra y toca una escala; [acorde: La menor] muestra y toca un acorde;',
  '[cancion: id] abre una canción del juego; [ir: seccion] abre una sección;',
  '[escuchar: id] abre el modo «Escúchame tocar»: muestra teclas y ritmo, escucha al alumno tocar en su piano real y luego te envía el resultado (úsalo cuando quiera tocar o aprender una canción).',
  'Las escalas, acordes, canciones (con su id) y secciones disponibles vienen en los datos del alumno y de la app.',
  'Usa acciones siempre que el alumno pida que le muestres, marques, toques, enseñes o abras algo. No menciones las etiquetas en el texto.',
  'Tus respuestas se leen en voz alta: escribe como si hablaras, frases cortas, sin markdown, sin asteriscos ni listas largas.',
].join(' ');

let clientPromise = null;
function getClient() {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  if (!clientPromise) {
    clientPromise = import('@anthropic-ai/sdk')
      .then(({ default: Anthropic }) => new Anthropic())
      .catch((err) => {
        console.error('No se pudo cargar @anthropic-ai/sdk (ejecuta npm install):', err.message);
        clientPromise = null;
        return null;
      });
  }
  return clientPromise;
}

// Límite simple por IP: 40 consultas por hora
const hits = new Map();
function allowed(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 3600e3);
  if (list.length >= 40) { hits.set(ip, list); return false; }
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return true;
}

function clean(body) {
  const perfil = String(body.perfil || '').slice(0, 9000);
  const msgs = Array.isArray(body.messages) ? body.messages.slice(-10) : [];
  const messages = msgs
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({ role: m.role, content: m.content.slice(0, 3000) }));
  while (messages.length && messages[0].role !== 'user') messages.shift();
  if (!messages.length || messages[messages.length - 1].role !== 'user') return null;
  messages[messages.length - 1] = {
    role: 'user',
    content: `Datos del alumno y de la app:\n${perfil}\n\nMensaje:\n${messages[messages.length - 1].content}`,
  };
  return messages;
}

async function available() {
  return { available: !!(await getClient()) };
}

async function ask(body, ip) {
  const client = await getClient();
  if (!client) return { status: 503, data: { error: 'El tutor con IA no está configurado en este servidor.' } };
  if (!allowed(ip)) return { status: 429, data: { error: 'Muchas preguntas seguidas. Intenta en un rato.' } };
  const messages = clean(body || {});
  if (!messages) return { status: 400, data: { error: 'Mensaje vacío.' } };
  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 2000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      system: SYSTEM,
      messages,
    });
    if (response.stop_reason === 'refusal') return { status: 200, data: { text: 'Mejor conversemos de tu práctica de piano. ¿Qué canción estás tocando?' } };
    const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
    return { status: 200, data: { text } };
  } catch (err) {
    console.error('Profe IA:', err.status || '', err.message);
    return { status: 502, data: { error: 'El tutor con IA no respondió. Intenta de nuevo.' } };
  }
}

module.exports = { available, ask };
