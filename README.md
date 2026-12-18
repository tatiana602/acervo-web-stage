# Acervo — protótipo web responsivo

Primeira versão funcional para testar a leitura local de notas e o cadastro de produtos e comprovantes em espaços (Pessoal, Família, Empresa ou espaços adicionais).

## Executar

Na pasta do projeto:

```bash
python -m http.server 8765
```

Abra `http://localhost:8765/` no computador. Para testar no celular na mesma rede Wi‑Fi, abra `http://IP_DO_COMPUTADOR:8765/` (o servidor deve estar acessível na rede). A câmera/seleção de arquivos do navegador pode variar e certos recursos móveis exigem HTTPS; para uso fora da rede local é preciso hospedar em HTTPS.

## O que já funciona

- Fluxo de captura em duas etapas: **tirar foto ou escolher arquivo primeiro**, ler o documento localmente e conferir a ficha preenchida antes de salvar. A câmera depende do suporte do navegador/dispositivo.
- OCR de JPG/PNG/WebP e PDF escaneado com Tesseract.js; PDF com camada de texto é lido diretamente com PDF.js. Os arquivos de OCR ficam hospedados junto ao site; a nota e o texto extraído não são enviados a um serviço de leitura.
- Para a nota de teste, extrai produto, modelo, fabricante, loja, data, preço, número da fatura, EAN e número de série. O reconhecimento varia conforme layout e qualidade da foto; nenhum campo é considerado confirmado sem revisão.
- Layout adaptado a celular e desktop; cadastro, edição, busca e filtros por espaço.
- Anexo de um comprovante JPG/PNG/WebP/HEIC/PDF por produto, armazenado no IndexedDB do navegador (até 12 MB por arquivo).
- Link de manual informado manualmente; data de garantia informada pelo usuário, sem cálculo automático.
- Criação de espaços adicionais; exclusão de produto e respectivo comprovante.

## Limites importantes

- **Dados locais neste navegador/dispositivo.** Não há login, backup, sincronização ou compartilhamento real. Limpar os dados do navegador remove produtos e comprovantes; não use como único arquivo de documentos importantes.
- O OCR é uma proposta para **um produto por vez**; notas com vários itens mostram aviso e deixam EAN/série em branco para conferência. Fotos desfocadas, HEIC não suportado pelo navegador, formatos desconhecidos e notas com layout diferente podem exigir preenchimento manual. PDF é limitado às três primeiras páginas.
- Ainda não existem busca online de manuais, garantia do fabricante, importação de e-mail, chat com IA nem consulta de preço. Esses recursos não são simulados.
- Espaços são etiquetas de organização, não controle de acesso. Não guarde comprovantes sensíveis em dispositivo compartilhado nesta fase.
- O prazo de garantia é digitado pelo usuário e não comprova cobertura legal ou comercial.

## Testes

```bash
node --test tests/*.test.mjs
node --check app.mjs && node --check model.mjs && node --check receipt.mjs && node --check ocr.mjs
```

Próxima fase: ampliar o parser para vários layouts e produtos por nota; depois integrar pesquisa de documentação oficial, autenticação e permissões reais por espaço, backend com armazenamento seguro e cópias de segurança.
