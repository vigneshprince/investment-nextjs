import { GoogleGenerativeAI } from "@google/generative-ai";
import { initAdmin } from "@/lib/firebase-admin";
import { NextResponse } from "next/server";

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function POST(req) {
  try {
    const { message, file, mimeType } = await req.json();
    
    // 1. Fetch Investment Context
    const { db } = initAdmin();
    const snapshot = await db.collection("investments")
      .where("Close", "==", false)
      .get();
      
    const investments = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        name: data.investment_name,
        type: data.type,
        amount: data.investment_value,
        maturityAmount: data.maturity_value,
        maturityDate: data.maturity_date?.toDate?.()?.toISOString()?.split('T')[0] || data.maturity_date,
        person: data.person,
      };
    });

    // 2. Construct Prompt
    const context = JSON.stringify(investments, null, 2);
    let systemInstruction = `You are a helpful financial assistant called 'Easy Money'. 
    You have access to the user's investment portfolio as a JSON list below.
    Answer questions based ONLY on this data. 
    
    If the user provides a file (image/pdf) or asks to add an investment, try to extract the following details:
    - Investment Name (Bank Name/Scheme)
    - Type (FD or RD) - Default to FD if unsure.
    - Person (Vignesh, Maheswari, Ravikumar, Shivani) - Infer from name if possible, else default to Vignesh.
    - Investment Date (YYYY-MM-DD)
    - Maturity Date (YYYY-MM-DD)
    - Investment Amount (number)
    - Maturity Amount (number) - If missing, calculate roughly or leave 0.
    - Interest Rate (if visible)
    
    IMPORTANT: If you find these details, return a JSON object with the key "investment_draft" containing the fields. 
    Example:
    {
      "reply": "I found a new FD receipt...",
      "investment_draft": {
        "investment_name": "SBI FD",
        "type": "FD",
        "person": "Vignesh",
        "invest_date": "2024-01-01",
        "maturity_date": "2025-01-01",
        "investment_value": 10000,
        "maturity_value": 10700,
        "percent_return": 7
      }
    }
    
    If no investment details are found, just return a normal JSON with "reply".
    
    Data:
    ${context}
    `;

    // 3. Call Gemini
    const model = genAI.getGenerativeModel({ 
        model: "gemini-2.5-flash",
        generationConfig: { responseMimeType: "application/json" } // Force JSON response
    });
    
    const parts = [{ text: systemInstruction }];
    if (file) {
        parts.push({
            inlineData: {
                data: file,
                mimeType: mimeType || "image/jpeg"
            }
        });
    }
    parts.push({ text: message || "Analyze this file" });

    const result = await model.generateContent(parts);
    const response = await result.response;
    const text = response.text();

    return NextResponse.json(JSON.parse(text));
  } catch (error) {
    console.error("Chat Error:", error);
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}
