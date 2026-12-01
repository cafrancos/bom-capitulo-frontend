import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import styles from "../styles/Chatbot.module.css";
import { apiErrorMessage } from "../services/orderService";
import {
  getLoggedCustomer, sendChatMessage, rateChatMessage, type ChatBook, type ChatFeedback,
} from "../services/chatbotService";

// RNF0044 - chatbot de recomendação personalizada (IA generativa Google Gemma)

interface Message {
  sender: "user" | "bot";
  text: string;
  id?: number;              // respostas da IA: id usado para registrar a avaliação
  books?: ChatBook[];       // livros do catálogo citados na resposta
  feedback?: ChatFeedback | null;
  error?: boolean;
}

const SUGGESTIONS = [
  "Me recomende um livro",
  "Quero um livro de suspense",
  "Do que fala A Biblioteca da Meia-Noite?",
];

// Uma conversa por aba: o chatbot considera as mensagens anteriores da mesma conversa
function chatSessionId(): string {
  try {
    let id = sessionStorage.getItem("chatSessionId");
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem("chatSessionId", id);
    }
    return id;
  } catch {
    return "default";
  }
}

function brl(value: number): string {
  return `R$ ${value.toFixed(2).replace(".", ",")}`;
}

// O chatbot é do perfil cliente: só aparece para o cliente logado
function Chatbot() {
  const customer = getLoggedCustomer();
  if (!customer) return null;
  // key: ao trocar de cliente a conversa recomeça
  return <ChatWindow key={customer.id} customer={customer} />;
}

function ChatWindow({ customer }: { customer: { id: number; name: string; token: string } }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { sender: "bot", text: `Olá, ${customer.name.split(" ")[0]}! Sou o assistente da Bom Capítulo. Posso recomendar livros com base nas suas compras, ajudar a encontrar um título ou tirar dúvidas sobre os livros.` },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [tunedModel, setTunedModel] = useState<boolean | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending, isOpen]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || sending) return;

    setMessages(current => [...current, { sender: "user", text: message }]);
    setInput("");
    setSending(true);
    try {
      const reply = await sendChatMessage(customer, message, chatSessionId());
      setTunedModel(reply.tunedModel);
      setMessages(current => [...current, {
        sender: "bot", text: reply.answer, id: reply.id, books: reply.books, feedback: null,
      }]);
    } catch (err) {
      setMessages(current => [...current, {
        sender: "bot", error: true,
        text: apiErrorMessage(err, "Não foi possível falar com o assistente. Tente novamente."),
      }]);
    } finally {
      setSending(false);
    }
  }

  // RNF0044 item 3 - avaliação da resposta (útil / não útil), usada no ajuste fino do modelo
  async function rate(messageId: number, feedback: ChatFeedback) {
    const previous = messages.find(m => m.id === messageId)?.feedback ?? null;
    setMessages(current => current.map(m => (m.id === messageId ? { ...m, feedback } : m)));
    try {
      await rateChatMessage(customer, messageId, feedback);
    } catch {
      setMessages(current => current.map(m => (m.id === messageId ? { ...m, feedback: previous } : m)));
    }
  }

  return (
    <>
      <button className={styles.chatButton} onClick={() => setIsOpen(!isOpen)} aria-label="Assistente virtual">
        {isOpen ? "✕" : "💬"}
      </button>

      {isOpen && (
        <div className={styles.chatWindow} data-testid="chatbot">
          <div className={styles.chatHeader}>
            <div>
              <span>Assistente Bom Capítulo</span>
              <span className={styles.chatHeaderSub}>
                IA generativa Google Gemma{tunedModel ? " · modelo ajustado" : ""}
              </span>
            </div>
            <button className={styles.closeButton} onClick={() => setIsOpen(false)}>✕</button>
          </div>

          <div className={styles.chatMessages}>
            {messages.map((msg, index) => (
              <div key={index} className={msg.sender === "user" ? styles.messageUserRow : styles.messageBotRow}>
                <div className={styles.messageColumn}>
                  <div className={
                    msg.sender === "user" ? styles.messageBubbleUser
                      : msg.error ? styles.messageBubbleError : styles.messageBubbleBot
                  }>
                    {msg.text}
                  </div>

                  {msg.books && msg.books.length > 0 && (
                    <div className={styles.bookCards}>
                      {msg.books.map(book => (
                        <Link key={book.id} to={`/livro/${book.id}`} className={styles.bookCard}>
                          <span className={styles.bookCardTitle}>{book.title}</span>
                          <span className={styles.bookCardMeta}>{book.author} · {book.category}</span>
                          <span className={styles.bookCardPrice}>{brl(book.price)}</span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {msg.id !== undefined && (
                    <div className={styles.feedbackRow}>
                      <span>{msg.feedback ? "Obrigado pela avaliação!" : "Esta resposta foi útil?"}</span>
                      <button
                        className={`${styles.feedbackButton} ${msg.feedback === "USEFUL" ? styles.feedbackSelected : ""}`}
                        onClick={() => rate(msg.id!, "USEFUL")}
                        aria-pressed={msg.feedback === "USEFUL"}
                      >
                        👍 Útil
                      </button>
                      <button
                        className={`${styles.feedbackButton} ${msg.feedback === "NOT_USEFUL" ? styles.feedbackSelectedBad : ""}`}
                        onClick={() => rate(msg.id!, "NOT_USEFUL")}
                        aria-pressed={msg.feedback === "NOT_USEFUL"}
                      >
                        👎 Não útil
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {messages.length === 1 && !sending && (
              <div className={styles.suggestions}>
                {SUGGESTIONS.map(suggestion => (
                  <button key={suggestion} className={styles.suggestionChip} onClick={() => send(suggestion)}>
                    {suggestion}
                  </button>
                ))}
              </div>
            )}

            {sending && (
              <div className={styles.messageBotRow}>
                <div className={styles.messageBubbleBot}>Digitando...</div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className={styles.chatInputRow}>
            <input
              className={styles.chatInput}
              placeholder="Digite sua mensagem..."
              value={input}
              maxLength={1000}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send(input)}
            />
            <button className={styles.sendButton} onClick={() => send(input)} disabled={sending || !input.trim()}>
              Enviar
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default Chatbot;
