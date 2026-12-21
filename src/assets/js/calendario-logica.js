// Lógica del calendario de ayudas de Estorkia. Sin dependencias y sin acceso al DOM.
// Las fechas son textos AAAA-MM-DD y se comparan como texto, para evitar errores de zona horaria.
export const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];

/** Fecha de hoy en Vitoria, AAAA-MM-DD, aunque el visitante esté en otra zona horaria. */
export function hoyEnMadrid(ahora = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(ahora).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

export function fechaLarga(iso) {
  const [a, m, d] = iso.split('-').map(Number);
  return `${d} de ${MESES[m - 1]} de ${a}`;
}

export function diasHasta(iso, hoy) {
  const ms = t => { const [a, m, d] = t.split('-').map(Number); return Date.UTC(a, m - 1, d); };
  return Math.round((ms(iso) - ms(hoy)) / 864e5);
}

/** [1,2,3] → «enero–marzo»; [1,6,7] → «enero y junio–julio»; [10] → «octubre» */
export function textoMeses(meses) {
  const tramos = [];
  for (const m of [...new Set(meses)].sort((a, b) => a - b)) {
    const u = tramos.at(-1);
    if (u && m === u[1] + 1) u[1] = m; else tramos.push([m, m]);
  }
  const t = tramos.map(([a, b]) => a === b ? MESES[a - 1] : `${MESES[a - 1]}–${MESES[b - 1]}`);
  return t.length < 2 ? (t[0] ?? '') : `${t.slice(0, -1).join(', ')} y ${t.at(-1)}`;
}

/** Estado que se enseña: { clave, texto }, o null si la ayuda no debe verse. */
export function estado(ayuda, hoy, anio = 2027) {
  if (ayuda.tipo === 'abierta') {
    if (ayuda.apertura && ayuda.apertura > hoy) return { clave: 'proxima', texto: `Abre el ${fechaLarga(ayuda.apertura)}` };
    if (!ayuda.cierre || ayuda.cierre < hoy) return null;
    const d = diasHasta(ayuda.cierre, hoy);
    const fondos = ayuda.hasta_agotar ? ' o hasta agotar fondos' : '';
    if (d === 0) return { clave: 'ultimo-mes', texto: 'Último día' };
    if (d <= 30) return { clave: 'ultimo-mes', texto: `${d === 1 ? 'Queda 1 día' : `Quedan ${d} días`}${fondos}` };
    return { clave: 'abierta', texto: `Abierta hasta el ${fechaLarga(ayuda.cierre)}${fondos}` };
  }
  if (!ayuda.meses.length) return null;
  const ultimo = `${anio}-${String(Math.max(...ayuda.meses)).padStart(2, '0')}`;
  if (ultimo < hoy.slice(0, 7)) return null;
  const primero = `${anio}-${String(Math.min(...ayuda.meses)).padStart(2, '0')}`;
  return primero < hoy.slice(0, 7)
    ? { clave: 'por-confirmar', texto: 'Fecha por confirmar' }
    : { clave: 'prevista', texto: `Se espera para ${textoMeses(ayuda.meses)}` };
}

const ORDEN = { 'ultimo-mes': 0, abierta: 1, proxima: 2, prevista: 3, 'por-confirmar': 4 };

/** Ayudas que se ven hoy con estos filtros, con su estado. Solo salen las que tienen publicar: true. */
function visibles(datos, { hoy, territorio = null, necesidad = null, incluirBorradores = false } = {}) {
  return datos.ayudas
    .filter(a => a.publicar || incluirBorradores)
    .filter(a => !territorio || a.territorios.includes(territorio))
    .filter(a => !necesidad || a.necesidad === necesidad)
    .map(a => ({ ...a, estado: estado(a, hoy, datos.anio) }))
    .filter(a => a.estado);
}

/** Ayudas visibles de un mes (1-12). */
export function ayudasDelMes(datos, mes, opciones = {}) {
  return visibles(datos, opciones)
    .filter(a => a.meses.includes(mes))
    .sort((a, b) => ORDEN[a.estado.clave] - ORDEN[b.estado.clave]
      || (a.cierre ?? '9999').localeCompare(b.cierre ?? '9999')
      || a.nombre.localeCompare(b.nombre, 'es'));
}

/** Mes que se abre al entrar: el actual dentro del año; enero antes; diciembre después. */
/** Franja «Se esperan» de una hoja: solo las destacadas sin plazo conocido, como mucho seis, en el orden del mes. */
export const MAX_FRANJA = 6;
export function franjaDelMes(lista) {
  return lista.filter((a) => a.destacada && !['ultimo-mes', 'abierta', 'proxima'].includes(a.estado.clave)).slice(0, MAX_FRANJA);
}

export function mesInicial(hoy, anio = 2027) {
  const [a, m] = hoy.split('-').map(Number);
  return a < anio ? 1 : a > anio ? 12 : m;
}

const dos = (n) => String(n).padStart(2, '0');

/** Semanas de un mes, de lunes a domingo. Cada casilla es { dia, fecha, finde } o, si es de otro mes, { fuera: número }. */
export function semanasDelMes(anio, mes) {
  const desfase = (new Date(Date.UTC(anio, mes - 1, 1)).getUTCDay() + 6) % 7; // lunes = 0
  const dias = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  const diasAntes = new Date(Date.UTC(anio, mes - 1, 0)).getUTCDate();
  const casillas = [];
  for (let i = desfase; i > 0; i--) casillas.push({ fuera: diasAntes - i + 1 });
  for (let d = 1; d <= dias; d++) casillas.push({ dia: d, fecha: `${anio}-${dos(mes)}-${dos(d)}`, finde: (desfase + d - 1) % 7 >= 5 });
  for (let n = 1; casillas.length % 7; n++) casillas.push({ fuera: n });
  const semanas = [];
  for (let i = 0; i < casillas.length; i += 7) semanas.push(casillas.slice(i, i + 7));
  return semanas;
}

/** Días señalados de un mes: { 'AAAA-MM-DD': [{ id, nombre, clase: 'abre' | 'cierra' }] }.
    Solo con las ayudas que se ven hoy y con los mismos filtros que el resto del calendario. */
export function fechasDelMes(datos, mes, opciones = {}) {
  const prefijo = `${datos.anio}-${dos(mes)}-`, fechas = {};
  for (const a of visibles(datos, opciones)) {
    for (const [clase, f] of [['abre', a.apertura], ['cierra', a.cierre]]) {
      if (f && f.startsWith(prefijo)) (fechas[f] ??= []).push({ id: a.id, nombre: a.nombre, clase });
    }
  }
  for (const lista of Object.values(fechas)) lista.sort((x, y) => x.clase.localeCompare(y.clase) || x.nombre.localeCompare(y.nombre, 'es'));
  return fechas;
}
