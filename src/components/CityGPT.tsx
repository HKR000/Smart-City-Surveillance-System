import React, { useState, useRef, useEffect } from "react";
import { MessageSquare, Send, Sparkles, User, Brain, Info, X } from "lucide-react";

interface Message {
  role: "user" | "assistant";
  text: string;
}

export default function CityGPT({ cityState }: { cityState?: any }) {
  const [showInfo, setShowInfo] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      text: "Greetings. I am **CityGPT**, the intelligent supervisor for the Metropolis Twin. I have access to live IoT sensor feeds, real-time camera telemetry, and standard operating manuals (SOPs). \n\nHow can I assist you with city state operations, emergency routing, or signal optimization today?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const quickPrompts = [
    { label: "Analyze NH-24 Traffic", text: "Why is traffic congested on NH-24 Expressway?" },
    { label: "Get Fire Manual", text: "What is the standard fire response SOP under high wind?" },
    { label: "Check Air Quality Node", text: "Are there any warning level readings from our air quality sensors?" },
  ];

  // Auto-scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;

    setMessages((prev) => [...prev, { role: "user", text: textToSend }]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/gemini/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: textToSend, cityState }),
      });
      
      if (!response.ok) {
        throw new Error(`Server returned status ${response.status}`);
      }
      
      const data = await response.json();
      setMessages((prev) => [
        ...prev,
        { 
          role: "assistant", 
          text: data.text || "I was unable to calculate an operational answer. Please re-run the query." 
        }
      ]);
    } catch (e) {
      console.error("CityGPT error:", e);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "**Error:** Failed to connect to Central CityGPT gateway. Falling back to offline telemetry state.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#080808] border border-white/10 rounded-xl overflow-hidden font-sans">
      {/* Copilot Header */}
      <div className="bg-[#0a0a0a] px-4 py-3 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Brain className="w-4 h-4 text-cyan-400" />
          <span className="font-display font-medium tracking-wide text-white text-sm">CityGPT AI Copilot</span>
          <button
            type="button"
            onClick={() => setShowInfo(!showInfo)}
            className="text-[10px] text-cyan-400 hover:text-cyan-300 underline decoration-cyan-400/20 font-medium cursor-pointer ml-1 flex items-center gap-0.5"
            title="What this section shows"
          >
            <Info className="w-3 h-3" />
            Explain
          </button>
        </div>
        <span className="text-[10px] bg-cyan-500/10 text-cyan-400 font-mono border border-cyan-500/20 px-1.5 py-0.5 rounded">
          Active RAG Engine
        </span>
      </div>

      {showInfo && (
        <div className="bg-cyan-950/20 border-b border-white/10 p-3.5 text-slate-300 text-[11px] leading-relaxed relative">
          <button
            onClick={() => setShowInfo(false)}
            className="absolute top-2 right-2 text-slate-500 hover:text-white cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
          <div className="font-semibold text-white mb-1.5 flex items-center gap-1 font-display">
            <Brain className="w-3.5 h-3.5 text-cyan-400" />
            About CityGPT Copilot
          </div>
          <p className="mb-2">
            This module is an intelligent emergency dispatcher assistant built on **Retrieval-Augmented Generation (RAG)**.
          </p>
          <ul className="space-y-1.5 list-disc list-inside text-slate-400 pl-1">
            <li><strong className="text-slate-200">Live Context:</strong> Directly queries current weather, traffic signals, and incident reports.</li>
            <li><strong className="text-slate-200">SOP Integration:</strong> Answers standard operational protocols for fire, flood, and traffic safety.</li>
            <li><strong className="text-slate-200">Action:</strong> Try using the quick chips below to query air quality or traffic patterns.</li>
          </ul>
        </div>
      )}

      {/* Message List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs leading-relaxed">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex gap-2.5 ${m.role === "user" ? "flex-row-reverse" : "flex-row"}`}
          >
            {/* Avatar */}
            <div
              className={`w-6.5 h-6.5 rounded-full flex items-center justify-center shrink-0 border ${
                m.role === "user"
                  ? "bg-white/5 border-white/10 text-slate-350"
                  : "bg-cyan-500/10 border-cyan-500/30 text-cyan-400"
              }`}
            >
              {m.role === "user" ? <User className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
            </div>

            {/* Bubble */}
            <div
              className={`p-3 rounded-lg max-w-[85%] border ${
                m.role === "user"
                  ? "bg-white/5 border-white/10 text-slate-200"
                  : "bg-[#050505] border-white/5 text-slate-300 shadow-sm"
              }`}
            >
              {/* Render simple markdown with bullets and bold text */}
              <p className="whitespace-pre-wrap font-sans">
                {(m.text || "").split("\n").map((line, lIdx) => {
                  let formatted = line;
                  // Handle bold (**text**)
                  const boldRegex = /\*\*(.*?)\*\*/g;
                  let match;
                  const elements: React.ReactNode[] = [];
                  let lastIndex = 0;

                  while ((match = boldRegex.exec(formatted)) !== null) {
                    if (match.index > lastIndex) {
                      elements.push(formatted.substring(lastIndex, match.index));
                    }
                    elements.push(
                      <strong key={match.index} className="text-cyan-400 font-semibold font-display">
                        {match[1]}
                      </strong>
                    );
                    lastIndex = boldRegex.lastIndex;
                  }
                  if (lastIndex < formatted.length) {
                    elements.push(formatted.substring(lastIndex));
                  }

                  // Handle Bullet items starting with *
                  const isBullet = formatted.trim().startsWith("*");
                  if (isBullet) {
                    return (
                      <span key={lIdx} className="block pl-3 text-slate-400 my-1 relative font-sans">
                        <span className="absolute left-0 text-cyan-500">•</span>
                        {elements.length > 0 ? elements : formatted.trim().substring(1).trim()}
                      </span>
                    );
                  }

                  return (
                    <span key={lIdx} className="block my-1.5 leading-normal">
                      {elements.length > 0 ? elements : formatted}
                    </span>
                  );
                })}
              </p>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-2.5">
            <div className="w-6.5 h-6.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            </div>
            <div className="p-3 rounded-lg bg-[#050505] border border-white/5 text-slate-400 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-bounce" />
              <span className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-bounce [animation-delay:0.2s]" />
              <span className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-bounce [animation-delay:0.4s]" />
              <span className="ml-1 text-[10px] font-mono text-slate-500">Retrieving SOP manuals & GNN paths...</span>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Quick query chips */}
      <div className="px-4 py-2 bg-black/30 border-t border-white/5 flex gap-2 overflow-x-auto select-none no-scrollbar">
        {quickPrompts.map((chip, idx) => (
          <button
            key={idx}
            disabled={loading}
            onClick={() => handleSend(chip.text)}
            className="shrink-0 bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 px-2.5 py-1 rounded text-[10px] transition font-medium cursor-pointer"
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend(input);
        }}
        className="p-3 bg-[#0a0a0a] border-t border-white/10 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask CityGPT to explain NH-24 blockages, optimize signals..."
          className="flex-1 bg-[#050505] border border-white/10 rounded px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 focus:border-cyan-500 placeholder-slate-500 font-sans"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="bg-cyan-600 hover:bg-cyan-500 disabled:bg-white/5 disabled:text-slate-650 text-white p-1.5 rounded transition cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
