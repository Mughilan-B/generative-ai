import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate, useOutletContext } from "react-router-dom";
import { motion } from "framer-motion";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { ChatMessage } from "@/components/chat/ChatMessage";
import { ChatInput } from "@/components/chat/ChatInput";
import { ChatEmpty } from "@/components/chat/ChatEmpty";
import { api } from "@/lib/api";

interface Message {
  id?: number;
  role: string;
  content: string;
}

export function ChatPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { refreshConversations } = useOutletContext<{ refreshConversations: () => void }>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) {
      navigate("/chat/new", { replace: true });
      return;
    }
    if (id === "new") {
      api.createConversation().then((conv) => {
        refreshConversations();
        navigate(`/chat/${conv.id}`, { replace: true });
      });
      return;
    }

    setLoading(true);
    api
      .getConversation(Number(id))
      .then((data) => setMessages(data.messages))
      .catch(() => setError("Failed to load conversation"))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (content: string) => {
    if (!id || id === "new") return;
    setError("");
    setStreaming(true);

    const userMsg: Message = { role: "user", content };
    setMessages((prev) => [...prev, userMsg]);

    let assistantContent = "";
    setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

    await api.streamChat(
      Number(id),
      content,
      (chunk) => {
        assistantContent += chunk;
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = { role: "assistant", content: assistantContent };
          return updated;
        });
      },
      () => {
        setStreaming(false);
        refreshConversations();
      },
      (msg) => {
        setError(msg);
        setStreaming(false);
        setMessages((prev) => prev.slice(0, -1));
      }
    );
  };

  if (loading) {
    return (
      <div className="flex h-full flex-col p-8 space-y-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-20 w-3/4" />
        <Skeleton className="h-20 w-2/3 ml-auto" />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-4 mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-300"
        >
          {error}
        </motion.div>
      )}

      <ScrollArea className="flex-1">
        {messages.length === 0 ? (
          <ChatEmpty onSuggestionClick={sendMessage} />
        ) : (
          <div className="mx-auto max-w-3xl py-6">
            {messages.map((msg, i) => (
              <ChatMessage
                key={i}
                role={msg.role}
                content={msg.content}
                streaming={streaming && i === messages.length - 1 && msg.role === "assistant"}
              />
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </ScrollArea>

      <ChatInput onSend={sendMessage} disabled={streaming} />
    </div>
  );
}
