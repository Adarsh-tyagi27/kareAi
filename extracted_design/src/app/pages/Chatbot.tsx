import React, { useState, useRef, useEffect } from "react";
import { Send, BotMessageSquare, User, Sparkles, AlertCircle, RefreshCw } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  isInitial?: boolean;
};

const initialMessages: Message[] = [
  {
    id: "m1",
    role: "assistant",
    content: "Hello Sarah, I'm CareAI. I can help answer health-related questions, explain medical terminology, or guide you through setting up an appointment. How can I assist you today?",
    isInitial: true
  }
];

const suggestions = [
  "What do my latest lab results mean?",
  "I have a mild headache and fever.",
  "When is my next cardiology appointment?",
  "Can you refill my Lisinopril?"
];

export function Chatbot() {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const endOfMessagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const handleSend = (text: string) => {
    if (!text.trim()) return;

    const newMsg: Message = { id: Date.now().toString(), role: "user", content: text };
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
    <div className="h-[calc(100vh-140px)] md:h-[calc(100vh-120px)] flex flex-col max-w-4xl mx-auto rounded-3xl bg-white/70 backdrop-blur-xl border border-white shadow-[0_4px_24px_-10px_rgba(0,0,0,0.05)] overflow-hidden">
      {/* Header */}
      <div className="p-4 md:p-6 border-b border-slate-100 flex items-center justify-between bg-white/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-md shadow-blue-200/50">
            <BotMessageSquare className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900">CareAI Assistant</h2>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <p className="text-xs font-semibold text-slate-500">Online and ready to help</p>
            </div>
          </div>
        </div>
        <button 
          onClick={() => setMessages(initialMessages)}
          className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          title="Reset conversation"
        >
          <RefreshCw className="w-5 h-5" />
        </button>
      </div>

      <div className="bg-amber-50 px-4 py-2 border-b border-amber-100 flex items-start gap-2 text-xs font-semibold text-amber-800">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <p>CareAI provides general information and administrative support. It does not provide medical diagnoses or treatment plans. In a medical emergency, call 911 immediately.</p>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
        <AnimatePresence>
          {messages.map((msg, idx) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex items-start gap-4 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-sm ${
                msg.role === "user" ? "bg-slate-100 border border-slate-200" : "bg-blue-600 text-white"
              }`}>
                {msg.role === "user" ? <User className="w-4 h-4 text-slate-600" /> : <Sparkles className="w-4 h-4" />}
              </div>
              <div className={`max-w-[80%] rounded-2xl p-4 shadow-sm ${
                msg.role === "user" 
                ? "bg-slate-900 text-white rounded-tr-sm" 
                : "bg-white border border-slate-100 text-slate-700 rounded-tl-sm"
              }`}>
                <p className="text-[15px] leading-relaxed font-medium">{msg.content}</p>
              </div>
            </motion.div>
          ))}
          {isTyping && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-start gap-4"
            >
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center shrink-0 shadow-sm">
                <BotMessageSquare className="w-4 h-4 text-white" />
              </div>
              <div className="bg-white border border-slate-100 rounded-2xl rounded-tl-sm p-4 shadow-sm flex gap-1.5">
                <span className="w-2 h-2 bg-slate-300 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                <span className="w-2 h-2 bg-slate-300 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                <span className="w-2 h-2 bg-slate-300 rounded-full animate-bounce"></span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={endOfMessagesRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 md:p-6 bg-white/50 border-t border-slate-100">
        {messages.length === 1 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {suggestions.map((suggestion, i) => (
              <button
                key={i}
                onClick={() => handleSend(suggestion)}
                className="px-4 py-2 bg-white border border-blue-100 text-blue-700 rounded-full text-sm font-semibold hover:bg-blue-50 transition-colors shadow-sm"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
        <form 
          onSubmit={(e) => { e.preventDefault(); handleSend(input); }}
          className="relative flex items-center"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
            className="w-full pl-4 pr-14 py-4 bg-white border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm text-slate-700 font-medium"
          />
          <button
            type="submit"
            disabled={!input.trim() || isTyping}
            className="absolute right-2 p-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
