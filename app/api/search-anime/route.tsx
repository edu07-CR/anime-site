import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get('q');

    if (!q) {
      return NextResponse.json([]); // Retorna lista vazia se não tiver busca
    }

    const res = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `
          query ($search: String) {
            Page(page: 1, perPage: 10) {
              media(search: $search, type: ANIME, isAdult: false, sort: POPULARITY_DESC) {
                id
                title { romaji english }
                coverImage { extraLarge }
                averageScore
              }
            }
          }
        `,
        variables: { search: q }
      }),
      next: { revalidate: 86400 } // Cache de 24h para buscas
    });

    if (!res.ok) throw new Error('AniList falhou');

    const json = await res.json();
    
    // Mapeia a resposta da AniList para o formato que o seu BuscaGlobal espera
    const results = json.data.Page.media.map((media: any) => ({
      id: media.id,
      title: media.title.english || media.title.romaji,
      coverUrl: media.coverImage.extraLarge,
      score: media.averageScore ? (media.averageScore / 10).toFixed(1) : 'N/A'
    }));

    return NextResponse.json(results);
  } catch (error) {
    console.error('Erro na busca:', error);
    return NextResponse.json({ error: 'Erro na busca' }, { status: 500 });
  }
}