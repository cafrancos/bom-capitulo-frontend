import { defineConfig } from "cypress";
import pg from "pg";

// Conexão com o banco usada pelas tarefas abaixo: mesmas credenciais do back (bom-capitulo-api/.env)
function databaseClient() {
  process.loadEnvFile(process.env.API_ENV_FILE ?? "../bom-capitulo-api/.env");
  return new pg.Client({
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT ?? 5432),
    user: process.env.DB_USER, password: process.env.DB_PASS, database: process.env.DB_NAME,
  });
}

export default defineConfig({
  e2e: {
    baseUrl: "http://localhost:5173",
    // Tamanho da tela simulada (padrão do Cypress: 1000 x 660, que fica pequeno na apresentação)
    viewportWidth: 1366,
    viewportHeight: 768,
    expose: {
      apiUrl: "http://localhost:3000",
      // Pausa entre passos para acompanhar a suíte rodando ao vivo (apresentação).
      // Ajuste esse único valor para mudar o ritmo em todos os specs de interface.
      readingPauseMs: 100,
    },
    setupNodeEvents(on) {
      on("task", {
        // Apaga as compras ENTREGUE do mês atual (horário de Brasília) feitas pelos clientes que os
        // testes criam (e-mail seed_...@email.com), para o gráfico do mês começar zerado.
        // Compras de clientes reais não são apagadas. Retorna quantas compras foram apagadas.
        async clearCurrentMonthTestSales() {
          const client = databaseClient();
          await client.connect();
          try {
            const testSales = `
              SELECT o.id FROM orders o JOIN customers c ON c.id = o."customerId"
               WHERE o.status = 'DELIVERED'
                 AND c.email LIKE 'seed\\_%@email.com'
                 AND date_trunc('month', (o."createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'America/Sao_Paulo')
                   = date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo')`;
            await client.query("BEGIN");
            await client.query(`DELETE FROM exchange_requests WHERE "orderId" IN (${testSales})`);
            const { rowCount } = await client.query(`DELETE FROM orders WHERE id IN (${testSales})`);
            await client.query("COMMIT");
            return rowCount ?? 0;
          } catch (error) {
            await client.query("ROLLBACK");
            throw error;
          } finally {
            await client.end();
          }
        },
      });
    },
  },
});
