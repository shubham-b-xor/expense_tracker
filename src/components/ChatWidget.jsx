import { useEffect, useRef, useState } from "react";
import { MessageCircle } from "lucide-react";
import ChatPanel from "./ChatPanel";

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        open &&
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  return (
    <div className="chat-widget" ref={wrapperRef}>
      {open && (
        <div className="chat-widget-panel">
          <ChatPanel
            showHeader={false}
            title="Assistant"
            subtitle="Ask about products and vendors using live data."
            onClose={() => setOpen(false)}
          />
        </div>
      )}
      <button
        type="button"
        className="chat-widget-button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Toggle assistant"
      >
        <MessageCircle size={20} />
      </button>
    </div>
  );
}
