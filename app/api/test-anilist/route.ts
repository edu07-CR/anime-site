import { NextResponse } from 'next/server';

// Query com filtro de temporada atual
const ANILIST_QUERY = `
  query ($page: Int, $temporada: MediaSeason, $ano: Int) {
    Page(page: $page, perPage: 50) {
      media(
        status: RELEASING, 
        type: ANIME, 
        isAdult: false, 
        genre_not_in: ["Ecchi", "Hentai"], 
        season: $temporada,
        seasonYear: $ano,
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

async function fetchPagina(page: number, temporada: string, ano: number) {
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
        variables: { page, temporada, ano } 
      }),
      next: { revalidate: 21600 }
    });

    if (!response.ok) return null;
    const json = await response.json();
    if (json.errors) return null;
    
    return json.data.Page.media;
  } catch {
    return null;
  }
}

// Fallback do Jikan (mantido)
async function fetchJikanFallback(diaSelecionado: number) {
  const res = await fetch('https://api.jikan.moe/v4/seasons/now?limit=25&sfw=true', {
    headers: { 'User-Agent': 'AniVerse/1.0 (https://www.aniverse.com.br)' },
    next: { revalidate: 21600 }
  });

  if (!res.ok) throw new Error('Jikan falhou');
  
  const json = await res.json();
  const animesDoJikan = json.data;
  const diasDaSemanaIngles = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
  
  const animesFiltrados = animesDoJikan.filter((anime: any) => {
    return anime.broadcast?.day && diasDaSemanaIngles.indexOf(anime.broadcast.day) === diaSelecionado;
  });

  return animesFiltrados.map((anime: any) => ({
    id: anime.mal_id,
    title: anime.title_english || anime.title,
    coverUrl: anime.images.webp.large_image_url,
    score: anime.score ? anime.score * 10 : 0, 
    formattedTime: anime.broadcast.time || '00:00',
    episode: anime.episodes || 1,
    source: 'jikan' 
  }));
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const diaUrl = searchParams.get('dia');
  
  const mapaDias: Record<string, number> = { 'dom': 0, 'seg': 1, 'ter': 2, 'qua': 3, 'qui': 4, 'sex': 5, 'sab': 6 };
  const diaSelecionado = mapaDias[diaUrl || 'qua'];

  // Calcula a temporada e o ano atual
  const dataHoje = new Date();
  const mes = dataHoje.getMonth();
  const ano = dataHoje.getFullYear();
  
  let temporadaAtual = 'WINTER';
  if (mes >= 3 && mes <= 5) temporadaAtual = 'SPRING';
  else if (mes >= 6 && mes <= 8) temporadaAtual = 'SUMMER';
  else if (mes >= 9 && mes <= 11) temporadaAtual = 'FALL';

  try {
    // Busca páginas 1 a 5 (até 250 animes da temporada)
    const paginas = [1, 2, 3, 4, 5];
    const resultados = await Promise.all(paginas.map(p => fetchPagina(p, temporadaAtual, ano)));

    const todosAnimes = resultados
      .flatMap(res => res || [])
      .filter((anime: any) => anime && anime.nextAiringEpisode !== null);

    const animesUnicos = Array.from(
      new Map(todosAnimes.map(anime => [anime.id, anime])).values()
    );

    const animesDoAniList = animesUnicos
      .filter((anime: any) => {
        const dataLancamento = new Date(anime.nextAiringEpisode.airingAt * 1000);
        return dataLancamento.getDay() === diaSelecionado;
      })
      .map((anime: any) => {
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
      })
      .sort((a, b) => a.formattedTime.localeCompare(b.formattedTime));

    return NextResponse.json({ success: true, animesDeHoje: animesDoAniList, source: 'AniList' });

  } catch (error) {
    try {
      const animesDoJikan = await fetchJikanFallback(diaSelecionado);
      return NextResponse.json({ success: true, animesDeHoje: animesDoJikan, source: 'Jikan' });
    } catch (jikanError) {
      return NextResponse.json(
        { error: "APIs em manutenção.", animesDeHoje: [] }, 
        { status: 503 }
      );
    }
  }
}