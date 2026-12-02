import { NextResponse } from 'next/server';

// Query que busca animes em exibição, MAS de temporadas anteriores
const ANILIST_QUERY = `
  query ($page: Int, $temporadaAtual: MediaSeason, $anoAtual: Int) {
    Page(page: $page, perPage: 50) {
      media(
        status: RELEASING, 
        type: ANIME, 
        isAdult: false, 
        genre_not_in: ["Ecchi", "Hentai"], 
        season_not: $temporadaAtual, 
        seasonYear_not: $anoAtual, 
        sort: POPULARITY_DESC
      ) {
        id
        title { romaji english native }
        coverImage { extraLarge large }
        averageScore
        nextAiringEpisode { airingAt timeUntilAiring episode }
      }
    }
  }
`;

async function fetchPagina(page: number) {
  try {
    const dataHoje = new Date();
    const mes = dataHoje.getMonth(); // 0-11
    const ano = dataHoje.getFullYear();

    let temporadaAtual = 'WINTER';
    if (mes >= 3 && mes <= 5) temporadaAtual = 'SPRING';
    else if (mes >= 6 && mes <= 8) temporadaAtual = 'SUMMER';
    else if (mes >= 9 && mes <= 11) temporadaAtual = 'FALL';

    const response = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json', 
        'Accept': 'application/json',
        'User-Agent': 'AniVerse/1.0 (https://www.aniverse.com.br)'
      },
      body: JSON.stringify({ 
        query: ANILIST_QUERY, 
        variables: { page, temporadaAtual, anoAtual: ano } 
      }),
      next: { revalidate: 21600 }
    });

    if (!response.ok) return null;
    const json = await response.json();
    if (json.errors) {
      console.error("Erro na query AniList:", json.errors);
      return null;
    }
    
    return json.data.Page.media;
  } catch (error) {
    return null;
  }
}

export async function GET() {
  try {
    // Buscamos as páginas 1, 2 e 3 (até 150 animes)
    const paginas = [1, 2, 3];
    const resultados = await Promise.all(paginas.map(p => fetchPagina(p)));

    const todosAnimes = resultados
      .flatMap(res => res || [])
      .filter((anime: any) => anime && anime.nextAiringEpisode !== null);

    // Remove duplicatas
    const animesUnicos = Array.from(
      new Map(todosAnimes.map(anime => [anime.id, anime])).values()
    );

    const animesFormatados = animesUnicos.map((anime: any) => {
      const dataLancamento = new Date(anime.nextAiringEpisode.airingAt * 1000);
      const formattedTime = dataLancamento.toLocaleTimeString('pt-BR', {
        hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo'
      });

      return {
        id: anime.id,
        title: anime.title.english || anime.title.romaji,
        coverUrl: anime.coverImage.large,
        score: anime.averageScore || 0,
        formattedTime,
        episode: anime.nextAiringEpisode.episode,
        source: 'anilist'
      };
    }).sort((a, b) => (b.score || 0) - (a.score || 0)); // Ordena por nota

    return NextResponse.json({ animes: animesFormatados });

  } catch (error) {
    console.error("Erro na rota /api/lancamentos-continuando:", error);
    return NextResponse.json({ animes: [] }, { status: 500 });
  }
}