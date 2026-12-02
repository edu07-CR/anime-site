import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q')?.toLowerCase();

  if (!q || q.length < 2) {
    return NextResponse.json([]);
  }

  try {
    // Busca em 3 lugares ao mesmo tempo: Lançamentos, Continuando e Próximos
    const [resLancamentos, resContinuando, resProximos] = await Promise.all([
      // 1. Lançamentos (status RELEASING - da temporada atual)
      fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `
            query {
              Page(page: 1, perPage: 100) {
                media(status: RELEASING, type: ANIME, isAdult: false, sort: POPULARITY_DESC) {
                  id title { romaji english } coverImage { large } averageScore
                }
              }
            }
          `
        }),
        next: { revalidate: 21600 }
      }),
      // 2. Continuando (status RELEASING - animes antigos)
      fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `
            query {
              Page(page: 1, perPage: 100) {
                media(status: RELEASING, type: ANIME, isAdult: false, sort: POPULARITY_DESC) {
                  id title { romaji english } coverImage { large } averageScore
                }
              }
            }
          `
        }),
        next: { revalidate: 21600 }
      }),
      // 3. Próximos (status NOT_YET_RELEASED)
      fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `
            query {
              Page(page: 1, perPage: 100) {
                media(status: NOT_YET_RELEASED, type: ANIME, isAdult: false, sort: POPULARITY_DESC) {
                  id title { romaji english } coverImage { large } averageScore
                }
              }
            }
          `
        }),
        next: { revalidate: 21600 }
      })
    ]);

    // Processa as respostas
    const [jsonLancamentos, jsonContinuando, jsonProximos] = await Promise.all([
      resLancamentos.json(), resContinuando.json(), resProximos.json()
    ]);

    const todosAnimes = [
      ...(jsonLancamentos.data?.Page?.media || []),
      ...(jsonContinuando.data?.Page?.media || []),
      ...(jsonProximos.data?.Page?.media || []),
    ];

    // Remove duplicados (caso um anime apareça em duas listas) e filtra pelo termo digitado
    const animesUnicos = Array.from(
      new Map(todosAnimes.map(anime => [anime.id, anime])).values()
    );

    const filtrados = animesUnicos
      .filter((anime: any) => {
        const titulo = anime.title.english || anime.title.romaji;
        return titulo.toLowerCase().includes(q);
      })
      .map((anime: any) => ({
        id: anime.id,
        title: anime.title.english || anime.title.romaji,
        coverUrl: anime.coverImage.large,
        score: anime.averageScore ? (anime.averageScore / 10).toFixed(1) : 'N/A'
      }));

    return NextResponse.json(filtrados.slice(0, 10)); // Retorna no máximo 10 resultados

  } catch (error) {
    console.error('Erro na busca global:', error);
    return NextResponse.json([]);
  }
}