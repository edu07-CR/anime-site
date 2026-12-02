'use client';

import { useState, useEffect, useMemo } from 'react';
import { GridAnimes } from '@/components/lancamentos/GridAnimes';
import { AnimeData } from '@/components/lancamentos/CardAnime';
import { AlertCircle, PlaySquare, Filter } from 'lucide-react';
import { EspacoAnuncio } from '@/components/layout/EspacoAnuncio';

// Tipagem atualizada para incluir a temporada
interface AnimeComTemporada extends AnimeData {
  season?: string;
  seasonName?: string;
  seasonYear?: number;
}

const FILTROS = [
  { id: 'TODAS', nome: 'Todas' },
  { id: 'WINTER', nome: 'Inverno' },
  { id: 'SPRING', nome: 'Primavera' },
  { id: 'SUMMER', nome: 'Verão' },
  { id: 'FALL', nome: 'Outono' },
];

export default function ContinuandoPage() {
  const [animes, setAnimes] = useState<AnimeComTemporada[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [erroApi, setErroApi] = useState<string | null>(null);
  const [filtroAtivo, setFiltroAtivo] = useState('TODAS');

  useEffect(() => {
    async function fetchAnimes() {
      setIsLoading(true);
      setErroApi(null);
      
      try {
        const res = await fetch('/api/lancamentos-continuando', { cache: 'no-store' });
        
        if (!res.ok) throw new Error("Falha na resposta do servidor");

        const data = await res.json();
        
        if (data.error) {
          setErroApi(data.error);
          setAnimes([]);
        } else {
          setAnimes(data.animes || []);
        }
      } catch (error) {
        console.error("Erro ao buscar animes continuando:", error);
        setErroApi("Falha de conexão com os servidores do AniVerse.");
      } finally {
        setIsLoading(false);
      }
    }
    fetchAnimes();
  }, []);

  // Lógica para filtrar pela temporada selecionada
  const animesFiltrados = useMemo(() => {
    if (filtroAtivo === 'TODAS') return animes;
    return animes.filter(anime => anime.season === filtroAtivo);
  }, [animes, filtroAtivo]);

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-8">
      
      <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-text flex items-center gap-3">
            <PlaySquare className="text-accent" size={28} />
            Continuando
          </h1>
          <p className="text-text/80 text-sm mt-2">
            Animes em exibição de todas as temporadas de {new Date().getFullYear()}.
          </p>
        </div>
      </header>

      {/* BOTÕES DE FILTRO DE TEMPORADA */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 scrollbar-hide">
        <div className="flex items-center gap-2 text-muted mr-2">
          <Filter size={18} />
          <span className="text-sm font-medium hidden md:inline">Filtrar:</span>
        </div>
        
        {FILTROS.map(filtro => {
          const isAtivo = filtroAtivo === filtro.id;
          return (
            <button
              key={filtro.id}
              onClick={() => setFiltroAtivo(filtro.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
                isAtivo 
                  ? 'bg-accent text-white shadow-lg shadow-accent/20' 
                  : 'bg-surface border border-border text-muted hover:border-accent/50 hover:text-text'
              }`}
            >
              {filtro.nome}
            </button>
          );
        })}
      </div>

      <div className="mt-8">
        {erroApi && !isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center bg-surface rounded-xl border border-border">
            <AlertCircle size={48} className="text-yellow-500 mb-4" />
            <h3 className="text-lg font-bold text-text mb-2">Estamos atualizando os lançamentos</h3>
            <p className="text-muted text-sm max-w-md">{erroApi}</p>
          </div>
        ) : animesFiltrados.length === 0 && !isLoading ? (
          <div className="text-center py-20 border-2 border-dashed border-border rounded-2xl">
            <p className="text-muted">
              Nenhum anime em exibição encontrado para a temporada de {FILTROS.find(f => f.id === filtroAtivo)?.nome}.
            </p>
          </div>
        ) : (
          <GridAnimes animes={animesFiltrados} isLoading={isLoading} />
        )}
      </div>

      <div className="mt-10">
        <EspacoAnuncio formato="banner" />
      </div>
    </div>
  );
}