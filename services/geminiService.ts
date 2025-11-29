import { GoogleGenAI } from "@google/genai";
import { RedactionConfig, AIConfig } from "../types";

export class AiService {
  private config: AIConfig;

  constructor(config: AIConfig) {
    this.config = config;
  }

  /**
   * Generates a prompt based on the user's redaction configuration.
   */
  private getSystemInstruction(config: RedactionConfig): string {
    const targets = [];
    
    // Core PII
    if (config.names) targets.push("- PEOPLE NAMES / 姓名 (replace with [CLIENT_NAME], [DEFENDANT], [PLAINTIFF] etc based on context)");
    if (config.dates) targets.push("- SPECIFIC DATES / 具体日期 (replace with [DATE])");
    if (config.addresses) targets.push("- PHYSICAL ADDRESSES / 地址 (replace with [ADDRESS])");
    if (config.idNumbers) targets.push("- ID NUMBERS/SSN/PASSPORT / 身份证号 (replace with [ID_NUMBER])");
    if (config.financials) targets.push("- MONETARY AMOUNTS/BANK ACCOUNTS / 金额或银行账号 (replace with [AMOUNT] or [ACCOUNT_NUM])");
    if (config.organizations) targets.push("- COMPANY/ORGANIZATION NAMES / 公司名称 (replace with [COMPANY_NAME])");
    
    // Legal Specific
    if (config.courtNames) targets.push("- COURT NAMES / 法院名称 (replace with [COURT_NAME])");
    if (config.caseNumbers) targets.push("- CASE NUMBERS / 案号 (replace with [CASE_NO])");

    // Custom
    if (config.customInstructions && config.customInstructions.trim() !== "") {
      targets.push(`- USER DEFINED: ${config.customInstructions}`);
    }

    return `
      You are an expert legal document desensitization AI, specialized in handling both English and Chinese legal documents.
      Your task is to transcribe and process the user's document.
      
      CRITICAL INSTRUCTIONS:
      1. PRESERVE the exact structure, paragraphs, and legal phrasing of the original document.
      2. DETECT and REPLACE specific sensitive information based on the list below.
      3. Do NOT summarize. Output the FULL document content with redactions applied.
      4. If the document is an image/scan, perform high-accuracy OCR first, then redact.
      5. MAINTAIN the original language of the document (do not translate unless asked).
      
      TARGETS FOR REDACTION:
      ${targets.join('\n')}
      
      OUTPUT FORMAT:
      Return plain text/markdown that mimics the visual structure of the original document.
    `;
  }

  /**
   * Main entry point to process document based on provider
   */
  async desensitizeDocument(
    base64Data: string, 
    mimeType: string, 
    redactionConfig: RedactionConfig
  ): Promise<string> {
    if (this.config.provider === 'gemini') {
      return this.processWithGemini(base64Data, mimeType, redactionConfig);
    } else {
      return this.processWithLocal(base64Data, mimeType, redactionConfig);
    }
  }

  /**
   * Sends the file to Gemini 2.5 Flash for processing.
   */
  private async processWithGemini(
    base64Data: string, 
    mimeType: string, 
    config: RedactionConfig
  ): Promise<string> {
    try {
      if (!this.config.geminiKey) throw new Error("Gemini API Key is missing");

      const ai = new GoogleGenAI({ apiKey: this.config.geminiKey });
      const modelId = 'gemini-2.5-flash'; 
      
      const response = await ai.models.generateContent({
        model: modelId,
        contents: {
          parts: [
            {
              inlineData: {
                data: base64Data,
                mimeType: mimeType
              }
            },
            {
              text: "Please process this document and redact sensitive information as per system instructions. Return the full text."
            }
          ]
        },
        config: {
          systemInstruction: this.getSystemInstruction(config),
          temperature: 0.1, 
        }
      });

      return response.text || "Error: No text generated.";
    } catch (error: any) {
      console.error("Gemini API Error:", error);
      throw new Error(error.message || "Failed to process document with Gemini.");
    }
  }

  /**
   * Sends the file to a Local AI endpoint (OpenAI Compatible)
   */
  private async processWithLocal(
    base64Data: string, 
    mimeType: string, 
    config: RedactionConfig
  ): Promise<string> {
    try {
      const local = this.config.localConfig;
      if (!local) throw new Error("Local AI configuration is missing");

      // Construct Payload
      const systemInstruction = this.getSystemInstruction(config);
      
      const messages = [
        { role: "system", content: systemInstruction },
        {
          role: "user",
          content: [
            { type: "text", text: "Please process this document and redact sensitive information. Return the full text." },
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType};base64,${base64Data}`
              }
            }
          ]
        }
      ];

      // Clean up base url
      const baseUrl = local.baseUrl.replace(/\/$/, ""); 
      const endpoint = `${baseUrl}/chat/completions`;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${local.apiKey || 'dummy'}`
        },
        body: JSON.stringify({
          model: local.modelName,
          messages: messages,
          temperature: 0.1,
          stream: false
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Local API Error (${response.status}): ${errText}`);
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;
      
      return content || "Error: Local model returned empty response.";

    } catch (error: any) {
      console.error("Local AI Error:", error);
      throw new Error(`Failed to contact Local AI: ${error.message}. Ensure your local server (e.g., Ollama) is running and CORS is enabled.`);
    }
  }
}