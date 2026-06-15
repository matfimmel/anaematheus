# Ana e Matheus

PWA em React + TypeScript para organização da casa da Ana Luiza e do Matheus.

## Funcionalidades

- Dashboard com resumo de compras, mercado, tarefas e orçamento.
- Lista Mercado para reposição da casa.
- Casinha do Amor com itens separados entre o que falta comprar e o que já foi comprado.
- Orçamento do casal com receitas, despesas individuais e gastos conjuntos.
- Tarefas por responsável, prioridade e data.
- Persistência local no navegador e backup/importação em JSON.

## Como rodar

```bash
npm install
npm run dev
```

## Supabase

Crie um arquivo `.env` com:

```bash
VITE_SUPABASE_URL=https://mnjotaxtnyvkuzvweovu.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon-public
```

Depois aplique o SQL de `supabase/schema.sql` no SQL Editor do Supabase. Quando as tabelas estiverem vazias, o app cadastra automaticamente os dados iniciais na primeira abertura.

## Build

```bash
npm run build
```

O app final é gerado em `dist`.

## Vercel

Este projeto está preparado para deploy na Vercel com o Project ID:

```bash
VERCEL_PROJECT_ID=prj_1s4woQ36LTmN8psjqIHZOIqaWiKj
```

Depois de autenticar na Vercel, vincule o projeto local ao projeto remoto e publique:

```bash
npx vercel link
npx vercel --prod
```
