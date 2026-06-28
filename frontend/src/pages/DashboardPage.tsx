import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { MessageSquare, FileText, Zap, ArrowRight, TrendingUp } from "lucide-react";
import { api } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";

export function DashboardPage() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<{
    total_conversations: number;
    total_messages: number;
    total_documents: number;
    recent_conversations: Array<{ id: number; title: string; updated_at: string }>;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getDashboardStats().then(setStats).finally(() => setLoading(false));
  }, []);

  const cards = [
    { label: "Conversations", value: stats?.total_conversations ?? 0, icon: MessageSquare, color: "from-violet-500 to-purple-600" },
    { label: "Messages", value: stats?.total_messages ?? 0, icon: Zap, color: "from-blue-500 to-cyan-600" },
    { label: "Documents", value: stats?.total_documents ?? 0, icon: FileText, color: "from-fuchsia-500 to-pink-600" },
  ];

  if (loading) {
    return (
      <div className="p-8 space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-32" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-6 lg:p-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold tracking-tight">
          Welcome back, <span className="gradient-text">{user?.full_name?.split(" ")[0] || "there"}</span>
        </h1>
        <p className="mt-2 text-muted-foreground">Your AI workspace at a glance</p>
      </motion.div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {cards.map(({ label, value, icon: Icon, color }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="glass rounded-2xl p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="mt-1 text-3xl font-bold">{value}</p>
              </div>
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${color} shadow-lg`}>
                <Icon className="h-6 w-6 text-white" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass rounded-2xl p-6"
        >
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold">Recent Conversations</h2>
          </div>
          {stats?.recent_conversations.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              <MessageSquare className="mx-auto h-8 w-8 mb-2 opacity-50" />
              <p>No conversations yet</p>
              <Link to="/chat/new" className="mt-2 inline-block text-primary hover:underline text-sm">
                Start your first chat
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {stats?.recent_conversations.map((conv) => (
                <Link
                  key={conv.id}
                  to={`/chat/${conv.id}`}
                  className="flex items-center justify-between rounded-xl px-4 py-3 transition-all hover:bg-white/5"
                >
                  <div>
                    <p className="font-medium">{conv.title}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(conv.updated_at)}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </Link>
              ))}
            </div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass rounded-2xl p-6"
        >
          <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
          <div className="space-y-3">
            {[
              { to: "/chat/new", label: "New Chat", desc: "Start a fresh conversation" },
              { to: "/documents", label: "Upload PDF", desc: "Chat with your documents" },
              { to: "/settings", label: "AI Memory", desc: "Configure preferences" },
            ].map(({ to, label, desc }) => (
              <Link
                key={to}
                to={to}
                className="flex items-center justify-between rounded-xl border border-white/5 px-4 py-3 transition-all hover:border-primary/30 hover:bg-primary/5"
              >
                <div>
                  <p className="font-medium">{label}</p>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-primary" />
              </Link>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
