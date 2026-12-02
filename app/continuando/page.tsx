'use client';

import { useState, useEffect, useMemo } from 'react';
import { GridAnimes } from '@/components/lancamentos/GridAnimes';
import { AnimeData } from '@/components/lancamentos/CardAnime';
import { AlertCircle, PlaySquare, Filter, Sparkles, History } from 'lucide-react';
import { EspacoAnuncio } from '@/components/layout/EspacoAnuncio';

interface AnimeComTemporada extends AnimeData {
  season?: string;
  seasonName?: string;
  seasonYear?: number;
}

const FILTROS_TIPO = [
  { id: 'TODOS', nome: 'Todos', icon: Filter },
  { id: 'NOVOS', nome: 'Novos da Temporada', icon: Sparkles },
  { id: 'ANTIGOS', nome: 'Animes Antigos', icon: History },
];

const FILTROS_TEMPORADA = [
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
  
  const [filtroTipo, setFiltroTipo] = useState('TODOS');
  const [filtroTemporada, setFiltroTemporada] = useState('TODAS');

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

  // Lógica de filtragem combinada (Tipo + Temporada)
  const animesFiltrados = useMemo(() => {
    const anoAtual = new Date().getFullYear();
    
    return animes.filter(anime => {
      // 1. Filtro de Tipo (Novos ou Antigos)
      let passaTipo = true;
      if (filtroTipo === 'NOVOS') {
        passaTipo = anime.seasonYear === anoAtual;
      } else if (filtroTipo === 'ANTIGOS') {
        passaTipo = anime.seasonYear !== undefined && anime.seasonYear < anoAtual;
      }

      // 2. Filtro de Temporada (só aplica se o filtro de temporada não for "TODAS")
      let passaTemporada = true;
      if (filtroTemporada !== 'TODAS') {
        passaTemporada = anime.season === filtroTemporada;
      }

      return passaTipo && passaTemporada;
    });
  }, [animes, filtroTipo, filtroTemporada]);

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-8">
      
      <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-text flex items-center gap-3">
            <PlaySquare className="text-accent" size={28} />
            Continuando
          </h1>
          <p className="text-text/80 text-sm mt-2">
            Animes em exibição nesta temporada e continuações.
          </p>
        </div>
      </header>

      {/* FILTROS DE TIPO */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 scrollbar-hide mb-2">
        {FILTROS_TIPO.map(filtro => {
          const Icon = filtro.icon;
          const isAtivo = filtroTipo === filtro.id;
          return (
            <button
              key={filtro.id}
              onClick={() => {
                setFiltroTipo(filtro.id);
                // Se não for "Novos", limpamos o filtro de temporada
                if (filtro.id !== 'NOVOS') setFiltroTemporada('TODAS');
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
                isAtivo 
                  ? 'bg-text text-bg shadow-lg' 
                  : 'bg-surface border border-border text-muted hover:text-text'
              }`}
            >
              <Icon size={16} /> {filtro.nome}
            </button>
          );
        })}
      </div>

      {/* FILTROS DE TEMPORADA - SÓ APARECEM SE "NOVOS DA TEMPORADA" ESTIVER ATIVO */}
      {filtroTipo === 'NOVOS' && (
        <div className="flex items-center gap-2 overflow-x-auto pb-4 scrollbar-hide animate-in fade-in slide-in-from-top-2 duration-300">
          <span className="text-sm font-medium text-muted mr-2">Temporada:</span>
          {FILTROS_TEMPORADA.map(filtro => {
            const isAtivo = filtroTemporada === filtro.id;
            return (
              <button
                key={filtro.id}
                onClick={() => setFiltroTemporada(filtro.id)}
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
      )}

      <div className="mt-8">
        {erroApi && !isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center bg-surface rounded-xl border border-border">
            <AlertCircle size={48} className="text-yellow-500 mb-4" />
            <h3 className="text-lg font-bold text-text mb-2">Estamos atualizando os lançamentos</h3>
            <p className="text-muted text-sm max-w-md">{erroApi}</p>
          </div>
        ) : animesFiltrados.length === 0 && !isLoading ? (
          <div className="text-center py-20 border-2 border-dashed border-border rounded-2xl">
            <p className="text-muted">Nenhum anime encontrado com esses filtros.</p>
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