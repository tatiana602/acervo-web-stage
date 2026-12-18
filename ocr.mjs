const asset = path => new URL(`./vendor/${path}`, import.meta.url).href;

async function textFromImage(image, onStatus) {
  if (!globalThis.Tesseract) throw new Error('O leitor de imagens não carregou. Recarregue a página e tente novamente.');
  onStatus('Preparando leitura da nota…');
  const worker = await Tesseract.createWorker('por+eng', 1, {
    workerPath: asset('worker.min.js'),
    corePath: asset('tesseract-core/'),
    langPath: asset('lang/'),
    logger: message => {
      if (message.status === 'recognizing text') onStatus(`Lendo texto… ${Math.round((message.progress || 0) * 100)}%`);
    }
  });
  try {
    const result = await worker.recognize(image);
    return { text: result.data.text, confidence: result.data.confidence };
  } finally { await worker.terminate(); }
}

function orderedLines(items) {
  const lines = [];
  for (const item of items) {
    if (!item.str?.trim()) continue;
    const y = item.transform?.[5] ?? 0;
    let line = lines.find(entry => Math.abs(entry.y - y) < 3);
    if (!line) { line = { y, parts: [] }; lines.push(line); }
    line.parts.push({ x: item.transform?.[4] ?? 0, width: item.width ?? 0, text: item.str });
  }
  return lines.sort((a,b) => b.y - a.y).map(line => {
    const parts = line.parts.sort((a,b) => a.x - b.x);
    return parts.reduce((value, part, index) => {
      const previous = parts[index - 1];
      const gap = previous ? part.x - (previous.x + previous.width) : 0;
      return value + (index && gap > 2 && !value.endsWith(' ') ? ' ' : '') + part.text;
    }, '').trim();
  }).join('\n');
}

async function textFromPdf(file, onStatus) {
  onStatus('Lendo PDF…');
  const pdfjs = await import('./vendor/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = asset('pdf.worker.min.mjs');
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  try {
    const pages = [];
    for (let pageNumber = 1; pageNumber <= Math.min(pdf.numPages, 3); pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      let text = orderedLines((await page.getTextContent()).items);
      if (text.replace(/\s/g, '').length < 40) {
        onStatus(`Lendo imagem da página ${pageNumber}…`);
        const initial = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(2, 1800 / initial.width) });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
        text = (await textFromImage(canvas, onStatus)).text;
        canvas.width = canvas.height = 0;
      }
      pages.push(text);
    }
    return { text: pages.join('\n'), confidence: null };
  } finally { await pdf.destroy(); }
}

export async function readReceipt(file, onStatus = () => {}) {
  if (file.type === 'application/pdf') return textFromPdf(file, onStatus);
  return textFromImage(file, onStatus);
}
