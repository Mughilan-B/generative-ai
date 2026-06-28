import { motion } from "framer-motion";
import {
  LayoutDashboard,
  MessageSquare,
  FileText,
  Settings,
  Plus,
  Sparkles,
  LogOut,
  Menu,
  X,
  Trash2,
  Pencil,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { cn, formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/store/authStore";
import { api } from "@/lib/api";

interface Conversation {
  id: number;
  title: string;
  updated_at: string;
}

interface SidebarProps {
  conversations: Conversation[];
  onNewChat: () => void;
  onRefresh: () => void;
  mobileOpen: boolean;
  setMobileOpen: (v: boolean) => void;
}

const navItems = [
  { to: "/", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/chat", icon: MessageSquare, label: "Chat" },
  { to: "/documents", icon: FileText, label: "Documents" },
  { to: "/settings", icon: Settings, label: "Settings" },
];

export function Sidebar({ conversations, onNewChat, onRefresh, mobileOpen, setMobileOpen }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await api.deleteConversation(id);
    onRefresh();
    if (location.pathname === `/chat/${id}`) navigate("/chat");
  };

  const handleRename = async (id: number) => {
    if (editTitle.trim()) {
      await api.updateConversation(id, editTitle.trim());
      onRefresh();
    }
    setEditingId(null);
  };

  const content = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 shadow-lg shadow-violet-500/30">
          <Sparkles className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Mughi AI</h1>
          <p className="text-xs text-muted-foreground">Premium Assistant</p>
        </div>
      </div>

      <div className="px-3">
        <Button onClick={onNewChat} className="w-full justify-start gap-2 rounded-xl" size="lg">
          <Plus className="h-4 w-4" />
          New Chat
        </Button>
      </div>

      <nav className="mt-4 space-y-1 px-3">
        {navItems.map(({ to, icon: Icon, label }) => (
          <Link
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
              location.pathname === to || (to === "/chat" && location.pathname.startsWith("/chat"))
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        ))}
      </nav>

      <div className="mt-4 flex-1 overflow-hidden px-3">
        <p className="mb-2 px-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Recent Chats
        </p>
        <div className="space-y-0.5 overflow-y-auto max-h-[calc(100vh-420px)]">
          {conversations.length === 0 ? (
            <p className="px-3 py-4 text-xs text-muted-foreground">No conversations yet</p>
          ) : (
            conversations.map((conv) => (
              <Link
                key={conv.id}
                to={`/chat/${conv.id}`}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "group flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition-all hover:bg-white/5",
                  location.pathname === `/chat/${conv.id}` && "bg-white/5"
                )}
              >
                <MessageSquare className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  {editingId === conv.id ? (
                    <input
                      autoFocus
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onBlur={() => handleRename(conv.id)}
                      onKeyDown={(e) => e.key === "Enter" && handleRename(conv.id)}
                      className="w-full bg-transparent text-sm outline-none"
                      onClick={(e) => e.preventDefault()}
                    />
                  ) : (
                    <>
                      <p className="truncate">{conv.title}</p>
                      <p className="text-[10px] text-muted-foreground">{formatDate(conv.updated_at)}</p>
                    </>
                  )}
                </div>
                <div className="flex shrink-0 gap-0.5 opacity-0 group-hover:opacity-100">
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setEditingId(conv.id);
                      setEditTitle(conv.title);
                    }}
                    className="rounded p-1 hover:bg-white/10"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    onClick={(e) => handleDelete(conv.id, e)}
                    className="rounded p-1 hover:bg-red-500/20 hover:text-red-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>

      <div className="border-t border-white/5 p-4">
        <div className="flex items-center gap-3 rounded-xl glass px-3 py-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-purple-700 text-sm font-semibold">
            {user?.full_name?.[0]?.toUpperCase() || "U"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user?.full_name || "User"}</p>
            <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={logout} className="shrink-0">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="fixed left-4 top-4 z-50 lg:hidden"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {mobileOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <motion.aside
        initial={false}
        animate={{ x: mobileOpen ? 0 : undefined }}
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-72 glass border-r border-white/5 lg:static lg:translate-x-0",
          !mobileOpen && "-translate-x-full lg:translate-x-0"
        )}
      >
        {content}
      </motion.aside>
    </>
  );
}
