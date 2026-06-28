const API_URL = import.meta.env.VITE_API_URL || "";

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem("mughi_token");
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Request failed" }));
    const detail = err.detail;
    const message = typeof detail === "string" ? detail : Array.isArray(detail) ? detail[0]?.msg : "Request failed";
    throw new ApiError(message || "Request failed", res.status);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  register: (email: string, password: string, full_name: string) =>
    request<{ access_token: string }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, full_name }),
    }),

  login: (email: string, password: string) =>
    request<{ access_token: string }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  me: () => request<{ id: number; email: string; full_name: string }>("/api/auth/me"),

  getConversations: () =>
    request<
      Array<{
        id: number;
        title: string;
        summary: string;
        created_at: string;
        updated_at: string;
        message_count: number;
      }>
    >("/api/conversations"),

  createConversation: (title = "New Chat") =>
    request<{ id: number; title: string }>("/api/conversations", {
      method: "POST",
      body: JSON.stringify({ title }),
    }),

  getConversation: (id: number) =>
    request<{
      id: number;
      title: string;
      messages: Array<{ id: number; role: string; content: string; created_at: string }>;
    }>(`/api/conversations/${id}`),

  updateConversation: (id: number, title: string) =>
    request(`/api/conversations/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ title }),
    }),

  deleteConversation: (id: number) =>
    request(`/api/conversations/${id}`, { method: "DELETE" }),

  getDashboardStats: () =>
    request<{
      total_conversations: number;
      total_messages: number;
      total_documents: number;
      recent_conversations: Array<{ id: number; title: string; updated_at: string }>;
    }>("/api/dashboard/stats"),

  getDocuments: () =>
    request<
      Array<{
        id: number;
        original_name: string;
        file_type: string;
        file_size: number;
        page_count: number;
        status: string;
        created_at: string;
      }>
    >("/api/documents"),

  uploadDocument: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request("/api/documents/upload", { method: "POST", body: form });
  },

  deleteDocument: (id: number) =>
    request(`/api/documents/${id}`, { method: "DELETE" }),

  getPreferences: () =>
    request<{ display_name: string; preferred_tone: string; memory_notes: string }>(
      "/api/settings/preferences"
    ),

  updatePreferences: (data: { display_name: string; preferred_tone: string; memory_notes: string }) =>
    request("/api/settings/preferences", {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  streamChat: async (
    conversationId: number,
    content: string,
    onChunk: (text: string) => void,
    onDone: (data: { title?: string }) => void,
    onError: (msg: string) => void
  ) => {
    const token = localStorage.getItem("mughi_token");
    const res = await fetch(`${API_URL}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ conversation_id: conversationId, content }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: "Chat failed" }));
      onError(err.detail);
      return;
    }

    const reader = res.body?.getReader();
    if (!reader) return;
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        try {
          const data = JSON.parse(line.slice(6));
          if (data.content) onChunk(data.content);
          if (data.done) onDone(data);
          if (data.error) onError(data.error);
        } catch {
          /* ignore parse errors */
        }
      }
    }
  },

  streamDocumentChat: async (
    documentId: number,
    question: string,
    onChunk: (text: string) => void,
    onDone: () => void,
    onError: (msg: string) => void
  ) => {
    const token = localStorage.getItem("mughi_token");
    const res = await fetch(`${API_URL}/api/documents/${documentId}/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ question }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: "Chat failed" }));
      onError(err.detail);
      return;
    }

    const reader = res.body?.getReader();
    if (!reader) return;
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        try {
          const data = JSON.parse(line.slice(6));
          if (data.content) onChunk(data.content);
          if (data.done) onDone();
          if (data.error) onError(data.error);
        } catch {
          /* ignore */
        }
      }
    }
  },
};

export { ApiError };
