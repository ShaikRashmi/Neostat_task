import { 
  GoogleGenAI, 
  Chat, 
  Type, 
  FunctionDeclaration, 
  Tool,
  Content
} from "@google/genai";
import { SYSTEM_INSTRUCTION, MOCK_KNOWLEDGE_BASE } from "../constants";
import { ToolName } from "../types";

// Tool Definitions
const queryKnowledgeBaseTool: FunctionDeclaration = {
  name: ToolName.QueryKnowledgeBase,
  description: "Queries the hotel knowledge base for information about amenities, policies, times, and services.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: {
        type: Type.STRING,
        description: "The specific topic or question to search for (e.g., 'check-in time', 'pool hours')."
      }
    },
    required: ["query"]
  }
};

const saveBookingTool: FunctionDeclaration = {
  name: ToolName.SaveBookingToDb,
  description: "Saves a confirmed booking to the database. Use ONLY after user confirmation.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      fullName: { type: Type.STRING },
      email: { type: Type.STRING },
      phoneNumber: { type: Type.STRING },
      serviceType: { type: Type.STRING },
      date: { type: Type.STRING, description: "YYYY-MM-DD format" },
      time: { type: Type.STRING }
    },
    required: ["fullName", "email", "phoneNumber", "serviceType", "date", "time"]
  }
};

const sendEmailTool: FunctionDeclaration = {
  name: ToolName.SendEmailConfirmation,
  description: "Sends an email confirmation to the user. Use immediately after saving booking.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      email: { type: Type.STRING },
      fullName: { type: Type.STRING },
      bookingId: { type: Type.STRING }
    },
    required: ["email", "fullName"]
  }
};

const tools: Tool[] = [{
  functionDeclarations: [queryKnowledgeBaseTool, saveBookingTool, sendEmailTool]
}];

export class GeminiAssistant {
  private chat: Chat;
  private dynamicKnowledgeBase: string = "";
  
  constructor() {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    this.chat = ai.chats.create({
      model: 'gemini-3-flash-preview',
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        tools: tools,
      }
    });
  }

  /**
   * Updates the dynamic knowledge base with new text content.
   * This content will be searched when the model queries the knowledge base.
   */
  public setKnowledgeBase(text: string) {
    this.dynamicKnowledgeBase = text;
    console.log(`[GeminiService] Knowledge Base updated. Length: ${text.length} chars.`);
  }

  // Handles the conversational loop including function calls
  async sendMessage(message: string): Promise<string> {
    try {
      // 1. Send user message
      let result = await this.chat.sendMessage({ message });
      
      // 2. Check if the model wants to call a function
      let responseText = result.text;
      
      // We need to check for function calls in the candidates
      const candidate = result.candidates?.[0];
      
      if (!candidate) return "I'm having trouble connecting. Please try again.";

      // Loop to handle potential multiple function calls (sequential)
      let currentContent = candidate.content;

      while (currentContent && hasFunctionCall(currentContent)) {
         const parts = currentContent.parts || [];
         const functionCalls = parts.filter(p => p.functionCall);
         
         const functionResponses: any[] = [];

         for (const part of functionCalls) {
             if (part.functionCall) {
                 const { name, args, id } = part.functionCall;
                 // Execute the tool method which now has access to 'this'
                 const functionResult = await this.executeFunction(name, args);
                 
                 // Construct response
                 functionResponses.push({
                     id: id,
                     name: name,
                     response: { result: functionResult }
                 });
             }
         }

         // Send the function result back to the model
         if (functionResponses.length > 0) {
             result = await this.chat.sendMessage({
                 message: functionResponses.map(fr => ({
                     functionResponse: fr
                 }))
             });
             
             // Update loop variables for the NEXT turn
             responseText = result.text;
             currentContent = result.candidates?.[0]?.content;
         } else {
             break;
         }
      }

      return responseText || "I processed that, but I don't have a text response.";

    } catch (error) {
      console.error("Gemini Interaction Error:", error);
      return "I apologize, but I encountered a temporary error. Please try again.";
    }
  }

  // Internal method to execute tools with access to instance state
  private async executeFunction(name: string, args: any): Promise<any> {
    console.log(`[System] Executing tool: ${name}`, args);

    // simulate network delay
    await new Promise(resolve => setTimeout(resolve, 600));

    switch (name) {
      case ToolName.QueryKnowledgeBase:
        const q = (args.query || "").toLowerCase();
        
        // 1. Priority: Dynamic Knowledge Base (RAG)
        if (this.dynamicKnowledgeBase) {
          const ragResults = this.performLocalRAG(this.dynamicKnowledgeBase, q);
          if (ragResults) {
            return { result: `Found in uploaded document:\n${ragResults}` };
          }
        }

        // 2. Fallback: Mock Knowledge Base
        const matches = Object.entries(MOCK_KNOWLEDGE_BASE).filter(([key, val]) => 
          q.includes(key) || val.toLowerCase().includes(q)
        );
        if (matches.length > 0) {
          return { result: matches.map(m => m[1]).join(" ") };
        }
        
        return { result: "I searched the available information but couldn't find specific details." };

      case ToolName.SaveBookingToDb:
        const bookingId = "BK-" + Math.floor(Math.random() * 10000);
        return { 
          status: "success", 
          bookingId: bookingId, 
          message: "Booking saved successfully." 
        };

      case ToolName.SendEmailConfirmation:
        return { 
          status: "sent", 
          timestamp: new Date().toISOString(),
          message: `Email sent to ${args.email}` 
        };

      default:
        return { error: "Unknown tool" };
    }
  }

  // Simple client-side RAG implementation
  private performLocalRAG(text: string, query: string): string | null {
    // Split text into rough paragraphs
    const chunks = text.split(/\n\s*\n/).filter(c => c.trim().length > 10);
    const queryTerms = query.toLowerCase().split(/\s+/).filter(w => w.length > 3);

    if (chunks.length === 0) return null;

    // Score chunks based on term occurrence
    const scoredChunks = chunks.map(chunk => {
      const lowerChunk = chunk.toLowerCase();
      let score = 0;
      
      // Bonus for exact phrase match (if query is multi-word)
      if (query.length > 5 && lowerChunk.includes(query)) {
        score += 20;
      }

      // Term matches
      queryTerms.forEach(term => {
        if (lowerChunk.includes(term)) score += 1;
      });

      return { chunk, score };
    });

    // Get top 3 chunks with score > 0
    const topChunks = scoredChunks
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    if (topChunks.length === 0) return null;

    return topChunks.map(item => item.chunk.trim()).join("\n\n---\n\n");
  }
}

// Helper to check for function calls
function hasFunctionCall(content: Content): boolean {
    return content.parts?.some(p => !!p.functionCall) ?? false;
}