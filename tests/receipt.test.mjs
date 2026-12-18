import test from 'node:test';
import assert from 'node:assert/strict';
import { extractReceiptInfo } from '../receipt.mjs';

// Only product lines: the buyer's personal data is intentionally absent from fixtures.
const wortenSample = `Worten - Equipamento para o Lar, S.A.
Fatura recibo FRD FRD26X0000/9999999 Original
Referência Moeda Data
00000000 EUR 28/11/2026
Artigo Descrição Qtd. Un Preço Unitário Desc. Imp. Total
1234567 ‘APPLE Watch SE 3 GPS 40mm Luz das Estrelas Aluminio 1UN 219,99 0% 23% 219,99
com Areia Sport Band (Tamanho S/M)
EAN: 4006381333931
S/N: TESTSN1234567
Total a Pagar 219,99 €`;

test('extracts watch, date, EAN, serial and paid price from synthetic invoice OCR', () => {
  const result = extractReceiptInfo(wortenSample);
  assert.equal(result.store, 'Worten');
  assert.equal(result.purchaseDate, '2026-11-28');
  assert.equal(result.invoiceNumber, 'FRD26X0000/9999999');
  assert.equal(result.products.length, 1);
  assert.match(result.products[0].name, /Apple Watch SE 3 GPS 40mm/i);
  assert.match(result.products[0].name, /Sport Band/i);
  assert.equal(result.products[0].manufacturer, 'Apple');
  assert.equal(result.products[0].model, 'Apple Watch SE 3 GPS 40mm');
  assert.equal(result.products[0].category, 'Eletrônicos');
  assert.equal(result.products[0].ean, '4006381333931');
  assert.equal(result.products[0].serialNumber, 'TESTSN1234567');
  assert.equal(result.products[0].paidPrice, '219,99');
});

test('extracts another product without inventing a model or serial', () => {
  const text = `Loja Exemplo\nFatura FT 2026/123\nData: 05/12/2026\nArtigo Descrição Qtd. Total\n1234567 Liquidificador Philips 1 UN 49,90\nTotal 49,90 €`;
  const result = extractReceiptInfo(text);
  assert.equal(result.purchaseDate, '2026-12-05');
  assert.equal(result.products[0].manufacturer, 'Philips');
  assert.equal(result.products[0].serialNumber, '');
  assert.equal(result.products[0].model, '');
  assert.equal(result.products[0].name, 'Liquidificador Philips');
});

test('flags another item and does not assign shared identifiers ambiguously', () => {
  const text = `Worten\nArtigo Descrição Qtd. Total\n1234567 Apple Watch SE 3 GPS 40mm 1 UN 219,99\n7654321 Liquidificador Philips 1 UN 49,90\nEAN: 4006381333931\nS/N: TESTSN1234567\nTotal 269,89 €`;
  const result = extractReceiptInfo(text);
  assert.equal(result.additionalItems, 1);
  assert.equal(result.products[0].ean, '');
  assert.equal(result.products[0].serialNumber, '');
});

test('does not mistake customer identity, VAT or grand total for a product', () => {
  const result = extractReceiptInfo('Cliente: Nome Privado\nNIF: 123456789\nData: 28/11/2026\nTotal a pagar 219,99 €');
  assert.deepEqual(result.products, []);
  assert.equal(result.purchaseDate, '2026-11-28');
});
