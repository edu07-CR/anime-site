import { NextResponse } from 'next/server';

// Função auxiliar para buscar uma página específica da AniList
async function fetchPaginaAniList(query: string, variables: any, page: number) {
  const res = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables: { ...variables, page } }),
    next: { revalidate: 21600 }
  });
  
  if (!res.ok) return null;
  const json = await res.json();
  return json.data;
}

export async function GET() {
  try {
    const dataHoje = new Date();
    const mes = parseInt(dataHoje.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', month: 'numeric' }));
    const ano = parseInt(dataHoje.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', year: 'numeric' }));

    let temporada = 'WINTER';
    if (mes >= 4 && mes <= 6) temporada = 'SPRING';
    else if (mes >= 7 && mes <= 9) temporada = 'SUMMER';
    else if (mes >= 10 && mes <= 12) temporada = 'FALL';

    // 1. Query baseada no seu código original, mas recebendo $page como variável
    const query = `
      query ($temporada: MediaSeason, $ano: Int, $page: Int) {
        doDia: Page(page: $page, perPage: 50) {
          media(type: ANIME, sort: TRENDING_DESC) {
            id title { romaji english } coverImage { large } bannerImage averageScore episodes
          }
        }
        daSemana: Page(page: $page, perPage: 50) {
          media(status: RELEASING, type: ANIME, sort: POPULARITY_DESC) {
            id title { romaji english } coverImage { large } averageScore episodes nextAiringEpisode { episode }
          }
        }
        daTemporada: Page(page: $page, perPage: 50) {
          media(season: $temporada, seasonYear: $ano, type: ANIME, sort: POPULARITY_DESC) {
            id title { romaji english } coverImage { large } averageScore episodes
          }
        }
      }
    `;

    // 2. A MÁGICA DA PAGINAÇÃO: Buscamos as páginas 1, 2 e 3 ao mesmo tempo
    const paginas = [1, 2, 3];
    const resultados = await Promise.all(
      paginas.map(page => fetchPaginaAniList(query, { temporada, ano }, page))
    );

    // 3. Juntamos todos os resultados e removemos duplicatas (por segurança)
    const juntarSemDuplicatas = (chave: 'doDia' | 'daSemana' | 'daTemporada') => {
      const todos = resultados.flatMap(res => res?.[chave]?.media || []);
      const unicos = Array.from(new Map(todos.map(m => [m.id, m])).values());
      return unicos;
    };

    const animesDoDia = juntarSemDuplicatas('doDia');
    const animesDaSemana = juntarSemDuplicatas('daSemana');
    const animesDaTemporada = juntarSemDuplicatas('daTemporada');

    // 4. Função de formatação (igual ao seu código original)
    const formatar = (media: any[]) => {
      if (!media) return [];
      return media.map((m) => ({
        id: m.id,
        title: m.title.english || m.title.romaji,
        coverUrl: m.coverImage.large,
        bannerUrl: m.bannerImage || m.coverImage.large,
        score: m.averageScore ? (m.averageScore / 10).toFixed(1) : 'N/A',
        episodes: m.nextAiringEpisode?.episode || m.episodes || '?'
      }));
    };

    return NextResponse.json({
      doDia: formatar(animesDoDia),
      daSemana: formatar(animesDaSemana),
      daTemporada: formatar(animesDaTemporada),
    });

  } catch (error: any) {
    console.error("Erro na API de destaques:", error);
    return NextResponse.json({ doDia: [], daSemana: [], daTemporada: [] }, { status: 200 }); 
  }
}