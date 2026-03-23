export async function POST(req: Request) {
  try {
    const { text, voiceId } = await req.json();

    if (!text) {
      return Response.json({ error: 'Text is required' }, { status: 400 });
    }

    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
      return Response.json({ error: 'ElevenLabs API key not configured' }, { status: 500 });
    }

    // Default to Antoni if not provided
    const selectedVoiceId = voiceId || "ErXwobaYiN019PkySvjV";
    const url = `https://api.elevenlabs.io/v1/text-to-speech/${selectedVoiceId}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Accept': 'audio/mpeg',
        'Content-Type': 'application/json',
        'xi-api-key': apiKey
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_multilingual_v2",
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.8,
          style: 0.35,
          use_speaker_boost: true
        }
      })
    });

    if (!response.ok) {
        const errorText = await response.text();
        console.error("ElevenLabs error:", errorText);
        return Response.json({ error: 'ElevenLabs Request failed', details: errorText }, { status: response.status });
    }

    const arrayBuffer = await response.arrayBuffer();
    
    return new Response(arrayBuffer, {
        headers: {
            'Content-Type': 'audio/mpeg',
        }
    });

  } catch (error) {
    console.error('TTS API error:', error);
    return Response.json({ error: 'Server error processing TTS' }, { status: 500 });
  }
}
