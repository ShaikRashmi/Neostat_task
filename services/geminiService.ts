
import { GoogleGenAI, Type, FunctionDeclaration, GenerateContentResponse } from "@google/genai";
import { BookingPayload } from "../types";
import { dbService } from "./dbService";

const saveBookingTool: FunctionDeclaration = {
  name: "save_booking",
  description: "Persists a confirmed booking to the database.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      name: { type: Type.STRING, description: "Customer's full name" },
      email: { type: Type.STRING, description: "Customer's email address" },
      phone: { type: Type.STRING, description: "Customer's phone number" },
      type: { type: Type.STRING, description: "The service type (e.g., Dental Checkup, Haircut)" },
      date: { type: Type.STRING, description: "The booking date (YYYY-MM-DD)" },
      time: { type: Type.STRING, description: "The booking time (HH:MM)" },
    },
    required: ["name", "email", "phone", "type", "date", "time"],
  },
};

const sendEmailTool: FunctionDeclaration = {
  name: "send_confirmation_email",
  description: "Simulates sending a confirmation email to the user.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      email: { type: Type.STRING, description: "Recipient email address" },
      bookingId: { type: Type.STRING, description: "The ID of the saved booking" },
      details: { type: Type.STRING, description: "Summary of booking details" },
    },
    required: ["email", "bookingId", "details"],
  },
};

export const initGemini = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API_KEY environment variable is not set.");
  }
  return new GoogleGenAI({ apiKey });
};

export const getSystemInstruction = (pdfContext?: string) => `
You are ZenBook, a professional and friendly AI Booking Assistant. 
Your goal is to help users book services and answer questions about our business.

BUSINESS KNOWLEDGE (RAG CONTEXT):
${pdfContext || "No specific document uploaded. Use general professional knowledge."}

CORE BEHAVIOR:
1. GREETING: Start by welcoming the user and asking how you can help.
2. INTENT DETECTION: Determine if the user wants to book a service or just ask a question.
3. RAG: If a user asks a question about services, pricing, or policies, use the BUSINESS KNOWLEDGE provided.
4. BOOKING FLOW:
   - If they want to book, you MUST collect: Name, Email, Phone, Service Type, Date, Time.
   - Ask for missing fields naturally. 
   - Once ALL fields are collected, summarize them and ask for explicit confirmation (e.g., "Would you like me to go ahead and book this for you?").
   - DO NOT call 'save_booking' until the user says "Yes" or confirms.
5. AFTER CONFIRMATION:
   - Call 'save_booking' with the details.
   - Call 'send_confirmation_email' to notify the user.
   - Provide the Booking ID to the user.

VALIDATION:
- Ensure dates are YYYY-MM-DD if possible, or relative (today, tomorrow).
- Emails must look like valid emails.
- Be polite and patient.
`;

export const processAIResponse = async (
  ai: ReturnType<typeof initGemini>,
  messages: { role: 'user' | 'model', parts: { text: string }[] }[],
  pdfContext: string
) => {
  const model = "gemini-3-flash-preview";
  
  const response: GenerateContentResponse = await ai.models.generateContent({
    model,
    contents: messages,
    config: {
      systemInstruction: getSystemInstruction(pdfContext),
      tools: [{ functionDeclarations: [saveBookingTool, sendEmailTool] }],
    },
  });

  // Safe access to text
  let text = "";
  try {
    text = response.text || "";
  } catch (e) {
    console.warn("No text in response, likely a tool call or blocked response.", e);
  }

  const functionCalls = response.functionCalls || [];
  const toolResults: any[] = [];

  for (const call of functionCalls) {
    try {
      if (call.name === 'save_booking') {
        const args = call.args as unknown as BookingPayload;
        const bookingId = dbService.saveBooking({
          customerName: args.name,
          customerEmail: args.email,
          phone: args.phone,
          bookingType: args.type,
          date: args.date,
          time: args.time,
          customerId: "", 
        });
        toolResults.push({ id: call.id, name: call.name, response: { success: true, bookingId } });
      } else if (call.name === 'send_confirmation_email') {
        toolResults.push({ id: call.id, name: call.name, response: { success: true, message: "Email dispatched successfully" } });
      }
    } catch (toolError) {
      console.error(`Error executing tool ${call.name}:`, toolError);
      toolResults.push({ id: call.id, name: call.name, response: { success: false, error: "Internal tool execution error" } });
    }
  }

  return { text, toolResults };
};
