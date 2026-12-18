# Acervo — protótipo web responsivo

Primeira versão funcional para testar o cadastro manual de produtos e comprovantes em espaços (Pessoal, Família, Empresa ou espaços adicionais).

## Executar

Na pasta do projeto:

```bash
python -m http.server 8765
```

Abra `http://localhost:8765/` no computador. Para testar no celular na mesma rede Wi‑Fi, abra `http://IP_DO_COMPUTADOR:8765/` (o servidor deve estar acessível na rede). A câmera/seleção de arquivos do navegador pode variar e certos recursos móveis exigem HTTPS; para uso fora da rede local é preciso hospedar em HTTPS.

## O que já funciona

- Fluxo de captura em duas etapas: **tirar foto ou escolher arquivo primeiro**, depois completar a ficha do produto. A câmera depende do suporte do navegador/dispositivo.
- Layout adaptado a celular e desktop; cadastro, edição, busca e filtros por espaço.
- Anexo de um comprovante JPG/PNG/WebP/HEIC/PDF por produto, armazenado no IndexedDB do navegador (até 12 MB por arquivo).
- Link de manual informado manualmente; data de garantia informada pelo usuário, sem cálculo automático.
- Criação de espaços adicionais; exclusão de produto e respectivo comprovante.

## Limites importantes

- **Dados locais neste navegador/dispositivo.** Não há login, backup, sincronização ou compartilhamento real. Limpar os dados do navegador remove produtos e comprovantes; não use como único arquivo de documentos importantes.
- Não existe leitura automática/OCR, busca de manuais, importação de e-mail, chat com IA nem consulta de preço. Esses recursos aparecem apenas como próximos passos, não como funcionalidades simuladas.
- Espaços são etiquetas de organização, não controle de acesso. Não guarde comprovantes sensíveis em dispositivo compartilhado nesta fase.
- O prazo de garantia é digitado pelo usuário e não comprova cobertura legal ou comercial.

## Testes

```bash
node --test tests/*.test.mjs
node --check app.mjs && node --check model.mjs
```

Próxima fase: autenticação e permissões reais por espaço, backend com armazenamento seguro e cópias de segurança; depois OCR e caixa de entrada de notas com aprovação antes de compartilhar.
