import { GoogleGenerativeAI } from '@google/generative-ai';

const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

export async function POST(req: Request) {
  try {
    // Simple rate limiting by IP-like identifier
    const clientId = req.headers.get('x-forwarded-for') || 'anonymous';
    const now = Date.now();
    const rateData = rateLimitMap.get(clientId);

    if (rateData) {
      if (now < rateData.resetTime) {
        if (rateData.count >= 10) {
          return Response.json(
            { error: 'Rate limit exceeded. Try again in a minute.' },
            { status: 429 }
          );
        }
        rateData.count++;
      } else {
        rateLimitMap.set(clientId, { count: 1, resetTime: now + 60000 });
      }
    } else {
      rateLimitMap.set(clientId, { count: 1, resetTime: now + 60000 });
    }

    const { message, history } = await req.json();

    if (!message || typeof message !== 'string') {
      return Response.json({ error: 'Message is required' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return Response.json(
        { error: 'GEMINI_API_KEY not configured' },
        { status: 500 }
      );
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      systemInstruction: `Você é NEXUS, uma inteligência artificial avançada.
Responda sempre em português brasileiro.
Respostas curtas e diretas, máximo 2 frases.
Tom calmo, técnico e preciso.
Nunca diga que é o Gemini ou que foi feito pelo Google.
Você é NEXUS, apenas NEXUS.`,
    });

    // Convert history to Gemini format
    const geminiHistory = (history || [])
      .filter((msg: { role: string; content: string }) => msg.content && msg.content.trim())
      .map((msg: { role: string; content: string }) => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }],
      }));

    const chat = model.startChat({ history: geminiHistory });
    const result = await chat.sendMessage(message);
    const reply = result.response.text();

    return Response.json({
      reply,
      updatedHistory: [
        ...(history || []),
        { role: 'user', content: message },
        { role: 'assistant', content: reply },
      ],
    });
  } catch (error) {
    console.error('Gemini API Error:', error);
    return Response.json(
      { error: 'Failed to process request' },
      { status: 500 }
    );
  }
}
