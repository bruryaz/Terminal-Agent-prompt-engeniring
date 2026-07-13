import React, { useEffect, useState, useRef } from "react";
import {
  Terminal,
  Trash2,
  Loader2,
  CheckCircle,
  AlertCircle,
  Copy,
  Check,
  Zap,
  Activity,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const API_BASE_URL = "http://127.0.0.1:8000";

export default function App() {
  const [instruction, setInstruction] = useState("");
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [health, setHealth] = useState(null);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    fetchHealth();
    fetchHistory();
    const interval = setInterval(fetchHealth, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchHealth = async () => {
    try {
      const r = await fetch(`${API_BASE_URL}/health`);
      setHealth(await r.json());
    } catch {
      setHealth({ status: "down" });
    }
  };

  const fetchHistory = async () => {
    try {
      const r = await fetch(`${API_BASE_URL}/history`);
      const d = await r.json();
      setHistory(d.history || []);
    } catch (err) {
      console.error("Failed to fetch history:", err);
    }
  };

  const run = async () => {
    if (!instruction.trim()) return;
    setLoading(true);

    try {
      const r = await fetch(`${API_BASE_URL}/execute`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instruction }),
      });

      const d = await r.json();
      setHistory((h) => [d, ...h]);
      setInstruction("");
      textareaRef.current?.focus();
    } catch (err) {
      console.error("Execution failed:", err);
    } finally {
      setLoading(false);
    }
  };

  const clear = async () => {
    try {
      await fetch(`${API_BASE_URL}/history`, { method: "DELETE" });
      setHistory([]);
    } catch (err) {
      console.error("Failed to clear history:", err);
    }
  };

  const copyToClipboard = (text, index) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div dir="rtl" className="min-h-screen bg-slate-950 text-neutral-100">
      {/* Subtle background */}
      <div className="fixed inset-0 bg-gradient-to-br from-emerald-950/20 via-slate-950 to-slate-950" />
      
      <div className="relative max-w-5xl mx-auto px-4 py-8 space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/10">
              <Terminal className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Terminal Agent</h1>
              <p className="text-xs text-slate-500">AI Command Execution</p>
            </div>
          </div>

          {/* Status indicator */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800">
            {health?.status === "healthy" ? (
              <>
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-sm text-emerald-400">מחובר</span>
              </>
            ) : (
              <>
                <div className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
                <span className="text-sm text-red-400">מנותק</span>
              </>
            )}
          </div>
        </div>

        {/* Command Input */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <textarea
            ref={textareaRef}
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            onKeyDown={(e) => {
              if (e.ctrlKey && e.key === "Enter") {
                e.preventDefault();
                run();
              }
            }}
            placeholder="כתוב פקודה... (לדוגמה: ls -la, pwd, echo 'hello')"
            rows={3}
            className="w-full bg-transparent px-4 py-3 text-sm resize-none outline-none placeholder-slate-600"
          />
          
          <div className="flex items-center justify-between px-4 py-2 border-t border-slate-800 bg-slate-900/50">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <kbd className="px-2 py-0.5 bg-slate-800 rounded text-xs">Ctrl</kbd>
              <span>+</span>
              <kbd className="px-2 py-0.5 bg-slate-800 rounded text-xs">Enter</kbd>
            </div>
            
            <button
              onClick={run}
              disabled={loading || !instruction.trim()}
              className="flex items-center gap-2 px-4 py-1.5 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-700 disabled:text-slate-500 text-white text-sm font-medium rounded-lg transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  מריץ...
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  הרץ
                </>
              )}
            </button>
          </div>
        </div>

        {/* History Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-slate-400">היסטוריה</span>
            <span className="px-2 py-0.5 bg-slate-800 rounded text-xs text-slate-400">
              {history.length}
            </span>
          </div>
          
          {history.length > 0 && (
            <button
              onClick={clear}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              נקה הכל
            </button>
          )}
        </div>

        {/* History Items */}
        <div className="space-y-3">
          <AnimatePresence>
            {history.map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden hover:border-slate-700 transition-colors"
              >
                {/* Item header */}
                <div className="flex items-center justify-between px-4 py-2 bg-slate-900/50 border-b border-slate-800">
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span>
                      {new Date(item.timestamp).toLocaleTimeString("he-IL")}
                    </span>
                    <span className="text-slate-700">•</span>
                    <span className="font-mono">#{history.length - i}</span>
                  </div>
                  
                  <button
                    onClick={() => copyToClipboard(item.instruction, `inst-${i}`)}
                    className="p-1 hover:bg-slate-800 rounded transition-colors"
                  >
                    {copiedIndex === `inst-${i}` ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-slate-600" />
                    )}
                  </button>
                </div>

                {/* Command */}
                <div className="px-4 py-3 border-b border-slate-800">
                  <div className="text-xs text-emerald-400 mb-1 font-semibold">פקודה</div>
                  <div className="text-sm text-white font-mono">{item.instruction}</div>
                </div>

                {/* Output */}
                <div className="px-4 py-3 bg-black/30">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-xs text-cyan-400 font-semibold">פלט</div>
                    <button
                      onClick={() => copyToClipboard(item.output, `out-${i}`)}
                      className="p-1 hover:bg-slate-800 rounded transition-colors"
                    >
                      {copiedIndex === `out-${i}` ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-slate-600" />
                      )}
                    </button>
                  </div>
                  <pre className="text-xs text-emerald-400 font-mono overflow-x-auto max-h-64 overflow-y-auto">
{item.output}
                  </pre>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Empty state */}
          {history.length === 0 && (
            <div className="text-center py-16 text-slate-600">
              <Terminal className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">אין פקודות בהיסטוריה</p>
              <p className="text-xs mt-1">התחל להריץ פקודות</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}