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
