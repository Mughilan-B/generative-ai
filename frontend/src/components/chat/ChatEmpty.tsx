import { motion } from "framer-motion";
import { Sparkles, Zap, Shield, Brain } from "lucide-react";

export function ChatEmpty({ onSuggestionClick }: { onSuggestionClick: (text: string) => void }) {
  const suggestions = [
    { icon: Brain, text: "Explain quantum computing in simple terms" },
    { icon: Zap, text: "Write a Python script to analyze CSV data" },
    { icon: Shield, text: "Help me plan a secure API architecture" },
    { icon: Sparkles, text: "Brainstorm creative marketing ideas" },
  ];

  return (
    <div className="flex h-full flex-col items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="mb-8 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 shadow-2xl shadow-violet-500/30"
      >
        <Sparkles className="h-10 w-10 text-white" />
      </motion.div>

      <motion.h2
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="mb-2 text-2xl font-semibold"
      >
        How can I <span className="gradient-text">help you</span> today?
      </motion.h2>
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="mb-10 max-w-md text-center text-muted-foreground"
      >
        Mughi AI remembers your preferences and delivers intelligent, context-aware responses.
      </motion.p>

      <div className="grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
        {suggestions.map(({ icon: Icon, text }, i) => (
          <motion.button
            key={text}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + i * 0.1 }}
            onClick={() => onSuggestionClick(text)}
            className="glass-hover flex items-start gap-3 rounded-2xl p-4 text-left text-sm"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/20">
              <Icon className="h-4 w-4 text-primary" />
            </div>
            <span className="text-muted-foreground hover:text-foreground transition-colors">{text}</span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
