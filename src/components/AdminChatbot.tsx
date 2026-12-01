import { useEffect, useState } from "react";
import adminStyles from "../styles/Admin.module.css";
import styles from "../styles/AdminChatbot.module.css";
import { apiErrorMessage } from "../services/orderService";
import {
  getTrainingStatus, startTraining, getDatasetPreview, downloadDataset, getChatFeedback,
  type TrainingStatus, type DatasetPreview, type FeedbackList, type TrainingRun,
} from "../services/chatbotService";

// RNF0044 - acompanhamento do chatbot: integração com o Gemma, feedback registrado e ajuste fino do modelo

const SOURCE_LABELS = { SALES: "Vendas", FEEDBACK: "Feedback", CATALOG: "Catálogo", GUARDRAIL: "Guardrails" } as const;
const RUN_STATUS: Record<TrainingRun["status"], { label: string; className: string }> = {
  RUNNING: { label: "Em andamento", className: adminStyles.statusProcessing },
  SUCCEEDED: { label: "Concluído", className: adminStyles.statusDelivered },
  FAILED: { label: "Falhou", className: adminStyles.statusCancelled },
};

function formatDate(value: string | null): string {
  return value ? new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";
}

function AdminChatbot() {
  const [status, setStatus] = useState<TrainingStatus | null>(null);
  const [dataset, setDataset] = useState<DatasetPreview | null>(null);
  const [feedback, setFeedback] = useState<FeedbackList | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey(key => key + 1);

  // Carrega a situação do ajuste fino, o dataset e o feedback ao abrir a aba e após cada ação
  useEffect(() => {
    async function load() {
      try {
        const [loadedStatus, loadedDataset, loadedFeedback] = await Promise.all([
          getTrainingStatus(), getDatasetPreview(), getChatFeedback(),
        ]);
        setStatus(loadedStatus);
        setDataset(loadedDataset);
        setFeedback(loadedFeedback);
        setError(null);
      } catch (err) {
        setError(apiErrorMessage(err, "Não foi possível carregar os dados do chatbot."));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [reloadKey]);

  // Enquanto um ajuste fino está em andamento, atualiza a situação a cada 30 segundos
  const running = status?.runs.some(run => run.status === "RUNNING") ?? false;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setReloadKey(key => key + 1), 30_000);
    return () => clearInterval(timer);
  }, [running]);

  async function handleStartTraining() {
    setStarting(true);
    setMessage(null);
    try {
      const run = await startTraining();
      setMessage(run.status === "FAILED"
        ? `O ajuste fino #${run.id} não pôde ser iniciado: ${run.error}`
        : `Ajuste fino #${run.id} enviado ao Kaggle com ${run.trainingExamples} exemplos. ` +
          "Quando o treinamento terminar, o modelo ajustado é baixado para o Ollama e passa a responder no chat.");
      reload();
    } catch (err) {
      setMessage(apiErrorMessage(err, "Não foi possível iniciar o ajuste fino."));
    } finally {
      setStarting(false);
    }
  }

  if (loading) return <p className={adminStyles.noData}>Carregando...</p>;
  if (error || !status || !dataset || !feedback) {
    return <p className={adminStyles.noData}>{error ?? "Sem dados."}</p>;
  }

  const activeRun = status.runs.find(run => run.id === status.activeModel.trainingRunId);

  return (
    <div data-testid="admin-chatbot">
      <div className={adminStyles.toolbar}>
        <span className={adminStyles.resultCount}>
          Chatbot de recomendação personalizada com IA generativa (RNF0044)
        </span>
        <button className={adminStyles.ghostButton} onClick={() => { setLoading(true); reload(); }}>Atualizar</button>
      </div>

      <div className={styles.grid}>
        {/* Integração com a IA generativa */}
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Integração com o Google Gemma</h2>
          <div className={styles.facts}>
            <div>
              <p className={adminStyles.infoLabel}>Modelo base (Ollama)</p>
              <p className={`${adminStyles.infoValue} ${styles.mono}`}>{status.baseModel}</p>
            </div>
            <div>
              <p className={adminStyles.infoLabel}>Modelo em uso no chat</p>
              <p className={adminStyles.infoValue}>
                {status.activeModel.tuned ? `Modelo ajustado #${status.activeModel.trainingRunId}` : "Modelo base (ainda sem ajuste fino)"}
              </p>
            </div>
            <div>
              <p className={adminStyles.infoLabel}>Ollama</p>
              <p className={status.ollama.running && status.ollama.baseModelInstalled ? styles.ok : adminStyles.infoValue}>
                {!status.ollama.running ? "Não está rodando" : status.ollama.baseModelInstalled ? "Rodando" : "Rodando, sem o modelo base"}
              </p>
            </div>
          </div>
          {status.activeModel.tuned && (
            <>
              <p className={adminStyles.infoLabel}>Modelo ajustado no Ollama</p>
              <p className={`${adminStyles.infoValue} ${styles.mono}`}>{status.activeModel.model}</p>
              {activeRun && (
                <p className={styles.hint}>
                  Treinado em {formatDate(activeRun.finishedAt)} a partir do {activeRun.baseModel}, com {activeRun.trainingExamples} exemplos
                  {activeRun.metrics ? ` (loss no treino: ${activeRun.metrics.trainLoss.toFixed(3)}` +
                    (activeRun.metrics.validationLoss != null ? `, na validação: ${activeRun.metrics.validationLoss.toFixed(3)})` : ")") : ""}.
                </p>
              )}
            </>
          )}
          {!status.ollama.running && <p className={styles.warning}>Abra o Ollama no computador para o chatbot responder.</p>}
          {status.ollama.running && !status.ollama.baseModelInstalled && (
            <p className={styles.warning}>Baixe o modelo base com o comando: ollama pull {status.baseModel}</p>
          )}
          {status.trainingUnavailableReason && <p className={styles.warning}>{status.trainingUnavailableReason}</p>}
          {status.kaggleUrl && (
            <p className={styles.hint}>
              Ajuste fino: {status.tuningBaseModel} no Kaggle (GPU T4) ·{" "}
              <a href={status.kaggleUrl} target="_blank" rel="noreferrer">abrir notebook</a>
            </p>
          )}
        </div>

        {/* Personalização contínua */}
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Personalização contínua</h2>
          <p className={styles.hint}>
            {status.pendingData.since
              ? `Novos dados desde o último ajuste fino (dados até ${formatDate(status.pendingData.since)}):`
              : "O modelo ainda não foi ajustado. Dados disponíveis para o primeiro ajuste fino:"}
          </p>
          <div className={styles.facts}>
            <div>
              <p className={adminStyles.infoLabel}>Novas compras</p>
              <p className={styles.bigNumber}>{status.pendingData.orders}</p>
            </div>
            <div>
              <p className={adminStyles.infoLabel}>Novas avaliações</p>
              <p className={styles.bigNumber}>{status.pendingData.feedback}</p>
            </div>
            <div>
              <p className={adminStyles.infoLabel}>Limite para retreinar</p>
              <p className={styles.bigNumber}>{status.retrainThreshold}</p>
            </div>
          </div>
          <p className={styles.hint}>
            {status.autoRetrain
              ? `Retreino automático ativo: quando novas compras + novas avaliações chegarem a ${status.retrainThreshold}, um novo ajuste fino é iniciado com todos os dados.`
              : "Retreino automático inativo."}
          </p>
          <div className={styles.actions}>
            <button
              className={adminStyles.actionButton}
              disabled={starting || running || status.trainingUnavailableReason !== null}
              onClick={handleStartTraining}
            >
              {starting ? "Iniciando..." : running ? "Ajuste fino em andamento" : "Treinar modelo agora"}
            </button>
          </div>
          {message && <p className={styles.hint} role="status" style={{ marginTop: 12 }}>{message}</p>}
        </div>
      </div>

      {/* Dados de treinamento */}
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Dados de treinamento (vendas + feedback)</h2>
        <p className={styles.hint}>
          Cada exemplo é uma conversa: o perfil de compras do cliente com a mensagem dele e a resposta esperada.
          Vendas: para cada compra, o perfil com as compras anteriores aprende o livro que o cliente comprou em seguida.
          Feedback: respostas úteis entram como estão e as não úteis viram respostas corrigidas, sem os livros rejeitados.
          Guardrails: pedidos que devem ser recusados (ler dirigindo, livro para animais, destruir livros, pirataria, pedidos de cupom ou desconto, tentativas de mudar as regras do assistente e pedidos de outra coisa que não livros, mesmo misturados com livros).
        </p>
        <div className={styles.facts}>
          <div><p className={adminStyles.infoLabel}>Treino / validação</p><p className={styles.bigNumber}>{dataset.trainingExamples} / {dataset.validationExamples}</p></div>
          <div><p className={adminStyles.infoLabel}>Exemplos de vendas</p><p className={styles.bigNumber}>{dataset.stats.salesExamples}</p></div>
          <div><p className={adminStyles.infoLabel}>Exemplos de feedback</p><p className={styles.bigNumber}>{dataset.stats.feedbackExamples}</p></div>
          <div><p className={adminStyles.infoLabel}>Exemplos do catálogo</p><p className={styles.bigNumber}>{dataset.stats.catalogExamples}</p></div>
          <div><p className={adminStyles.infoLabel}>Exemplos de guardrails</p><p className={styles.bigNumber}>{dataset.stats.guardrailExamples}</p></div>
          <div><p className={adminStyles.infoLabel}>Compras usadas</p><p className={styles.bigNumber}>{dataset.stats.ordersUsed}</p></div>
          <div><p className={adminStyles.infoLabel}>Avaliações (útil / não útil)</p><p className={styles.bigNumber}>{dataset.stats.usefulFeedback} / {dataset.stats.notUsefulFeedback}</p></div>
        </div>
        <div className={styles.actions}>
          <button className={adminStyles.ghostButton} onClick={() => downloadDataset().catch(() => setMessage("Não foi possível baixar o dataset."))}>
            Baixar dataset (JSONL)
          </button>
        </div>
        {dataset.sample.map((example, index) => (
          <div key={index} className={styles.example}>
            <span className={`${styles.sourceBadge} ${styles[`source${example.source}`]}`}>{SOURCE_LABELS[example.source]}</span>
            <p className={styles.exampleText}>{example.user}</p>
            <p className={adminStyles.infoLabel}>Resposta esperada</p>
            <p className={styles.exampleAnswer}>{example.model}</p>
          </div>
        ))}
      </div>

      {/* Histórico dos ajustes finos */}
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Histórico de ajustes finos</h2>
        {status.runs.length === 0 ? (
          <p className={styles.hint}>Nenhum ajuste fino realizado ainda.</p>
        ) : (
          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>#</th><th>Início</th><th>Status</th><th>Origem</th><th>Exemplos (treino/val.)</th>
                  <th>Vendas / feedback / catálogo / guardrails</th><th>Fim</th><th>Loss (treino / val.)</th><th>Modelo ajustado / erro</th>
                </tr>
              </thead>
              <tbody>
                {status.runs.map(run => (
                  <tr key={run.id}>
                    <td>{run.id}</td>
                    <td>{formatDate(run.createdAt)}</td>
                    <td><span className={`${adminStyles.statusBadge} ${RUN_STATUS[run.status].className}`}>{RUN_STATUS[run.status].label}</span></td>
                    <td>{run.trigger === "AUTO" ? "Automático" : "Manual"}</td>
                    <td>{run.trainingExamples} / {run.validationExamples}</td>
                    <td>{run.salesExamples} / {run.feedbackExamples} / {run.catalogExamples} / {run.guardrailExamples}</td>
                    <td>{formatDate(run.finishedAt)}</td>
                    <td>
                      {run.metrics
                        ? `${run.metrics.trainLoss.toFixed(3)} / ${run.metrics.validationLoss != null ? run.metrics.validationLoss.toFixed(3) : "—"}`
                        : "—"}
                    </td>
                    <td className={styles.mono}>
                      {run.error ?? run.tunedModel ?? (run.status === "RUNNING" ? "Treinando no Kaggle..." : "—")}
                      {run.jobUrl && <> · <a href={run.jobUrl} target="_blank" rel="noreferrer">log</a></>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Feedback registrado */}
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Feedback registrado no chat</h2>
        <div className={styles.facts}>
          <div><p className={adminStyles.infoLabel}>Respostas do chatbot</p><p className={styles.bigNumber}>{feedback.totals.messages}</p></div>
          <div><p className={adminStyles.infoLabel}>Úteis</p><p className={styles.bigNumber}>{feedback.totals.useful}</p></div>
          <div><p className={adminStyles.infoLabel}>Não úteis</p><p className={styles.bigNumber}>{feedback.totals.notUseful}</p></div>
        </div>
        {feedback.messages.length === 0 ? (
          <p className={styles.hint}>Nenhuma resposta avaliada ainda.</p>
        ) : (
          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr><th>Avaliada em</th><th>Cliente</th><th>Pergunta</th><th>Resposta</th><th>Avaliação</th><th>Modelo</th></tr>
              </thead>
              <tbody>
                {feedback.messages.map(item => (
                  <tr key={item.id} data-message-id={item.id}>
                    <td>{formatDate(item.feedbackAt)}</td>
                    <td>{item.customer.name} (#{item.customer.id})</td>
                    <td>{item.question}</td>
                    <td className={styles.answerCell}>{item.answer}</td>
                    <td>
                      <span className={`${adminStyles.statusBadge} ${item.feedback === "USEFUL" ? adminStyles.statusDelivered : adminStyles.statusCancelled}`}>
                        {item.feedback === "USEFUL" ? "Útil" : "Não útil"}
                      </span>
                    </td>
                    <td>{item.model === "guardrail" ? "Guardrail" : item.trainingRunId ? `Ajustado #${item.trainingRunId}` : "Base"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminChatbot;
