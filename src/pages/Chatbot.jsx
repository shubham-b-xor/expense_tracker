import { useEffect, useMemo, useRef, useState } from "react";
import Card from "../components/ui/Card";
import Input from "../components/ui/Input";
import Button from "../components/ui/Button";
import { sendChatMessage } from "../services/api";

function renderFormattedText(text) {
  const parts = String(text || "").split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    return <span key={index}>{part}</span>;
  });
}

function ChatMessage({ role, text, isTyping }) {
  const isUser = role === "user";
  return (
    <div className={`chat-message ${isUser ? "chat-user" : "chat-assistant"}`}>
      <div className="chat-role">{isUser ? "You" : "Assistant"}</div>
      <div className="chat-text">
        {renderFormattedText(text)}
        {isTyping && <span className="chat-typing">|</span>}
      </div>
    </div>
  );
}

export default function Chatbot() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hello! I'm the Flowserve assistant. Ask me about products and vendors.",
      isTyping: false,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);

  const scrollToBottom = () => {
    if (!containerRef.current) return;
    containerRef.current.scrollTop = containerRef.current.scrollHeight;
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const simulateTyping = (messageIndex, fullText) => {
    const typingSpeed = 24;
    let current = "";

    const frame = () => {
      if (current.length >= fullText.length) {
        setMessages((prev) =>
          prev.map((m, idx) =>
            idx === messageIndex ? { ...m, text: fullText, isTyping: false } : m
          )
        );
        return;
      }

      current += fullText[current.length];

      setMessages((prev) =>
        prev.map((m, idx) =>
          idx === messageIndex ? { ...m, text: current, isTyping: true } : m
        )
      );

      window.setTimeout(frame, typingSpeed);
    };

    frame();
  };

  const onSend = async () => {
    if (!input.trim()) return;

    const userText = input.trim();
    setInput("");
    setLoading(true);

    let placeholderIndex = 0;
    setMessages((prev) => {
      const next = [
        ...prev,
        { role: "user", text: userText },
        { role: "assistant", text: "", isTyping: true },
      ];
      placeholderIndex = next.length - 1;
      return next;
    });

    try {
      const history = messages
        .slice(0, -1)
        .filter((m) => !m.isTyping)
        .map((m) => ({ role: m.role, content: m.text }));
      const res = await sendChatMessage(userText, history);
      const assistantMessage = res.reply || "I didn't understand that. Please try again.";

      simulateTyping(placeholderIndex, assistantMessage);
    } catch (error) {
      const errorText = "Something went wrong while contacting the assistant. Please try again.";
      simulateTyping(placeholderIndex, errorText);
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onSend();
    }
  };

  const hasMessages = useMemo(() => messages.length > 0, [messages.length]);

  return (
    <main className="page">
      <header className="page-header">
        <h1 className="page-title">AI Assistant</h1>
        <p className="page-subtitle">
          Ask questions about products and vendors from your live procurement data.
        </p>
      </header>

      <Card>
        <div className="chat-container" ref={containerRef}>
          {hasMessages &&
            messages.map((message, idx) => (
              <ChatMessage
                key={idx}
                role={message.role}
                text={message.text}
                isTyping={message.isTyping}
              />
            ))}
        </div>

        <div className="chat-input">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Ask about products, vendors, pricing, stock, delivery..."
          />
          <Button onClick={onSend} disabled={loading || !input.trim()}>
            {loading ? "Sending..." : "Send"}
          </Button>
        </div>
      </Card>
    </main>
  );
}
