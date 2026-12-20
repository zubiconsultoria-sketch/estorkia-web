// Convierte el Excel de revisión en el JSON que usa la web.
// Uso: node importar-ayudas.mjs <entrada.xlsx> <salida.json>     Necesita: npm i -D exceljs
import ExcelJS from 'exceljs';
import { writeFileSync } from 'node:fs';

const [entrada, salida] = process.argv.slice(2);
if (!entrada || !salida) { console.error('Uso: node importar-ayudas.mjs <entrada.xlsx> <salida.json>'); process.exit(1); }
const FILA_TITULOS = 4;
const TITULOS = ['Publicar','Nombre','Organismo','Territorios','Municipio','Necesidad','Tipo','Meses','Apertura','Cierre','Hasta agotar fondos','Qué financia','Quién puede pedirla','Enlace oficial','Revisado','Nota interna','Código'];
const TERRITORIOS = ['Álava','Bizkaia','Gipuzkoa'];
const NECESIDADES = ['comercio','contratar','digitalizar','emprender','energia','exportar','gestion','innovar','invertir'];

const libro = new ExcelJS.Workbook();
await libro.xlsx.readFile(entrada);
const hoja = libro.getWorksheet('Ayudas');
if (!hoja) { console.error('No encuentro la hoja «Ayudas».'); process.exit(1); }

const valor = c => {
  const v = c.value;
  if (v == null) return null;
  if (v instanceof Date) return v;
  if (typeof v === 'object') return v.text?.richText ? v.text.richText.map(x => x.text).join('').trim() : v.richText ? v.richText.map(x => x.text).join('').trim() : String(v.text ?? v.result ?? '').trim() || null;
  return String(v).trim() || null;
};
const col = {};
hoja.getRow(FILA_TITULOS).eachCell((c, n) => { col[valor(c)] = n; });
const faltan = TITULOS.filter(t => !col[t]);
if (faltan.length) { console.error('Faltan columnas: ' + faltan.join(', ')); process.exit(1); }

const errores = [], avisos = [], ayudas = [], codigos = new Set();
const fecha = (v, donde) => {
  if (v == null) return null;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) {
    const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    const d = new Date(iso + 'T00:00:00Z');
    if (!Number.isNaN(+d) && d.toISOString().slice(0, 10) === iso) return iso;
  }
  errores.push(`${donde}: la fecha «${v}» no es válida (usa DD/MM/AAAA)`);
  return null;
};

for (let i = FILA_TITULOS + 1; i <= hoja.rowCount; i++) {
  const r = hoja.getRow(i), g = t => valor(r.getCell(col[t]));
  if (!g('Nombre')) continue;
  const donde = `Fila ${i} (${g('Nombre')})`;
  const trozos = String(g('Meses') ?? '').split(/[,;.]/).map(s => s.trim()).filter(Boolean);
  const meses = [...new Set(trozos.map(Number))].sort((a, b) => a - b);
  if (meses.some(m => !Number.isInteger(m) || m < 1 || m > 12)) errores.push(`${donde}: meses no válidos`);
  const a = {
    id: g('Código'), nombre: g('Nombre'), organismo: g('Organismo'),
    territorios: String(g('Territorios') ?? '').split(',').map(s => s.trim()).filter(Boolean),
    municipio: g('Municipio'), necesidad: g('Necesidad'),
    que_financia: g('Qué financia'), quien: g('Quién puede pedirla'), tipo: g('Tipo'),
    apertura: fecha(g('Apertura'), donde), cierre: fecha(g('Cierre'), donde),
    hasta_agotar: g('Hasta agotar fondos') === 'Sí', meses, enlace: g('Enlace oficial'),
    revisado: fecha(g('Revisado'), donde), publicar: g('Publicar') === 'Sí',
  };
  if (!/^[a-z0-9-]+$/.test(a.id ?? '')) errores.push(`${donde}: falta el código o no es válido`);
  else if (codigos.has(a.id)) errores.push(`${donde}: código repetido`);
  codigos.add(a.id);
  if (!['Sí', 'No'].includes(g('Publicar'))) errores.push(`${donde}: Publicar debe ser «Sí» o «No»`);
  if (!['abierta', 'prevista'].includes(a.tipo)) errores.push(`${donde}: tipo no válido`);
  if (!NECESIDADES.includes(a.necesidad)) errores.push(`${donde}: necesidad no válida`);
  if (!a.territorios.length || a.territorios.some(t => !TERRITORIOS.includes(t))) errores.push(`${donde}: territorio no válido`);
  if (a.apertura && a.cierre && a.apertura > a.cierre) errores.push(`${donde}: la apertura es posterior al cierre`);
  if (a.publicar) {
    if (a.tipo === 'abierta' && !a.cierre) errores.push(`${donde}: una ayuda abierta necesita fecha de cierre`);
    if (!/^https?:\/\//.test(a.enlace ?? '')) errores.push(`${donde}: falta el enlace oficial`);
    if (!a.revisado) errores.push(`${donde}: falta la fecha de revisión`);
    if (!a.que_financia || !a.quien) errores.push(`${donde}: faltan textos`);
    if (!meses.length) errores.push(`${donde}: no tiene meses`);
  }
  ayudas.push(a); // la nota interna se queda en el Excel a propósito
}
if (!ayudas.length) errores.push('No hay ninguna ayuda en la hoja.');
if (errores.length) { console.error(`No se ha cambiado nada. Corrige ${errores.length} error(es):\n- ` + errores.join('\n- ')); process.exit(1); }

const publicadas = ayudas.filter(a => a.publicar);
if (!publicadas.length) avisos.push('Ninguna ayuda está marcada para publicar: el calendario saldría vacío.');
for (const t of TERRITORIOS) for (let m = 1; m <= 12; m++)
  if (!publicadas.some(a => a.meses.includes(m) && a.territorios.includes(t))) avisos.push(`${t}, mes ${m}: sin ayudas publicadas`);
writeFileSync(salida, JSON.stringify({ anio: 2027, generado: new Date().toISOString().slice(0, 10), ayudas }, null, 2) + '\n');
console.log(`${ayudas.length} ayudas importadas, ${publicadas.length} para publicar.`);
if (avisos.length) console.warn('Avisos:\n- ' + avisos.join('\n- '));
