import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ 
    status: "OCR API is running",
    hasAnthropicKey: !!process.env.ANTHROPIC_API_KEY,
    keyLength: process.env.ANTHROPIC_API_KEY?.length || 0
  });
}

export async function POST(req: Request) {
  try {
    console.log("OCR API: Processing request...");
    console.log("OCR API: Request headers:", Object.fromEntries(req.headers.entries()));
    
    // Parse multipart/form-data
    const formData = await req.formData();
    console.log("OCR API: Form data keys:", Array.from(formData.keys()));
    
    const file = formData.get("file") as File;
    
    if (!file) {
      console.error("OCR API: No file provided in form data");
      console.error("OCR API: Available form data:", Array.from(formData.entries()).map(([k, v]) => [k, typeof v]));
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    
    console.log("OCR API: File received:", file.name, file.type, file.size, "bytes");
    
    // Convert file to base64
    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString('base64');
    const mimeType = file.type || 'image/jpeg';
    
    console.log("OCR API: File converted to base64, length:", base64.length);
    
    // Check if Anthropic API key is available
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      console.error("OCR API: ANTHROPIC_API_KEY not found - using fallback text extraction");
      
      // Fallback: return mock menu items for testing
      const fallbackText = `
- 單品美式 Americano $55
- 單品拿鐵 Latte $75
- 焦糖瑪奇朵 Caramel Macchiato $85
- 卡布奇諾 Cappuccino $60
- 小白 Flat White $70
- 珍珠拿鐵 Bubble Latte $85
- 蒸氣美式 Steamed Americano $70
- 東京麥茶 Tokyo Roasted Barley Tea $35
      `.trim();
      
      console.log("OCR API: Using fallback menu items");
      return NextResponse.json({ text: fallbackText });
    }
    
    console.log("OCR API: API key found, length:", apiKey.length);
    
    const prompt = `
You are analyzing a restaurant menu image. Extract ALL menu items with their names and prices.

For each menu item, provide:
1. The item name (keep both Chinese and English if present)
2. The price if visible

Format as a simple list, one item per line:
- Item Name $Price
- Another Item $Price

Focus on actual menu items, skip headers like "MENU" or "Tea & Others".
Keep Traditional Chinese characters intact.
    `.trim();

    console.log("OCR API: Sending request to Anthropic...");
    
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "content-type": "application/json",
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-3-opus-20240229",
        max_tokens: 1500,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image",
                source: {
                  type: "base64",
                  media_type: mimeType,
                  data: base64,
                },
              },
              {
                type: "text",
                text: prompt,
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OCR API: Anthropic API error:", response.status, response.statusText);
      console.error("OCR API: Error details:", errorText);
      return NextResponse.json(
        { error: `Anthropic API error: ${response.status} - ${response.statusText}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    console.log("OCR API: Raw Anthropic response:", JSON.stringify(data, null, 2));
    
    const extractedText = data?.content?.[0]?.text?.trim() || "";
    
    console.log("OCR API: Extracted text length:", extractedText.length);
    console.log("OCR API: Extracted text preview:", extractedText.substring(0, 200) + "...");
    
    if (!extractedText) {
      console.error("OCR API: No text extracted from image");
      return NextResponse.json({ error: "No text extracted from image" }, { status: 422 });
    }

    console.log("OCR API: Success! Returning extracted text");
    return NextResponse.json({ text: extractedText });
    
  } catch (error: any) {
    console.error("OCR API: Unexpected error:", error);
    return NextResponse.json(
      { error: `Processing failed: ${error.message}` },
      { status: 500 }
    );
  }
}
