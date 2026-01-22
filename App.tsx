
import React, { useState } from 'react';
import { ChatInterface } from './components/ChatInterface';
import { PDFContext } from './types';

const App: React.FC = () => {
  const [pdfContext, setPdfContext] = useState<PDFContext | null>(null);

  const handlePDFUpload = async (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const simulatedText = `Extracted from ${file.name}: 
        This document outlines our services: 
        1. Professional Consultation ($100/hr)
        2. Dental Checkup ($80)
        3. Spa Relaxation ($120)
        Operating Hours: 9 AM - 6 PM, Mon-Sat. 
        Cancellation Policy: 24h notice required.
        ${text.substring(0, 500)}`;

      setPdfContext({
        fileName: file.name,
        content: simulatedText
      });
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex h-screen flex-col items-center justify-center p-4 md:p-8">
      {/* Background Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-600/20 blur-[120px] rounded-full -z-10"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-teal-600/20 blur-[120px] rounded-full -z-10"></div>

      <main className="w-full max-w-5xl h-full flex flex-col gap-6">
        <header className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight">
              <span className="aurora-text">ZenBook AI</span>
            </h1>
            <p className="text-slate-400 font-medium mt-1">
              Elevating your booking experience through intelligence.
            </p>
          </div>
          
          <div className="flex items-center gap-3 px-5 py-2 glass rounded-full shadow-2xl">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-teal-500"></span>
            </span>
            <span className="text-sm font-semibold text-slate-200">System Live</span>
          </div>
        </header>

        <section className="flex-1 min-h-0 glass rounded-3xl shadow-2xl overflow-hidden relative">
          <ChatInterface 
            pdfContext={pdfContext} 
            onPDFUpload={handlePDFUpload} 
          />
        </section>

        <footer className="text-center">
          <p className="text-xs text-slate-500 uppercase tracking-widest font-bold">
            Powered by Gemini 2.5 • Secured & Scalable
          </p>
        </footer>
      </main>
    </div>
  );
};

export default App;
