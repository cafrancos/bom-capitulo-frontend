import api from "./api";
import { adminAuthHeader } from "./adminAuthService";

// RNF0044 - chatbot de recomendação personalizada com IA generativa
// (Google Gemma: ajuste fino no Kaggle, execução local no Ollama)

export type ChatFeedback = "USEFUL" | "NOT_USEFUL";

export interface ChatBook {
  id: number;
  title: string;
  author: string;
  category: string;
  price: number;
}

export interface ChatReply {
  id: number;
  answer: string;
  books: ChatBook[];
  tunedModel: boolean;
  guardrail: string | null;   // regra de guardrail que recusou o pedido (sem consultar o modelo)
  feedback: ChatFeedback | null;
  createdAt: string;
}

// Cliente logado (salvo pelo login), com o token do perfil cliente
export function getLoggedCustomer(): { id: number; name: string; token: string } | null {
  try {
    const stored = sessionStorage.getItem("customer");
    const customer = stored ? JSON.parse(stored) : null;
    return customer?.id && customer?.token ? customer : null;
  } catch {
    return null;
  }
}

function customerAuthHeader(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` };
}

export const sendChatMessage = async (
  customer: { id: number; token: string }, message: string, sessionId: string,
): Promise<ChatReply> => {
  const response = await api.post(`/customers/${customer.id}/chat`, { message, sessionId }, {
    headers: customerAuthHeader(customer.token),
  });
  return response.data;
};

export const rateChatMessage = async (
  customer: { id: number; token: string }, messageId: number, feedback: ChatFeedback,
): Promise<void> => {
  await api.patch(`/customers/${customer.id}/chat/${messageId}/feedback`, { feedback }, {
    headers: customerAuthHeader(customer.token),
  });
};

// ── Administrador: feedback registrado e ajuste fino do modelo ──

export interface TrainingRun {
  id: number;
  status: "RUNNING" | "SUCCEEDED" | "FAILED";
  trigger: "MANUAL" | "AUTO";
  baseModel: string;
  jobName: string | null;
  jobUrl: string | null;
  datasetPath: string | null;
  tunedModel: string | null;
  metrics: { trainLoss: number; validationLoss?: number; epochs: number } | null;
  dataCutoff: string;
  ordersUsed: number;
  feedbackUsed: number;
  trainingExamples: number;
  validationExamples: number;
  salesExamples: number;
  feedbackExamples: number;
  catalogExamples: number;
  guardrailExamples: number;
  error: string | null;
  createdAt: string;
  finishedAt: string | null;
}

export interface TrainingStatus {
  baseModel: string;          // modelo no Ollama (ex.: gemma3:1b)
  tuningBaseModel: string;    // modelo ajustado no Kaggle (ex.: unsloth/gemma-3-1b-it)
  activeModel: { model: string; tuned: boolean; trainingRunId: number | null };
  ollama: { running: boolean; baseModelInstalled: boolean; models: string[] };
  trainingUnavailableReason: string | null;
  kaggleUrl: string | null;
  autoRetrain: boolean;
  retrainThreshold: number;
  pendingData: { since: string | null; orders: number; feedback: number; total: number };
  minTrainingExamples: number;
  runs: TrainingRun[];
}

export interface DatasetPreview {
  stats: {
    salesExamples: number;
    feedbackExamples: number;
    catalogExamples: number;
    guardrailExamples: number;
    ordersUsed: number;
    feedbackUsed: number;
    usefulFeedback: number;
    notUsefulFeedback: number;
    discardedFeedback: number;
  };
  trainingExamples: number;
  validationExamples: number;
  sample: { source: "SALES" | "FEEDBACK" | "CATALOG" | "GUARDRAIL"; user: string; model: string }[];
}

export interface FeedbackList {
  totals: { messages: number; useful: number; notUseful: number };
  messages: {
    id: number;
    question: string;
    answer: string;
    feedback: ChatFeedback;
    feedbackAt: string;
    model: string;
    trainingRunId: number | null;
    customer: { id: number; name: string; email: string };
  }[];
}

export const getTrainingStatus = async (): Promise<TrainingStatus> => {
  const response = await api.get("/admin/chatbot/training", { headers: adminAuthHeader() });
  return response.data;
};

export const startTraining = async (): Promise<TrainingRun> => {
  const response = await api.post("/admin/chatbot/training", {}, { headers: adminAuthHeader() });
  return response.data;
};

export const getDatasetPreview = async (): Promise<DatasetPreview> => {
  const response = await api.get("/admin/chatbot/training/dataset", { headers: adminAuthHeader() });
  return response.data;
};

// Baixa o dataset completo (JSONL, formato de conversa usado no ajuste fino)
export const downloadDataset = async (): Promise<void> => {
  const response = await api.get("/admin/chatbot/training/dataset.jsonl", {
    headers: adminAuthHeader(),
    responseType: "blob",
  });
  const url = URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = url;
  link.download = "chatbot-dataset.jsonl";
  link.click();
  URL.revokeObjectURL(url);
};

export const getChatFeedback = async (): Promise<FeedbackList> => {
  const response = await api.get("/admin/chatbot/feedback", { headers: adminAuthHeader() });
  return response.data;
};
