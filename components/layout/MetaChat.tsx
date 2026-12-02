'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Lock, Unlock, Hammer } from 'lucide-react';

export function MetaChat() {
  const [totalUsuarios, setTotalUsuarios] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();
  const meta = 100;

  useEffect(() => {
    const fetchCount = async () => {
      const { count } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });
      
      setTotalUsuarios(count || 0);
      setLoading(false);
    };

    fetchCount();

    const channel = supabase
      .channel('meta-usuarios')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'profiles' },
        () => { fetchCount(); }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [supabase]);

  if (loading) return null;

  const faltam = Math.max(0, meta - totalUsuarios);
  const porcentagem = Math.min(100, (totalUsuarios / meta) * 100);

  if (faltam === 0) {
    return (
      <div className="w-full bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-center">
        <div className="flex items-center justify-center gap-2 text-green-500 font-bold">
          <Unlock size={20} /> Chat da Comunidade Liberado!
        </div>
      </div>
    );
  }

  return (
    // Adicionado w-full e max-w-full para garantir que não vaze
    <div className="w-full max-w-full bg-surface border border-accent/30 rounded-xl p-4 md:p-6 shadow-lg shadow-accent/10 text-center relative overflow-hidden">
      <div className="flex items-center justify-center gap-2 text-accent font-bold mb-2">
        <Hammer size={20} /> Chat da Comunidade em Construção
      </div>
      <p className="text-muted text-sm mb-4">
        Estamos preparando um espaço exclusivo para os fãs. Acompanhe o progresso:
      </p>
      
      {/* Barra de Progresso - Ajustada */}
      <div className="w-full bg-bg rounded-full h-4 mb-4 border border-border overflow-hidden relative">
        <div 
          className="bg-accent h-full rounded-full transition-all duration-1000 ease-out relative" 
          style={{ width: `${porcentagem}%`, minWidth: porcentagem > 0 ? '1rem' : '0' }}
        >
          <div className="absolute inset-0 bg-white/20 animate-pulse" />
        </div>
      </div>
      
      <div className="flex items-center justify-center gap-2 text-sm text-text font-bold">
        Faltam <span className="text-accent">{faltam}</span> {faltam === 1 ? 'usuário' : 'usuários'} para bater a meta!
      </div>
    </div>
  );
}