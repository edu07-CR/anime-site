'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Loader2, Plus, Trash2, Save } from 'lucide-react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function AdminDubladosPage() {
  const supabase = createClient();
  const [animes, setAnimes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ id: '', title: '', cover_url: '', score: '', episode: '', launch_day: '5', launch_time: '' });

  useEffect(() => {
    fetchAnimes();
  }, []);

  const fetchAnimes = async () => {
    const { data } = await supabase.from('animes_dublados').select('*').order('created_at', { ascending: false });
    if (data) setAnimes(data);
    setLoading(false);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('animes_dublados').upsert({
      id: parseInt(form.id),
      title: form.title,
      cover_url: form.cover_url,
      score: parseFloat(form.score) || 0,
      episode: parseInt(form.episode) || 1,
      launch_day: parseInt(form.launch_day),
      launch_time: form.launch_time,
      is_dublado: true,
    });
    if (error) alert("Erro: " + error.message);
    else {
      setForm({ id: '', title: '', cover_url: '', score: '', episode: '', launch_day: '5', launch_time: '' });
      fetchAnimes();
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Remover este anime da lista de dublados?')) return;
    await supabase.from('animes_dublados').delete().eq('id', id);
    fetchAnimes();
  };

  return (
    <div className="w-full max-w-4xl mx-auto py-8">
      <Link href="/admin" className="flex items-center gap-2 text-muted hover:text-accent mb-6">
        <ArrowLeft size={16} /> Voltar para o Admin
      </Link>
      <h1 className="text-3xl font-bold text-text mb-6">Gerenciar Animes Dublados</h1>

      <form onSubmit={handleAdd} className="bg-surface border border-border p-6 rounded-xl mb-8 space-y-4">
        <h2 className="text-lg font-bold text-text mb-2">Adicionar Anime Dublado</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input placeholder="ID do AniList" value={form.id} onChange={e => setForm({...form, id: e.target.value})} required className="input w-full" />
          <input placeholder="Título" value={form.title} onChange={e => setForm({...form, title: e.target.value})} required className="input w-full" />
          <input placeholder="URL da Capa" value={form.cover_url} onChange={e => setForm({...form, cover_url: e.target.value})} required className="input w-full" />
          <input placeholder="Nota (0-100)" value={form.score} onChange={e => setForm({...form, score: e.target.value})} className="input w-full" />
          <input placeholder="Episódio Atual" value={form.episode} onChange={e => setForm({...form, episode: e.target.value})} className="input w-full" />
          <select value={form.launch_day} onChange={e => setForm({...form, launch_day: e.target.value})} className="input w-full">
            <option value="0">Domingo</option>
            <option value="1">Segunda</option>
            <option value="2">Terça</option>
            <option value="3">Quarta</option>
            <option value="4">Quinta</option>
            <option value="5">Sexta</option>
            <option value="6">Sábado</option>
          </select>
          <input placeholder="Horário (ex: 19:00)" value={form.launch_time} onChange={e => setForm({...form, launch_time: e.target.value})} className="input w-full" />
        </div>
        <button type="submit" className="bg-accent text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2">
          <Plus size={18} /> Adicionar
        </button>
      </form>

      <div className="bg-surface border border-border rounded-xl overflow-hidden">
        {loading ? <div className="p-8 text-center"><Loader2 className="animate-spin mx-auto" /></div> : (
          <table className="w-full text-left text-sm">
            <thead className="bg-bg border-b border-border">
              <tr>
                <th className="p-4">Capa</th>
                <th className="p-4">Título</th>
                <th className="p-4">Dia</th>
                <th className="p-4">Horário</th>
                <th className="p-4">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {animes.map(a => (
                <tr key={a.id}>
                  <td className="p-4"><img src={a.cover_url} alt={a.title} className="w-10 h-14 object-cover rounded" /></td>
                  <td className="p-4 font-bold">{a.title}</td>
                  <td className="p-4">{['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][a.launch_day]}</td>
                  <td className="p-4">{a.launch_time}</td>
                  <td className="p-4"><button onClick={() => handleDelete(a.id)} className="text-red-500"><Trash2 size={18} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}