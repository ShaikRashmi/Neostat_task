
import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, PDFContext } from '../types';
import { initGemini, processAIResponse } from '../services/geminiService';

interface ChatInterfaceProps {
  pdfContext: PDFContext | null;
  onPDFUpload: (file: File) => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({ pdfContext, onPDFUpload }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: '1', role: 'model', content: "Welcome to ZenBook. I'm your high-performance concierge. How can I assist your schedule today?", timestamp: new Date() }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages, isLoading]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date(),
    };

    const currentMessages = [...messages, userMessage];
    setMessages(currentMessages);
    setInput('');
    setIsLoading(true);

    try {
      const ai = initGemini();
      
      const chatHistory = currentMessages
        .filter((m, index) => !(index === 0 && m.role === 'model'))
        .slice(-20)
        .map(m => ({
          role: m.role as 'user' | 'model',
          parts: [{ text: m.content }]
        }));

      const cleanedHistory: { role: 'user' | 'model', parts: { text: string }[] }[] = [];
      chatHistory.forEach((msg) => {
        if (cleanedHistory.length === 0) {
          if (msg.role === 'user') cleanedHistory.push(msg);
        } else {
          const lastRole = cleanedHistory[cleanedHistory.length - 1].role;
          if (msg.role !== lastRole) cleanedHistory.push(msg);
        }
      });

      const { text, toolResults } = await processAIResponse(
        ai, 
        cleanedHistory, 
        pdfContext?.content || ""
      );

      let finalContent = text;
      
      if (toolResults.length > 0) {
        const bookingTool = toolResults.find(t => t.name === 'save_booking');
        if (bookingTool && bookingTool.response.success) {
          finalContent += `\n\n✨ **Confirmation Successful**\nBooking ID: \`${bookingTool.response.bookingId}\`\nDetails sent to your secure inbox.`;
        }
      }

      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: finalContent || "Request acknowledged and processed.",
        timestamp: new Date(),
      }]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: `Service Interruption: ${error instanceof Error ? error.message : 'Unknown link failure.'}`,
        timestamp: new Date(),
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Dynamic Header */}
      <div className="px-6 py-4 border-b border-white/5 bg-white/5 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-xl shadow-lg">
            🤖
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-100 uppercase tracking-tight">Active Intelligence</h3>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-400">CONTEXT:</span>
              <span className="text-[10px] font-bold text-teal-400 truncate max-w-[120px]">
                {pdfContext ? pdfContext.fileName : 'STANDARD_KNOWLEDGE'}
              </span>
            </div>
          </div>
        </div>
        
        <label className="cursor-pointer group flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 transition-all">
          <span className="text-xs font-bold text-slate-300 group-hover:text-white">ADD_CONTEXT</span>
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-400"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
          <input type="file" className="hidden" accept="application/pdf" onChange={(e) => e.target.files?.[0] && onPDFUpload(e.target.files[0])} />
        </label>
      </div>

      {/* Message Feed */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] animate-in fade-in slide-in-from-bottom-2 duration-300`}>
              <div className={`px-5 py-3 rounded-2xl shadow-xl text-sm leading-relaxed ${
                msg.role === 'user' 
                  ? 'bg-gradient-to-br from-indigo-600 to-indigo-700 text-white rounded-tr-none' 
                  : 'bg-white/10 border border-white/10 text-slate-200 rounded-tl-none backdrop-blur-md'
              }`}>
                <div className="whitespace-pre-wrap">{msg.content}</div>
              </div>
              <div className={`text-[10px] mt-2 font-bold text-slate-500 px-1 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white/5 border border-white/5 rounded-full px-5 py-3 flex gap-1.5 items-center">
              <div className="w-1.5 h-1.5 bg-teal-400 rounded-full animate-bounce"></div>
              <div className="w-1.5 h-1.5 bg-teal-400 rounded-full animate-bounce [animation-delay:0.2s]"></div>
              <div className="w-1.5 h-1.5 bg-teal-400 rounded-full animate-bounce [animation-delay:0.4s]"></div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Console */}
      <div className="p-6 bg-black/20">
        <form onSubmit={handleSend} className="relative flex items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your command..."
            className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white/10 transition-all pr-16"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="absolute right-3 p-3 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl disabled:opacity-30 disabled:hover:bg-indigo-500 transition-all shadow-lg hover:shadow-indigo-500/40"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          </button>
        </form>
      </div>
    </div>
  );
};
