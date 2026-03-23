export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = url.searchParams.get('q');
  
  if (!q) {
    return Response.json({ error: 'Query parameter "q" is required' }, { status: 400 });
  }

  try {
    // Scrape YouTube search results
    const response = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });

    const html = await response.text();
    
    // Look for the first videoId match in the serialized initial data payload of YouTube
    const match = html.match(/"videoRenderer":\{"videoId":"([^"]+)"/);
    if (match && match[1]) {
      return Response.json({ videoId: match[1] });
    } else {
      return Response.json({ error: 'Video not found' }, { status: 404 });
    }
  } catch (err) {
    console.error('YouTube Proxy Error:', err);
    return Response.json({ error: 'Failed to fetch YouTube search' }, { status: 500 });
  }
}
