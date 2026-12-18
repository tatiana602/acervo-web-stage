const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt');

export function createSpace(name, spaces = []) {
  const clean = String(name ?? '').trim();
  if (!clean) throw new Error('Informe o nome do espaço.');
  if (spaces.some(space => normalize(space.name) === normalize(clean))) throw new Error('Esse espaço já existe.');
  return { id: crypto.randomUUID(), name: clean };
}

export function createProduct(input, spaces) {
  const name = String(input.name ?? '').trim();
  if (!name) throw new Error('Informe o nome do produto.');
  if (!spaces.some(space => space.id === input.spaceId)) throw new Error('Escolha um espaço válido.');
  return {
    id: crypto.randomUUID(), name, spaceId: input.spaceId,
    model: String(input.model ?? '').trim(), category: String(input.category ?? 'Outros').trim() || 'Outros',
    manufacturer: String(input.manufacturer ?? '').trim(), store: String(input.store ?? '').trim(),
    ean: String(input.ean ?? '').trim(), serialNumber: String(input.serialNumber ?? '').trim(),
    invoiceNumber: String(input.invoiceNumber ?? '').trim(), paidPrice: String(input.paidPrice ?? '').trim(),
    purchaseDate: input.purchaseDate || '', warrantyEnd: input.warrantyEnd || '',
    manualUrl: String(input.manualUrl ?? '').trim(), notes: String(input.notes ?? '').trim(),
    receiptName: input.receiptName || '', createdAt: new Date().toISOString()
  };
}

export function validateReceipt(file) {
  if (!file || !['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf'].includes(file.type) || file.size > 12 * 1024 * 1024) {
    throw new Error('Selecione JPG, PNG, WebP, HEIC ou PDF de até 12 MB.');
  }
  return file;
}

export function filterProducts(products, { search = '', spaceId = 'all' } = {}) {
  const query = normalize(search.trim());
  return products.filter(item => (spaceId === 'all' || item.spaceId === spaceId) &&
    normalize([item.name, item.model, item.category, item.manufacturer, item.store].join(' ')).includes(query));
}
