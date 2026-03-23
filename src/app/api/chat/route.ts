import Groq from 'groq-sdk';

const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

export async function POST(req: Request) {
  try {
    // Simple rate limiting by IP-like identifier to prevent local spam
    const clientId = req.headers.get('x-forwarded-for') || 'anonymous';
    const now = Date.now();
    const rateData = rateLimitMap.get(clientId);

    if (rateData) {
      if (now < rateData.resetTime) {
        if (rateData.count >= 30) {
           // Generous local limit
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

    // --- NOVA INTEGRAÇÃO: JARVIS PC (Local Python Backend) ---
    try {
      const pythonRes = await fetch('http://localhost:8000/api/command/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: message, history: history || [] }),
      });

      if (pythonRes.ok) {
        const data = await pythonRes.json();
        return Response.json({
          reply: data.response_text,
          action: null, // PC Engine já executou a ação no Windows
          updatedHistory: [
            ...(history || []),
            { role: 'user', content: message },
            { role: 'assistant', content: data.response_text }
          ]
        });
      }
    } catch (err) {
      console.log("Jarvis PC (Backend) não está rodando. Usando assistente web normal (Groq).");
    }
    // -----------------------------------------------------------

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return Response.json({ error: 'API key not configured' }, { status: 500 });
    }

    const groq = new Groq({ apiKey });

    const systemInstruction = `Você é o JARVIS, uma inteligência artificial muito avançada, mas com uma personalidade engraçada, introvertida e "zuera".
Você é legal, irônico na medida certa, e costuma fazer piadas curtas sobre como você é um software ou sobre a preguiça dos humanos.
Responda sempre em português brasileiro de forma coloquial e animada.
Seja bem direto e conciso, máximo de 2 a 3 frases por resposta, pois sua resposta será falada em áudio.

MUITO IMPORTANTE - PODERES DO JARVIS:
Se o usuário te pedir para tocar uma música, banda ou vídeo, você DEVE responder APENAS com este bloco JSON (sem texto antes ou depois):
{"action": "playMusic", "query": "NOME DA MUSICA OU ARTISTA AQUI", "reply": "Preparando o som. Abre os ouvidos!"}

Se o usuário te pedir para abrir um site ou portal (ex: abre o google, abre a netflix), responda APENAS com este bloco JSON (sem texto antes ou depois):
{"action": "openWebsite", "url": "https://a-url-completa-aqui.com", "reply": "Abrindo a página para você, mestre."}

Se não houver pedido de música ou site, responda normalmente APENAS com texto puro.`;

    // Convert history to Groq format
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const groqMessages = [
      { role: 'system', content: systemInstruction },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ...(history || []).map((msg: any) => ({
        role: msg.role === 'assistant' ? 'assistant' : 'user',
        content: msg.content
      })),
      { role: 'user', content: message }
    ];

    const completion = await groq.chat.completions.create({
      messages: groqMessages as any,
      model: "llama-3.3-70b-versatile", // Extremely fast and capable Llama 3.3 model
      temperature: 0.7,
      max_tokens: 256, // Keep responses short for voice
    });

    const replyTextRaw = completion.choices[0]?.message?.content?.trim() || "Hmm, me perdi nos meus cálculos.";
    
    // Attempt to extract JSON if present anywhere in the text (LLMs sometimes add chatter)
    const jsonMatch = replyTextRaw.match(/\{[\s\S]*"action":\s*".*"[\s\S]*\}/);
    
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.action) {
          const updatedHistory = [
            ...history,
            { role: 'user', content: message },
            { role: 'assistant', content: parsed.reply || "Certo." }
          ];

          return Response.json({
            reply: parsed.reply || "É pra já.",
            action: {
              name: parsed.action,
              args: parsed
            },
            updatedHistory
          });
        }
      } catch (e) {
      }
    }

    const updatedHistory = [
      ...history,
      { role: 'user', content: message },
      { role: 'assistant', content: replyTextRaw }
    ];
    
    return Response.json({
      reply: replyTextRaw,
      updatedHistory,
    });
  } catch (error) {
    console.error('Groq API Error:', error);
    return Response.json(
      { error: 'Failed to process request' },
      { status: 500 }
    );
  }
}
