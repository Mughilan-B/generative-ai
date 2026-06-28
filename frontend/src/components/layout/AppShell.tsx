import { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { Skeleton } from "@/components/ui/skeleton";

export function AppShell() {
  const [conversations, setConversations] = useState<Array<{ id: number; title: string; updated_at: string }>>([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const refreshConversations = async () => {
    try {
      const data = await api.getConversations();
      setConversations(data);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    refreshConversations().finally(() => setLoading(false));
  }, []);

  const handleNewChat = async () => {
    const conv = await api.createConversation();
    await refreshConversations();
    navigate(`/chat/${conv.id}`);
    setMobileOpen(false);
  };

  if (loading) {
    return (
      <div className="flex h-screen">
        <Skeleton className="hidden w-72 lg:block" />
        <div className="flex-1 p-8 space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        conversations={conversations}
        onNewChat={handleNewChat}
        onRefresh={refreshConversations}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />
      <main className="flex-1 overflow-hidden pt-14 lg:pt-0">
        <Outlet context={{ refreshConversations, user }} />
      </main>
    </div>
  );
}
