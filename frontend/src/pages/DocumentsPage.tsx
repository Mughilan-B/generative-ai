import { useEffect, useState, useRef } from "react";
import { motion } from "framer-motion";
import { Upload, FileText, Trash2, MessageSquare, Loader2, AlertCircle } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatBytes, formatDate } from "@/lib/utils";
import { ChatMessage } from "@/components/chat/ChatMessage";
import { ChatInput } from "@/components/chat/ChatInput";

interface Document {
  id: number;
  original_name: string;
  file_type: string;
  file_size: number;
  page_count: number;
  status: string;
  created_at: string;
}

export function DocumentsPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [messages, setMessages] = useState<Array<{ role: string; content: string }>>([]);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const loadDocuments = () => {
    api.getDocuments().then(setDocuments).finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      await api.uploadDocument(file);
      loadDocuments();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleDelete = async (id: number) => {
    await api.deleteDocument(id);
    if (selectedDoc?.id === id) {
      setSelectedDoc(null);
      setMessages([]);
    }
    loadDocuments();
  };

  const askDocument = async (question: string) => {
    if (!selectedDoc) return;
    setStreaming(true);
    setMessages((prev) => [...prev, { role: "user", content: question }, { role: "assistant", content: "" }]);

    let content = "";
    await api.streamDocumentChat(
      selectedDoc.id,
      question,
      (chunk) => {
        content += chunk;
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = { role: "assistant", content };
          return updated;
        });
      },
      () => setStreaming(false),
      (msg) => {
        setError(msg);
        setStreaming(false);
      }
    );
  };

  if (loading) {
    return (
      <div className="p-8 space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col lg:flex-row">
      <div className="w-full border-b border-white/5 p-6 lg:w-96 lg:border-b-0 lg:border-r">
        <h1 className="text-2xl font-bold">Documents</h1>
        <p className="mt-1 text-sm text-muted-foreground">Upload PDFs and chat with your files</p>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            <AlertCircle className="h-4 w-4" />
            {error}
          </div>
        )}

        <motion.div
          whileHover={{ scale: 1.01 }}
          className="mt-6 cursor-pointer rounded-2xl border-2 border-dashed border-white/10 p-8 text-center transition-colors hover:border-primary/40 hover:bg-primary/5"
          onClick={() => fileRef.current?.click()}
        >
          <input ref={fileRef} type="file" accept=".pdf,.txt,.md" className="hidden" onChange={handleUpload} />
          {uploading ? (
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
          ) : (
            <Upload className="mx-auto h-8 w-8 text-muted-foreground" />
          )}
          <p className="mt-3 font-medium">{uploading ? "Processing..." : "Drop PDF here or click to upload"}</p>
          <p className="mt-1 text-xs text-muted-foreground">PDF, TXT, MD · Max 10MB</p>
        </motion.div>

        <div className="mt-6 space-y-2">
          {documents.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              <FileText className="mx-auto h-8 w-8 mb-2 opacity-50" />
              <p className="text-sm">No documents uploaded</p>
            </div>
          ) : (
            documents.map((doc) => (
              <motion.div
                key={doc.id}
                layout
                className={`flex items-center gap-3 rounded-xl p-3 cursor-pointer transition-all ${
                  selectedDoc?.id === doc.id ? "glass bg-primary/10 border border-primary/30" : "hover:bg-white/5"
                }`}
                onClick={() => {
                  setSelectedDoc(doc);
                  setMessages([]);
                }}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-500/20">
                  <FileText className="h-5 w-5 text-red-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{doc.original_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatBytes(doc.file_size)} · {doc.page_count} pages · {doc.status}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(doc.id);
                  }}
                >
                  <Trash2 className="h-4 w-4 text-red-400" />
                </Button>
              </motion.div>
            ))
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col">
        {selectedDoc ? (
          <>
            <div className="border-b border-white/5 px-6 py-4">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-primary" />
                <div>
                  <p className="font-medium">{selectedDoc.original_name}</p>
                  <p className="text-xs text-muted-foreground">Uploaded {formatDate(selectedDoc.created_at)}</p>
                </div>
              </div>
            </div>
            <ScrollArea className="flex-1">
              {messages.length === 0 ? (
                <div className="flex h-full items-center justify-center p-8 text-center text-muted-foreground">
                  <div>
                    <FileText className="mx-auto h-12 w-12 mb-3 opacity-30" />
                    <p>Ask a question about this document</p>
                  </div>
                </div>
              ) : (
                <div className="mx-auto max-w-3xl py-4">
                  {messages.map((msg, i) => (
                    <ChatMessage key={i} role={msg.role} content={msg.content} streaming={streaming && i === messages.length - 1} />
                  ))}
                </div>
              )}
            </ScrollArea>
            <ChatInput
              onSend={askDocument}
              disabled={streaming || selectedDoc.status !== "ready"}
              placeholder="Ask about this document..."
            />
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center text-muted-foreground">
            <div className="text-center">
              <FileText className="mx-auto h-16 w-16 mb-4 opacity-20" />
              <p className="text-lg font-medium">Select a document</p>
              <p className="text-sm mt-1">Choose a file to start asking questions</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
