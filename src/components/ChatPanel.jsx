import { useEffect, useMemo, useRef, useState } from "react";
import { Send, X } from "lucide-react";
import Button from "./ui/Button";
import Input from "./ui/Input";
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

export default function ChatPanel({
  title = "AI Assistant",
  subtitle = "Ask about products and vendors using live data.",
  showHeader = true,
  onClose,
}) {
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
    <div className="chat-panel">
      {showHeader && (
        <div className="chat-panel-header">
          <div>
            <div className="chat-panel-title">{title}</div>
            <div className="chat-panel-subtitle">{subtitle}</div>
          </div>
          {onClose && (
            <button
              type="button"
              className="chat-panel-close"
              onClick={onClose}
              aria-label="Close chat"
            >
              <X size={18} />
            </button>
          )}
        </div>
      )}

      <div className="chat-container" ref={containerRef}>
        {hasMessages &&
          messages.map((message, idx) => (
            <div
              key={idx}
              className={`chat-message ${
                message.role === "user" ? "chat-user" : "chat-assistant"
              }`}
            >
              <div className="chat-role">{message.role === "user" ? "You" : "Assistant"}</div>
              <div className="chat-text">
                {renderFormattedText(message.text)}
                {message.isTyping && <span className="chat-typing">|</span>}
              </div>
            </div>
          ))}
      </div>

      <div className="chat-input">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Ask about products, vendors, pricing, stock, delivery..."
        />
        <Button
          onClick={onSend}
          disabled={loading || !input.trim()}
          variant="primary"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <Send size={16} /> Sending...
            </span>
          ) : (
            <Send size={18} />
          )}
        </Button>
      </div>
    </div>
  );
}
