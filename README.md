# Bom Capítulo — Front-end

Interface web do e-commerce de livros Bom Capítulo (Laboratório de Engenharia de Software, Fatec).
A API fica no repositório [bom-capitulo-api](https://github.com/cafrancos/bom-capitulo-api). Suba a API antes
deste projeto, seguindo o README de lá (banco de dados, `.env` e Ollama).

## Tecnologias e versões

| Ferramenta | Versão usada | Uso |
|---|---|---|
| Node.js | 24.15 | execução e build |
| React | 19 | interface |
| TypeScript | 6.0 | linguagem |
| Vite | 8 | servidor de desenvolvimento e build |
| React Router | 7 | rotas |
| Axios | 1.20 | chamadas à API |
| React Google Charts | 5.2 | gráfico da análise de vendas |
| Cypress | 16 | testes automatizados de interface |

## 1. Configuração

```bash
git clone https://github.com/cafrancos/bom-capitulo-frontend.git
cd bom-capitulo-frontend
npm install
cp .env.example .env      # no Windows (PowerShell): copy .env.example .env
```

`VITE_API_URL` aponta para a API (padrão `http://localhost:3000`).

## 2. Executar

```bash
npm run dev
```

Acesse `http://localhost:5173`.

- **Cliente:** entre com o código de cliente e a senha (ex.: código `2`, senha `Senha@123`, na base da entrega).
- **Administrador:** acesse `/admin` e entre com `admin` / `Admin@123`.

## 3. Testes automatizados (Cypress)

Com a API e o front-end rodando:

```bash
npx cypress open          # abre o Cypress com o navegador visível, para executar cenário a cenário
npm run cy:run            # executa todos os cenários e mostra o resumo no terminal
npm run cy:entrega        # compra, pagamento, status e troca (cypress/e2e/entrega-20-10)
npm run cy:analise        # análise de vendas (cypress/e2e/analise-vendas)
```

As tarefas do Cypress acessam o banco com as credenciais de `../bom-capitulo-api/.env` (ou do arquivo indicado
em `API_ENV_FILE`).

Cenários (pasta `cypress/e2e`):

- `analise-vendas/`: gráfico por categoria, comparação, alteração do período, status considerados, acesso
  restrito ao administrador e tempo de resposta.
- `cliente/`: cadastro, inativação, consulta e alteração do cliente.
- `entrega-20-10/`: compra com um e dois cartões, cupom promocional, cupons acima do valor, compra reprovada,
  expiração do bloqueio do carrinho, fluxo do administrador, regras da troca e uso do cupom de troca.
- `pedidos/`: status da compra, criação do pedido, cupons, devolução e troca.

O Cypress executa as pastas e os arquivos em ordem alfabética; os números no início dos nomes mantêm essa ordem.

## 4. Publicação (deploy)

```bash
npm ci
npm run build             # gera a pasta dist/
```

Defina `VITE_API_URL` com o endereço público da API **antes** do build e publique a pasta `dist/` em qualquer
servidor de arquivos estáticos (Nginx, Vercel, Netlify etc.), redirecionando as rotas para `index.html`.

## Estrutura

```
src/
  pages/        telas (catálogo, carrinho, pagamento, pedidos, conta, admin)
  components/   componentes (chatbot, painel administrativo, análise de vendas, cadastro de livros)
  services/     chamadas à API
  context/      estado compartilhado (carrinho, catálogo)
  hooks/        hooks reutilizáveis
  types/        tipos de dados
cypress/        testes automatizados de interface
```
