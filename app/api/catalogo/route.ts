import { NextResponse } from 'next/server';

const ANILIST_QUERY = `
  query ($page: Int, $ano: Int, $temporada: MediaSeason) {
    Page(page: $page, perPage: 50) {
      media(
        type: ANIME, 
        isAdult: false, 
        genre_not_in: ["Ecchi", "Hentai"], 
        seasonYear: $ano,
        season: $temporada,
        sort: POPULARITY_DESC
      ) {
        id
        title { romaji english native }
        coverImage { extraLarge large }
        averageScore
        episodes
      }
    }
  }
`;

async function fetchPagina(page: number, ano: number, temporada: string) {
  try {
    const response = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json', 
        'Accept': 'application/json',
        'User-Agent': 'AniVerse/1.0 (https://www.aniverse.com.br)'
      },
      body: JSON.stringify({ 
        query: ANILIST_QUERY, 
        variables: { page, ano, temporada } 
      }),
      next: { revalidate: 21600 } // Cache de 6 horas
    });

    if (!response.ok) return null;
    const json = await response.json();
    if (json.errors) return null;
    
    return json.data.Page.media;
  } catch (error) {
    return null;
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const ano = parseInt(searchParams.get('ano') || new Date().getFullYear().toString());
  const temporada = searchParams.get('temporada') || 'WINTER';

  try {
    const paginas = [1, 2, 3]; // Até 150 animes por temporada
    const resultados = await Promise.all(paginas.map(p => fetchPagina(p, ano, temporada)));

    const todosAnimes = resultados
      .flatMap(res => res || [])
      .filter((anime: any) => anime !== null);

    const animesUnicos = Array.from(
      new Map(todosAnimes.map(anime => [anime.id, anime])).values()
    );

    const animesFormatados = animesUnicos.map((anime: any) => ({
      id: anime.id,
      title: anime.title.english || anime.title.romaji,
      coverUrl: anime.coverImage.large,
      score: anime.averageScore || 0,
      // Não tem horário aqui, então usamos a quantidade de episódios
      episodes: anime.episodes || '?',
      source: 'anilist'
    })).sort((a, b) => (b.score || 0) - (a.score || 0));

    return NextResponse.json({ animes: animesFormatados });

  } catch (error) {
    console.error("Erro na rota do catálogo:", error);
    return NextResponse.json({ animes: [], error: "Falha interna" }, { status: 500 });
  }
}