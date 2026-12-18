import test from 'node:test';
import assert from 'node:assert/strict';
import { createProduct, filterProducts, createSpace, validateReceipt } from '../model.mjs';

const spaces = [
  { id: 'personal', name: 'Pessoal' },
  { id: 'family', name: 'Família' },
  { id: 'company', name: 'Empresa' }
];

test('creates a product only in a known space with trimmed required fields', () => {
  const item = createProduct({ name: '  Liquidificador  ', spaceId: 'family', category: 'Cozinha', store: 'Worten', ean: '4006381333931', serialNumber: 'SN1234567', paidPrice: '219,99', invoiceNumber: 'FRD26X0000/9999999' }, spaces);
  assert.equal(item.ean, '4006381333931');
  assert.equal(item.serialNumber, 'SN1234567');
  assert.equal(item.paidPrice, '219,99');
  assert.equal(item.invoiceNumber, 'FRD26X0000/9999999');
  assert.equal(item.name, 'Liquidificador');
  assert.equal(item.spaceId, 'family');
  assert.equal(item.store, 'Worten');
  assert.equal(item.category, 'Cozinha');
  assert.ok(item.id);
  assert.throws(() => createProduct({ name: ' ', spaceId: 'family' }, spaces), /nome/i);
  assert.throws(() => createProduct({ name: 'Fone', spaceId: 'other' }, spaces), /espaço/i);
});

test('search is accent insensitive and respects space boundaries', () => {
  const items = [
    { name: 'Câmera', model: 'X1', category: 'Eletrônicos', spaceId: 'family' },
    { name: 'Camera de vídeo', model: 'X2', category: 'Pessoal', spaceId: 'personal' }
  ];
  assert.equal(filterProducts(items, { search: 'camera', spaceId: 'family' }).length, 1);
  assert.equal(filterProducts(items, { search: 'x2', spaceId: 'family' }).length, 0);
  assert.equal(filterProducts(items, { search: 'x2', spaceId: 'all' }).length, 1);
});

test('accepts a receipt photo or PDF and rejects unsupported or oversized files', () => {
  assert.doesNotThrow(() => validateReceipt({ type: 'image/jpeg', size: 1024, name: 'nota.jpg' }));
  assert.doesNotThrow(() => validateReceipt({ type: 'application/pdf', size: 1024, name: 'nota.pdf' }));
  assert.doesNotThrow(() => validateReceipt({ type: 'image/heic', size: 1024, name: 'nota.heic' }));
  assert.throws(() => validateReceipt({ type: 'text/plain', size: 20, name: 'nota.txt' }), /HEIC ou PDF/);
  assert.throws(() => validateReceipt({ type: 'application/pdf', size: 13 * 1024 * 1024, name: 'nota.pdf' }), /12 MB/);
});

test('creates a named space without duplicating an existing name', () => {
  const space = createSpace('  Casa de praia  ', spaces);
  assert.equal(space.name, 'Casa de praia');
  assert.ok(space.id);
  assert.throws(() => createSpace('FAMÍLIA', spaces), /existe/i);
});
