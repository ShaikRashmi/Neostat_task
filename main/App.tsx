import React, { useState, useEffect, useRef, useMemo } from 'react';
import { GeminiAssistant } from './services/geminiService';
import { Message } from './types';
import { Button } from './components/Button';

const App: React.FC = () => {
  const [apiKey, setApiKey] = useState('');
  const [isKeySet, setIsKeySet] = useState(false);
  
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'model',
      content: "Hello! Welcome to The Grand Hotel. I'm your virtual concierge. How can I assist you today? I can help with information about our amenities or guide you through a booking."
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize Gemini Service when API Key is set
  const gemini = useMemo(() => {
    if (!isKeySet || !apiKey) return null;
    return new GeminiAssistant(apiKey);
  }, [apiKey, isKeySet]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isKeySet) {
      scrollToBottom();
    }
  }, [messages, isKeySet]);

  const handleKeySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (apiKey.trim().length > 10) {
      setIsKeySet(true);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading || !gemini) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const responseText = await gemini.sendMessage(userMessage.content);
      
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: responseText
      };
      
      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error(error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: "I'm sorry, I encountered an error. Please check your API Key and try again.",
        isError: true
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !gemini) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        gemini.setKnowledgeBase(text);
        
        const systemMsg: Message = {
          id: Date.now().toString(),
          role: 'system',
          content: `✅ Document "${file.name}" uploaded successfully! I can now answer questions based on its content.`
        };
        setMessages(prev => [...prev, systemMsg]);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // 1. API KEY ENTRY SCREEN
  if (!isKeySet) {
    return (
      <div className="flex h-screen bg-slate-100 items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 rounded-full bg-teal-600 flex items-center justify-center shadow-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11.536 19.464a2.5 2.5 0 01-.884.536L6.5 21l.5-4.146a2.5 2.5 0 01.536-.884l7.636-7.636A6 6 0 1015 7z" />
              </svg>
            </div>
          </div>
          
          <h1 className="text-2xl font-bold text-center text-slate-800 mb-2">The Grand Hotel AI</h1>
          <p className="text-center text-slate-500 mb-8 text-sm">
            Enter your Google Gemini API Key to start the demo.
          </p>

          <form onSubmit={handleKeySubmit} className="space-y-4">
            <div>
              <label htmlFor="apiKey" className="block text-sm font-medium text-slate-700 mb-1">
                API Key
              </label>
              <input
                type="password"
                id="apiKey"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-sm rounded-lg focus:ring-teal-500 focus:border-teal-500 p-3 shadow-inner"
                required
              />
              <p className="mt-2 text-xs text-slate-400">
                Your key is used only in this browser session and is never saved to a server.
                <br/>
                <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-teal-600 hover:underline">
                  Get a key here
                </a>
              </p>
            </div>
            
            <Button 
              type="submit" 
              className="w-full justify-center"
              disabled={apiKey.length < 10}
            >
              Start Concierge
            </Button>
          </form>
        </div>
      </div>
    );
  }

  // 2. MAIN CHAT SCREEN
  return (
    <div className="flex h-screen bg-slate-100 items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col h-[85vh] md:h-[90vh] border border-slate-200">
        
        {/* Header */}
        <header className="bg-teal-700 text-white p-4 sm:p-6 flex items-center justify-between shadow-sm shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">The Grand Hotel</h1>
              <p className="text-teal-100 text-xs font-medium">Virtual Concierge & Booking Assistant</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {/* RAG Upload Button */}
            <div className="relative">
              <input 
                type="file" 
                id="kb-upload" 
                className="hidden" 
                accept=".txt,.md,.json,.csv"
                onChange={handleFileUpload}
              />
              <label 
                htmlFor="kb-upload" 
                className="cursor-pointer flex items-center gap-2 bg-teal-800/60 hover:bg-teal-800 text-xs text-white px-3 py-2 rounded-lg transition-colors border border-teal-600"
                title="Upload a text document to update the AI's knowledge base"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m3.75 9v6m3-3H9m1.5-12H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                </svg>
                <span className="hidden sm:inline">Add Knowledge</span>
              </label>
            </div>

            <div className="hidden md:block text-xs bg-teal-800/50 px-3 py-1 rounded-full text-teal-100 border border-teal-600/50">
              Powered by Gemini
            </div>
          </div>
        </header>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50 space-y-6">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex w-full ${
                msg.role === 'system' ? 'justify-center' : 
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {msg.role === 'system' ? (
                <div className="bg-teal-50 text-teal-800 text-xs py-1 px-4 rounded-full border border-teal-100 flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
                  </svg>
                  {msg.content}
                </div>
              ) : (
                <div className={`flex max-w-[85%] sm:max-w-[75%] gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                  
                  {/* Avatar */}
                  <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold ${
                    msg.role === 'user' 
                      ? 'bg-indigo-600 text-white' 
                      : 'bg-teal-600 text-white'
                  }`}>
                    {msg.role === 'user' ? 'ME' : 'AI'}
                  </div>

                  {/* Bubble */}
                  <div className={`p-4 rounded-2xl shadow-sm text-sm sm:text-base leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white rounded-tr-none'
                      : 'bg-white text-slate-700 border border-slate-200 rounded-tl-none'
                  } ${msg.isError ? 'bg-red-50 text-red-600 border-red-200' : ''}`}>
                    {msg.content}
                  </div>
                </div>
              )}
            </div>
          ))}
          
          {/* Loading Indicator */}
          {isLoading && (
            <div className="flex w-full justify-start">
              <div className="flex max-w-[75%] gap-3">
                <div className="w-8 h-8 rounded-full bg-teal-600 text-white flex-shrink-0 flex items-center justify-center text-xs font-bold">
                  AI
                </div>
                <div className="bg-white p-4 rounded-2xl rounded-tl-none border border-slate-200 shadow-sm flex items-center gap-1">
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-white border-t border-slate-200 shrink-0">
          <form 
            onSubmit={handleSendMessage}
            className="flex gap-2 relative max-w-4xl mx-auto"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about amenities or make a reservation..."
              className="flex-1 bg-slate-50 border border-slate-300 text-slate-900 text-sm rounded-lg focus:ring-teal-500 focus:border-teal-500 block w-full p-3.5 shadow-inner transition-all"
              disabled={isLoading}
            />
            <Button 
              type="submit" 
              disabled={!input.trim() || isLoading}
              className="px-6"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
              </svg>
            </Button>
          </form>
          <div className="text-center mt-2">
             <p className="text-[10px] text-slate-400">
               AI can make mistakes. Please double-check booking details.
             </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;