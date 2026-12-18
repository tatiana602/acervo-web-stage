const clean = value => String(value ?? '').replace(/[‘’“”]/g, '').replace(/\s+/g, ' ').trim();
const knownBrands = ['Apple', 'Samsung', 'Philips', 'Sony', 'Bosch', 'LG', 'Xiaomi', 'Dyson'];

export function extractReceiptInfo(text) {
  const lines = String(text ?? '').split(/\r?\n/).map(clean).filter(Boolean);
  const documentText = lines.join('\n');
  const date = documentText.match(/\b(\d{2})\/(\d{2})\/(\d{4})\b/);
  const purchaseDate = date && +date[1] <= 31 && +date[2] <= 12 ? `${date[3]}-${date[2]}-${date[1]}` : '';
  const invoice = documentText.match(/\b(?:Fatura(?:\s+recibo)?|Invoice)\s+(?:[A-Z]{2,4}\s+)?([A-Z]{1,6}\d[A-Z\d/.-]*)/i);
  const store = /\bWorten\b/i.test(documentText) ? 'Worten' : /^Loja\s+.+$/i.test(lines[0] ?? '') ? lines[0] : '';
  const ean = documentText.match(/\bEAN\s*[:\-]?\s*(\d{8,14})\b/i)?.[1] ?? '';
  const serialNumber = documentText.match(/\b(?:S\s*\/\s*N|S\.N\.|Serial(?:\s+(?:No\.?|Number|N[úu]mero))?)\s*[:#\-]?\s*([A-Z0-9]{7,})\b/i)?.[1] ?? '';
  const header = lines.findIndex(line => /\b(?:Artigo|Item)\b/i.test(line) && /\b(?:Descri[cç][aã]o|Description)\b/i.test(line));
  const itemCount = header < 0 ? 0 : lines.slice(header + 1).filter(line => /^\d{5,}\s+.+?\s+\d+\s*UN\s+[\d.,]+\b/i.test(line)).length;
  const additionalItems = Math.max(0, itemCount - 1);
  const products = [];
  if (header >= 0) {
    for (let i = header + 1; i < lines.length; i++) {
      const line = lines[i];
      if (/^(?:EAN|S\s*\/\s*N|Descri[cç][aã]o do|Total|Imposto|Data da)/i.test(line)) break;
      const item = line.match(/^\d{5,}\s+['"]?(.+?)\s+(\d+\s*UN)\s+([\d.,]+)\b/i);
      if (!item) continue;
      let name = item[1].replace(/\bAPPLE\b/g, 'Apple');
      for (let j = i + 1; j < lines.length && j <= i + 3; j++) {
        if (/^(?:EAN|S\s*\/\s*N|Total|Descri[cç][aã]o do|\d{5,})/i.test(lines[j])) break;
        if (!/\b(?:Imp\.|Taxa|IVA|EUR)\b/i.test(lines[j])) name += ' ' + lines[j];
      }
      name = clean(name);
      const manufacturer = knownBrands.find(brand => new RegExp(`\\b${brand}\\b`, 'i').test(name)) ?? '';
      const watch = name.match(/\bApple\s+Watch\s+(?:SE\s+\d+|Series\s+\d+|Ultra\s*\d*)\s*(?:GPS(?:\s*\+\s*Cellular)?)?\s*\d{2}mm\b/i);
      const model = watch ? clean(watch[0]) : '';
      const category = /watch|fone|headphone|tablet|celular|phone|notebook|laptop/i.test(name) ? 'Eletrônicos' : /liquidificador|batedeira|cafeteira/i.test(name) ? 'Cozinha' : 'Outros';
      products.push({ name, model, manufacturer, category, ean: additionalItems ? '' : ean, serialNumber: additionalItems ? '' : serialNumber, paidPrice: item[3] });
      break; // This version proposes one item; multi-item invoices need item selection.
    }
  }
  return { store, purchaseDate, invoiceNumber: invoice?.[1] ?? '', products, additionalItems };
}
