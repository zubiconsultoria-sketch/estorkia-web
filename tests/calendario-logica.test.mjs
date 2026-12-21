import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../src/assets/js/calendario-logica.js';
const datos = JSON.parse(readFileSync(new URL('../src/_data/ayudas-2027.json', import.meta.url)));
const base = { tipo: 'abierta', apertura: null, cierre: '2027-02-15', meses: [1, 2], hasta_agotar: false };

test('textos de meses', () => {
  assert.equal(L.textoMeses([1, 2, 3]), 'enero–marzo');
  assert.equal(L.textoMeses([1, 6, 7]), 'enero y junio–julio');
  assert.equal(L.textoMeses([10]), 'octubre');
});
test('la fecha es la de Vitoria', () => {
  assert.equal(L.hoyEnMadrid(new Date('2026-12-31T23:30:00Z')), '2027-01-01');
  assert.equal(L.hoyEnMadrid(new Date('2027-07-01T22:30:00Z')), '2027-07-02');
});
test('estados según el día', () => {
  assert.equal(L.estado(base, '2027-01-02').clave, 'abierta');
  assert.equal(L.estado(base, '2027-01-16').texto, 'Quedan 30 días');
  assert.equal(L.estado(base, '2027-02-14').texto, 'Queda 1 día');
  assert.equal(L.estado(base, '2027-02-15').texto, 'Último día');
  assert.equal(L.estado(base, '2027-02-16'), null);
  assert.equal(L.estado({ ...base, apertura: '2027-01-20' }, '2027-01-10').clave, 'proxima');
});
test('una prevista nunca dice que está abierta', () => {
  const p = { tipo: 'prevista', meses: [1, 2, 3] };
  assert.equal(L.estado(p, '2026-12-20').texto, 'Se espera para enero–marzo');
  assert.equal(L.estado(p, '2027-01-31').clave, 'prevista');
  assert.equal(L.estado(p, '2027-02-01').clave, 'por-confirmar');
  assert.equal(L.estado(p, '2027-04-01'), null);
  assert.equal(L.estado({ tipo: 'prevista', meses: [] }, '2027-01-01'), null);
});
test('sin publicar no sale nada', () => {
  const borrador = { ...datos, ayudas: datos.ayudas.map(a => ({ ...a, publicar: false })) };
  for (let m = 1; m <= 12; m++) assert.equal(L.ayudasDelMes(borrador, m, { hoy: '2027-01-02' }).length, 0);
});
test('cada mes tiene ayudas en los tres territorios', () => {
  for (const territorio of ['Álava', 'Bizkaia', 'Gipuzkoa'])
    for (let m = 1; m <= 12; m++)
      assert.ok(L.ayudasDelMes(datos, m, { hoy: '2027-01-02', territorio, incluirBorradores: true }).length >= 3, `${territorio} ${m}`);
});
test('filtros y mes inicial', () => {
  const r = L.ayudasDelMes(datos, 1, { hoy: '2027-01-02', territorio: 'Gipuzkoa', necesidad: 'contratar', incluirBorradores: true });
  assert.ok(r.length && r.every(a => a.territorios.includes('Gipuzkoa') && a.necesidad === 'contratar'));
  assert.equal(L.mesInicial('2026-12-28'), 1);
  assert.equal(L.mesInicial('2027-05-03'), 5);
  assert.equal(L.mesInicial('2028-01-01'), 12);
});
test('datos bien formados', () => {
  const ids = new Set();
  for (const a of datos.ayudas) {
    assert.ok(!ids.has(a.id)); ids.add(a.id);
    assert.match(a.id, /^[a-z0-9-]+$/);
    assert.match(a.enlace, /^https?:\/\//);
    assert.ok(a.meses.every(m => Number.isInteger(m) && m >= 1 && m <= 12));
    if (a.tipo === 'abierta') assert.match(a.cierre, /^\d{4}-\d{2}-\d{2}$/);
    if (a.publicar) assert.ok(a.meses.length && a.nombre && a.que_financia && a.quien);
  }
});

test('semanas de lunes a domingo', () => {
  const marzo = L.semanasDelMes(2027, 3); // el 1 de marzo de 2027 es lunes
  assert.equal(marzo[0][0].dia, 1);
  assert.equal(marzo[0][6].fecha, '2027-03-07');
  assert.equal(marzo[0][6].finde, true);
  const febrero = L.semanasDelMes(2027, 2); // el 1 de febrero de 2027 es lunes y tiene 28 días
  assert.equal(febrero.length, 4);
  const enero = L.semanasDelMes(2027, 1); // el 1 de enero de 2027 es viernes
  assert.deepEqual(enero[0].slice(0, 4).map((c) => c.fuera), [28, 29, 30, 31]);
  assert.equal(enero[0][4].dia, 1);
  for (let m = 1; m <= 12; m++) {
    const dias = L.semanasDelMes(2027, m).flat().filter((c) => c.dia);
    assert.equal(dias.length, new Date(Date.UTC(2027, m, 0)).getUTCDate());
    assert.ok(L.semanasDelMes(2027, m).every((s) => s.length === 7));
  }
});

test('días señalados: apertura y último día, con filtros', () => {
  const d = { anio: 2027, ayudas: [
    { ...base, id: 'a', nombre: 'A', apertura: '2027-03-10', cierre: '2027-04-20', meses: [3, 4], territorios: ['Álava'], necesidad: 'contratar', publicar: true },
    { ...base, id: 'b', nombre: 'B', apertura: null, cierre: '2027-03-31', meses: [3], territorios: ['Bizkaia'], necesidad: 'invertir', publicar: true },
    { ...base, id: 'c', nombre: 'C', apertura: '2027-03-10', cierre: '2027-03-12', meses: [3], territorios: ['Álava'], necesidad: 'invertir', publicar: false },
  ] };
  const f = L.fechasDelMes(d, 3, { hoy: '2027-03-01' });
  assert.deepEqual(Object.keys(f).sort(), ['2027-03-10', '2027-03-31']);
  assert.deepEqual(f['2027-03-10'], [{ id: 'a', nombre: 'A', clase: 'abre' }]);
  assert.equal(f['2027-03-31'][0].clase, 'cierra');
  assert.deepEqual(Object.keys(L.fechasDelMes(d, 4, { hoy: '2027-03-01' })), ['2027-04-20']);
  assert.deepEqual(Object.keys(L.fechasDelMes(d, 3, { hoy: '2027-03-01', territorio: 'Álava' })), ['2027-03-10']);
  assert.equal(L.fechasDelMes(d, 3, { hoy: '2027-03-01', incluirBorradores: true })['2027-03-10'].length, 2);
  // Una ayuda cerrada ya no señala ningún día.
  assert.deepEqual(L.fechasDelMes(d, 3, { hoy: '2027-04-21' }), {});
});
