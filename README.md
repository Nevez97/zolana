# Zolana

Comparador e simulador de depósitos a prazo em Angola.

## Como funciona

| Pasta | O que tem |
| --- | --- |
| `dados/` | Depósitos, bancos, inflação e histórico de taxas. É a única fonte do site. |
| `src/` | Ecrãs, estilo e motor de cálculo. |
| `robo/` | Leitor dos sites dos bancos, que só corre à mão. |
| `construir.mjs` | Junta tudo e gera o site em `dist/`. |

```
npm ci
npm test
npm run ver              # http://localhost:4173
node robo/correr.mjs --ensaio   # lê os bancos sem gravar nada
```

## Actualizar as taxas

Não há leituras programadas. Quando um banco muda uma taxa, corrige-se à mão (ver abaixo) ou corre-se `.github/workflows/taxas.yml` em Actions, com Run workflow. Esse robô:

1. Lê a fonte de cada depósito.
2. Se as taxas são as mesmas, actualiza a data de leitura.
3. Se só mudou uma taxa e o resto do trecho é igual, aplica-a e regista-a em `dados/historico.json`.
4. Em qualquer outro caso mantém a taxa antiga, tira o depósito do site e abre um aviso em Issues.
5. Corre os testes. Se falharem, não grava nada.

Alguns bancos recusam leituras automáticas ou publicam PDF em imagem. Esses aparecem em `robo/relatorio.md` como "sem leitura automática" e precisam de leitura assistida. Para as fichas técnicas em PDF da Caixa Angola, `robo/ler-no-navegador.js` lê o texto a partir de uma página do banco aberta no navegador.

Campos especiais em `dados/depositos.json`: `ur` é o documento oficial que o robô lê quando a página só tem a ligação para ele; `req` é uma condição de acesso (`premium`, `salario` ou `menor`); `duv` marca uma taxa duvidosa; `pag` diz quando o banco paga os juros (`i` no início, `d`, `w`, `m` e `t` todos os dias, semanas, meses e trimestres, `mi` no início de cada mês) e só se põe quando não é no vencimento. Uma data em `conf` ("Ficha de março de 2023") conta para a idade do documento.

O site só publica o que está confirmado. Ficam de fora os depósitos com `rever`, `duv` ou documento com mais de 18 meses, e a lista de trabalho `falta` em `dados/geral.json`. A escolha é feita ao construir. Na lista vêm primeiro os abertos à pessoa e depois os que pedem condição.

## Corrigir uma taxa à mão

Em `dados/depositos.json`, muda `tx` (prazo em dias e taxa anual bruta), põe a data de hoje em `lido`, apaga `"rever":true` se existir e acrescenta a mudança a `dados/historico.json`.

## Pôr no ar

O alojamento é a Cloudflare, ligada a este repositório: cada gravação no ramo principal actualiza o site.

1. Cloudflare, Workers & Pages, Create application, GitHub, escolher `zolana`.
2. Nome `zolana`, Build command `npm run build`, Deploy command `npx wrangler deploy`.
3. Pôr o endereço final em `config.json`.

`"indexar": false` impede o Google de mostrar o site. Muda para `true` no lançamento.

## Carteira e login

O servidor (`servidor/index.js`) só responde em `/conta/*`. Trata do login com Google e Microsoft e guarda as Carteiras encriptadas (AES-256-GCM, uma chave por conta) na base de dados D1 `zolana-carteira`, criada na primeira publicação.

Precisa destes segredos no painel da Cloudflare (Workers > zolana > Settings > Variables and Secrets). Nunca os ponhas no repositório.

| Segredo | O que é |
|---|---|
| `CARTEIRA_CHAVE` | Texto ao acaso com pelo menos 32 caracteres. Guarda uma cópia: se se perder ou mudar, as Carteiras deixam de abrir |
| `GOOGLE_ID`, `GOOGLE_SEGREDO` | Cliente OAuth do Google, com o endereço de retorno `https://zolana.nevesfpk.workers.dev/conta/volta/google` |
| `MICROSOFT_ID`, `MICROSOFT_SEGREDO` | Registo na Microsoft, com `https://zolana.nevesfpk.workers.dev/conta/volta/microsoft` |


Os avisos de "Esta taxa mudou?" lêem-se em `/conta/taxas`. Não mudam o site: servem de lista de trabalho para a revisão mensal.

Cada botão de entrada só aparece quando as suas chaves e a `CARTEIRA_CHAVE` existem. Para experimentar no computador: põe os mesmos nomes em `.dev.vars` e corre `npm run build && npx wrangler dev`.

## Títulos do Tesouro

`dados/tesouro.json` tem as taxas dos títulos e os custos dos intermediários, com a fonte e a data de leitura de cada um. As contas estão em `src/titulos.js` e o ecrã em `src/tesouro.html` e `src/tesouro.js`.

- Obrigações: taxa, vencimento e mínimo vêm do simulador do Portal do Investidor. Os testes comparam as nossas contas com as desse simulador.
- Bilhetes: taxas da secção "Taxas" da página inicial da BODIVA.
- Um título vencido deixa de aparecer sozinho. Os novos têm de ser acrescentados à mão.
