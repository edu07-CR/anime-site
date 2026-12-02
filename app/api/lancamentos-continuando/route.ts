import { NextResponse } from 'next/server';

const ANILIST_QUERY = `
  query ($page: Int, $anoAtual: Int) {
    Page(page: $page, perPage: 50) {
      media(
        status: RELEASING, 
        type: ANIME, 
        isAdult: false, 
        genre_not_in: ["Ecchi", "Hentai"], 
        seasonYear: $anoAtual,
        sort: POPULARITY_DESC
      ) {
        id
        title { romaji english native }
        coverImage { extraLarge large }
        averageScore
        season # ADICIONADO AQUI (WINTER, SPRING, SUMMER, FALL)
        seasonYear # ADICIONADO AQUI (2026)
        nextAiringEpisode { airingAt timeUntilAiring episode }
      }
    }
  }
`;

async function fetchPagina(page: number) {
  try {
    const anoAtual = new Date().getFullYear();

    const response = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json', 
        'Accept': 'application/json',
        'User-Agent': 'AniVerse/1.0 (https://www.aniverse.com.br)'
      },
      body: JSON.stringify({ 
        query: ANILIST_QUERY, 
        variables: { page, anoAtual } 
      }),
      next: { revalidate: 21600 }
    });

    if (!response.ok) return null;
    const json = await response.json();
    if (json.errors) return null;
    
    return json.data.Page.media;
  } catch (error) {
    return null;
  }
}

export async function GET() {
  try {
    const paginas = [1, 2, 3, 4];
    const resultados = await Promise.all(paginas.map(p => fetchPagina(p)));

    const todosAnimes = resultados
      .flatMap(res => res || [])
      .filter((anime: any) => anime && anime.nextAiringEpisode !== null);

    const animesUnicos = Array.from(
      new Map(todosAnimes.map(anime => [anime.id, anime])).values()
    );

    const animesFormatados = animesUnicos.map((anime: any) => {
      const dataLancamento = new Date(anime.nextAiringEpisode.airingAt * 1000);
      const formattedTime = dataLancamento.toLocaleTimeString('pt-BR', {
        hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo'
      });

      // TRADUZINDO A TEMPORADA PARA O PORTUGUÊS
      let temporadaPT = 'Desconhecida';
      if (anime.season === 'WINTER') temporadaPT = 'Inverno';
      if (anime.season === 'SPRING') temporadaPT = 'Primavera';
      if (anime.season === 'SUMMER') temporadaPT = 'Verão';
      if (anime.season === 'FALL') temporadaPT = 'Outono';

      return {
        id: anime.id,
        title: anime.title.english || anime.title.romaji,
        coverUrl: anime.coverImage.large,
        score: anime.averageScore || 0,
        formattedTime,
        episode: anime.nextAiringEpisode.episode,
        season: anime.season, // Enviando o código (WINTER, etc)
        seasonName: temporadaPT, // Enviando o nome em PT
        seasonYear: anime.seasonYear,
        source: 'anilist'
      };
    }).sort((a, b) => (b.score || 0) - (a.score || 0));

    return NextResponse.json({ animes: animesFormatados });

  } catch (error) {
    console.error("Erro na rota:", error);
    return NextResponse.json({ animes: [], error: "Falha interna" }, { status: 500 });
  }
}