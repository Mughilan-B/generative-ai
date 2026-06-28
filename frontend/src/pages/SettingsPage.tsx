import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Brain, Save, CheckCircle } from "lucide-react";
import { api } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const tones = ["helpful", "professional", "casual", "creative", "concise"];

export function SettingsPage() {
  const [displayName, setDisplayName] = useState("");
  const [tone, setTone] = useState("helpful");
  const [memoryNotes, setMemoryNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api
      .getPreferences()
      .then((prefs) => {
        setDisplayName(prefs.display_name);
        setTone(prefs.preferred_tone);
        setMemoryNotes(prefs.memory_notes);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    await api.updatePreferences({
      display_name: displayName,
      preferred_tone: tone,
      memory_notes: memoryNotes,
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  if (loading) {
    return (
      <div className="p-8 space-y-4 max-w-2xl">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-6 lg:p-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3 mb-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600">
            <Brain className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">AI Memory & Settings</h1>
            <p className="text-sm text-muted-foreground">Personalize how Mughi AI interacts with you</p>
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="mt-8 max-w-2xl space-y-6"
      >
        <div className="glass rounded-2xl p-6 space-y-4">
          <div>
            <label className="text-sm font-medium">Display Name</label>
            <Input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="How should Mughi address you?"
              className="mt-2"
            />
          </div>

          <div>
            <label className="text-sm font-medium">Preferred Tone</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {tones.map((t) => (
                <button
                  key={t}
                  onClick={() => setTone(t)}
                  className={`rounded-xl px-4 py-2 text-sm capitalize transition-all ${
                    tone === t
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                      : "bg-white/5 hover:bg-white/10"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium">Memory Notes</label>
            <p className="text-xs text-muted-foreground mt-1 mb-2">
              Important context Mughi should remember across all conversations
            </p>
            <Textarea
              value={memoryNotes}
              onChange={(e) => setMemoryNotes(e.target.value)}
              placeholder="e.g. I'm a software engineer working on React projects. I prefer code examples in TypeScript..."
              rows={6}
            />
          </div>

          <Button onClick={handleSave} disabled={saving} className="gap-2">
            {saved ? (
              <>
                <CheckCircle className="h-4 w-4" />
                Saved!
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                {saving ? "Saving..." : "Save Preferences"}
              </>
            )}
          </Button>
        </div>

        <div className="glass rounded-2xl p-6">
          <h3 className="font-semibold mb-2">How AI Memory Works</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>• Your preferences are included in every conversation</li>
            <li>• Long chats are automatically summarized for context</li>
            <li>• Document chat uses RAG to answer from your uploaded files</li>
          </ul>
        </div>
      </motion.div>
    </div>
  );
}
