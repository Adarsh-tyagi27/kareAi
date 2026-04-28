import React, { useState, useRef, useEffect } from "react";

const initialMessages = [
  {
    id: "m1",
    role: "assistant",
    content: "Hello, I'm CareAI. I can help explain medical terminology, interpret diagnostic findings, or guide you through setting up an appointment. How can I assist you today?",
    isInitial: true
  }
];

const suggestions = [
  "Interpret my lab results",
  "Explain persistent headaches",
  "Next cardiology checkup",
  "Refill my prescription"
];

export default function Chatbot() {
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const endOfMessagesRef = useRef(null);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const handleSend = (text) => {
    if (!text.trim()) return;

    const newMsg = { id: Date.now().toString(), role: "user", content: text };
    setMessages(prev => [...prev, newMsg]);
    setInput("");
    setIsTyping(true);

    // Simulate AI response
    setTimeout(() => {
      const responseText = text.toLowerCase().includes("headache") 
        ? "I understand you're experiencing a headache. Have you noticed any other symptoms like nausea, sensitivity to light, or a stiff neck? While I can offer general advice, I highly recommend using our Symptom Intake tool or booking a consultation with Dr. Rodriguez if the pain is severe or persists." 
        : "I can certainly help you with that. However, please note that I am an AI assistant and my responses should not replace professional medical advice. Would you like me to schedule a follow-up with your primary care provider?";
      
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: "assistant", content: responseText }]);
      setIsTyping(false);
    }, 1500);
  };

  return (
    <div className="h-[calc(100vh-140px)] md:h-[calc(100vh-120px)] flex flex-col max-w-4xl mx-auto rounded-[32px] bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-2xl relative overflow-hidden">
      
      {/* Background decoration */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
      
      {/* Header */}
      <div className="p-6 md:p-8 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-white/50 dark:bg-slate-900/50 backdrop-blur-md relative z-10">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center shadow-xl shadow-primary/20 text-white">
            <span className="material-symbols-outlined !text-2xl">neurology</span>
          </div>
          <div>
            <h2 className="font-black text-xl text-slate-900 dark:text-white tracking-tight">CareAI Assistant</h2>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Intelligent & Online</p>
            </div>
          </div>
        </div>
        <button 
          onClick={() => setMessages(initialMessages)}
          className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-primary hover:bg-primary/5 rounded-xl transition-all"
          title="Reset conversation"
        >
          <span className="material-symbols-outlined">refresh</span>
        </button>
      </div>

      {/* Emergency Warning */}
      <div className="bg-amber-50/50 dark:bg-amber-900/10 px-6 py-3 border-b border-amber-100 dark:border-amber-900/20 flex items-start gap-3 text-[11px] font-bold text-amber-800 dark:text-amber-400 relative z-10">
        <span className="material-symbols-outlined text-[18px] shrink-0">emergency_home</span>
        <p className="leading-relaxed">CareAI provides general health support. In a life-threatening emergency, please contact 911 or your local emergency services immediately.</p>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 md:p-10 space-y-8 scrollbar-hide relative z-0">
        {messages.map((msg, idx) => (
          <div
            key={msg.id}
            className={`flex items-start gap-4 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
          >
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-lg ${
              msg.role === "user" ? "bg-slate-100 dark:bg-slate-800 text-slate-500" : "bg-primary text-white"
            }`}>
              {msg.role === "user" ? <span className="material-symbols-outlined text-lg">person</span> : <span className="material-symbols-outlined text-lg">auto_awesome</span>}
            </div>
            <div className={`max-w-[85%] rounded-2xl px-5 py-4 shadow-sm border ${
              msg.role === "user" 
              ? "bg-slate-900 dark:bg-primary text-white border-transparent rounded-tr-none" 
              : "bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-200 rounded-tl-none"
            }`}>
              <p className="text-[15px] leading-relaxed font-medium">{msg.content}</p>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex items-start gap-4 animate-in fade-in">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shrink-0 shadow-lg text-white">
              <span className="material-symbols-outlined text-lg">auto_awesome</span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-2xl rounded-tl-none px-6 py-5 shadow-sm flex gap-1.5 items-center">
              <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]"></span>
              <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]"></span>
              <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce"></span>
            </div>
          </div>
        )}
        <div ref={endOfMessagesRef} />
      </div>

      {/* Input Area */}
      <div className="p-6 md:p-8 bg-white/50 dark:bg-slate-900/50 backdrop-blur-md border-t border-slate-100 dark:border-slate-800 relative z-10">
        {messages.length === 1 && (
          <div className="flex flex-wrap gap-2 mb-6">
            {suggestions.map((suggestion, i) => (
              <button
                key={i}
                onClick={() => handleSend(suggestion)}
                className="px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-black uppercase tracking-widest hover:border-primary hover:text-primary transition-all shadow-sm"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
        <form 
          onSubmit={(e) => { e.preventDefault(); handleSend(input); }}
          className="relative flex items-center group"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your health query..."
            className="w-full pl-6 pr-16 py-5 bg-slate-50 dark:bg-slate-800 border-2 border-transparent rounded-[20px] focus:outline-none focus:border-primary focus:bg-white dark:focus:bg-slate-900 transition-all shadow-inner text-slate-800 dark:text-white font-medium"
          />
          <button
            type="submit"
            disabled={!input.trim() || isTyping}
            className="absolute right-3 w-12 h-12 bg-slate-900 dark:bg-primary text-white rounded-2xl flex items-center justify-center hover:scale-[1.05] active:scale-[0.95] transition-all disabled:opacity-30 disabled:pointer-events-none shadow-xl"
          >
            <span className="material-symbols-outlined !text-2xl">arrow_upward</span>
          </button>
        </form>
        <p className="text-center text-[10px] font-bold text-slate-400 mt-4 uppercase tracking-[0.2em]">Secure AI Session • End-to-End Encrypted</p>
      </div>
    </div>
  );
}
