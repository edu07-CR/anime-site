'use client';

import { useState, useEffect } from 'react';
import { GridAnimes } from '@/components/lancamentos/GridAnimes';
import { AnimeData } from '@/components/lancamentos/CardAnime';
import { AlertCircle, Library, Loader2 } from 'lucide-react';
import { EspacoAnuncio } from '@/components/layout/EspacoAnuncio';

const TEMPORADAS = [
  { id: 'WINTER', nome: 'Inverno' },
  { id: 'SPRING', nome: 'Primavera' },
  { id: 'SUMMER', nome: 'Verão' },
  { id: 'FALL', nome: 'Outono' },
];

export default function CatalogoPage() {
  const [animes, setAnimes] = useState<AnimeData[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [erroApi, setErroApi] = useState<string | null>(null);
  
  // Fixa o ano atual
  const anoAtual = new Date().getFullYear();
  const [temporadaSelecionada, setTemporadaSelecionada] = useState('WINTER');

  useEffect(() => {
    async function fetchAnimes() {
      setIsLoading(true);
      setErroApi(null);
      setAnimes([]); // Limpa a lista antiga enquanto carrega
      
      try {
        const res = await fetch(`/api/catalogo?ano=${anoAtual}&temporada=${temporadaSelecionada}`, { cache: 'no-store' });
        
        if (!res.ok) throw new Error("Falha na resposta do servidor");

        const data = await res.json();
        
        if (data.error) {
          setErroApi(data.error);
        } else {
          setAnimes(data.animes || []);
        }
      } catch (error) {
        console.error("Erro ao buscar catálogo:", error);
        setErroApi("Falha de conexão com os servidores.");
      } finally {
        setIsLoading(false);
      }
    }
    fetchAnimes();
  }, [temporadaSelecionada, anoAtual]);

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-8">
      
      <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-text flex items-center gap-3">
            <Library className="text-accent" size={28} />
            Catálogo de {anoAtual}
          </h1>
          <p className="text-text/80 text-sm mt-2">
            Explore todos os animes que estrearam em {anoAtual}.
          </p>
        </div>
      </header>

      {/* SELETOR DE TEMPORADA (Sem os botões de ano) */}
      <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2 scrollbar-hide">
        <span className="text-sm font-medium text-muted mr-2">Temporada:</span>
        {TEMPORADAS.map(temp => (
          <button
            key={temp.id}
            onClick={() => setTemporadaSelecionada(temp.id)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all cursor-pointer ${
              temporadaSelecionada === temp.id 
                ? 'bg-accent text-white shadow-lg shadow-accent/20' 
                : 'bg-surface border border-border text-muted hover:border-accent/50 hover:text-text'
            }`}
          >
            {temp.nome}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {erroApi && !isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center bg-surface rounded-xl border border-border">
            <AlertCircle size={48} className="text-yellow-500 mb-4" />
            <h3 className="text-lg font-bold text-text mb-2">Estamos atualizando os dados</h3>
            <p className="text-muted text-sm max-w-md">{erroApi}</p>
          </div>
        ) : isLoading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="animate-spin text-accent" size={48} />
          </div>
        ) : animes.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed border-border rounded-2xl">
            <p className="text-muted">
              Nenhum anime encontrado para {TEMPORADAS.find(t => t.id === temporadaSelecionada)?.nome} de {anoAtual}.
            </p>
          </div>
        ) : (
          <GridAnimes animes={animes} isLoading={isLoading} />
        )}
      </div>

      <div className="mt-10">
        <EspacoAnuncio formato="banner" />
      </div>
    </div>
  );
}