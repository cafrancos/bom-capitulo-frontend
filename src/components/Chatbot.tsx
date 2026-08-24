import { useState } from "react";
import { mockBooks } from "../mocks/books";
import styles from "../styles/chatbot.module.css";

interface Message {
  text: string;
  sender: "user" | "bot";
}

// respostas mockadas baseadas em palavras-chave
function getMockResponse(userMessage: string): string {
  const msg = userMessage.toLowerCase();

  // saudações
  if (msg.includes("oi") || msg.includes("olá") || msg.includes("bom dia") || msg.includes("boa tarde")) {
    return "Olá! Sou o assistente da Bom Capítulo. Posso te ajudar a encontrar livros, recomendar títulos por categoria ou tirar dúvidas sobre a loja. O que procura?";
  }

  // busca por categoria
  const categories = ["ficção", "suspense", "finanças", "autoajuda", "clássico"];
  const foundCategory = categories.find(cat => msg.includes(cat));
  if (foundCategory) {
    const booksInCategory = mockBooks.filter(b =>
      b.category.toLowerCase() === foundCategory
    );
    if (booksInCategory.length > 0) {
      const titles = booksInCategory.map(b => `• ${b.title} (${b.author})`).join("\n");
      return `Encontrei estes livros de ${foundCategory}:\n${titles}\n\nQuer saber mais sobre algum deles?`;
    }
    return `Não encontrei livros na categoria "${foundCategory}" no momento.`;
  }

  // recomendação geral
  if (msg.includes("recomen") || msg.includes("sugest") || msg.includes("indicar") || msg.includes("indica")) {
    const random = mockBooks.sort(() => Math.random() - 0.5).slice(0, 3);
    const titles = random.map(b => `• ${b.title} (${b.author})`).join("\n");
    return `Aqui vão algumas sugestões:\n${titles}\n\nPosso filtrar por categoria se preferir!`;
  }

  // busca por autor
  if (msg.includes("autor") || msg.includes("escrit")) {
    return "Pode me dizer o nome do autor que procura? Vou buscar no nosso catálogo.";
  }

  // perguntas sobre a loja
  if (msg.includes("frete") || msg.includes("entrega")) {
    return "O frete é fixo de R$20,00 para todo o Brasil. O prazo de entrega varia conforme a região.";
  }

  if (msg.includes("troca") || msg.includes("devol")) {
    return "Você pode solicitar a troca de um item através da página 'Meus Pedidos', desde que o pedido já tenha sido entregue.";
  }

  if (msg.includes("pagamento") || msg.includes("cartão") || msg.includes("cupom")) {
    return "Aceitamos cartão de crédito (Visa, Mastercard, Elo, American Express) e cupons de troca ou promocionais. Você pode combinar múltiplos cartões e cupons no mesmo pedido.";
  }

  // fora do escopo (limitação que discutimos lá no início!)
  if (msg.includes("carro") || msg.includes("roupa") || msg.includes("comida") || msg.includes("celular")) {
    return "Desculpe, sou especialista apenas em livros! Posso te ajudar a encontrar um bom título para ler. Que tal me contar que tipo de leitura você gosta?";
  }

  // resposta padrão
  return "Posso te ajudar a encontrar livros por categoria, recomendar títulos ou tirar dúvidas sobre a loja. Tente me perguntar algo como 'me recomende um livro' ou 'quero livros de suspense'.";
}

function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { text: "Olá! Sou o assistente da Bom Capítulo. Como posso te ajudar?", sender: "bot" },
  ]);
  const [input, setInput] = useState("");

  function handleSend() {
    if (!input.trim()) return;

    const userMessage: Message = { text: input, sender: "user" };
    const botResponse: Message = { text: getMockResponse(input), sender: "bot" };

    setMessages([...messages, userMessage, botResponse]);
    setInput("");
  }

  return (
    <>
      <button className={styles.chatButton} onClick={() => setIsOpen(!isOpen)}>
        {isOpen ? "✕" : "💬"}
      </button>

      {isOpen && (
        <div className={styles.chatWindow}>
          <div className={styles.chatHeader}>
            <span>Assistente Bom Capítulo</span>
            <button className={styles.closeButton} onClick={() => setIsOpen(false)}>✕</button>
          </div>

          <div className={styles.chatMessages}>
            {messages.map((msg, index) => (
              <div
                key={index}
                className={msg.sender === "user" ? styles.messageUserRow : styles.messageBotRow}
              >
                <div className={msg.sender === "user" ? styles.messageBubbleUser : styles.messageBubbleBot}>
                  {msg.text.split("\n").map((line, i) => (
                    <span key={i}>{line}<br /></span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className={styles.chatInputRow}>
            <input
              className={styles.chatInput}
              placeholder="Digite sua mensagem..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
            />
            <button className={styles.sendButton} onClick={handleSend}>Enviar</button>
          </div>
        </div>
      )}
    </>
  );
}

export default Chatbot;