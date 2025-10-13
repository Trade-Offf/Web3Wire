"use client";
import { useEffect, useState } from 'react';
import { listTags, listTagRules, createTagRule, deleteTagRule } from '@/lib/api';

export default function TagRulesPage(){
  const [tags, setTags] = useState<any[]>([]);
  const [active, setActive] = useState<string>('');
  const [rules, setRules] = useState<any[]>([]);
  const [pattern, setPattern] = useState('');
  const [field, setField] = useState('title+summary+content');
  const [priority, setPriority] = useState(0);

  async function reloadTags(){
    const data = await listTags({ limit: 100 });
    const items = data.items || data.data || data;
    setTags(items);
    if (!active && items.length) setActive(items[0].id);
  }

  async function reloadRules(){
    if (!active) return;
    const data = await listTagRules(active);
    const items = data.items || data.data || data;
    setRules(items);
  }

  useEffect(()=>{ reloadTags(); },[]);
  useEffect(()=>{ reloadRules(); },[active]);

  async function onAdd(){
    if (!active || !pattern.trim()) return;
    await createTagRule(active, { pattern, field, priority });
    setPattern(''); setPriority(0);
    reloadRules();
  }

  async function onDelete(ruleId: string){
    await deleteTagRule(ruleId);
    reloadRules();
  }

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-2xl font-semibold">标签规则管理</h1>
      <div className="flex gap-3 items-center">
        <label className="text-sm">选择标签
          <select className="border px-2 py-1 rounded ml-2" value={active} onChange={e=>setActive(e.target.value)}>
            {tags.map(t=> <option key={t.id} value={t.id}>{t.label} ({t.slug})</option>)}
          </select>
        </label>
      </div>

      <div className="p-3 border rounded space-y-3 max-w-2xl">
        <div className="font-medium">新增规则</div>
        <div className="grid grid-cols-3 gap-3">
          <label className="text-sm col-span-2">pattern
            <input value={pattern} onChange={e=>setPattern(e.target.value)} className="border w-full px-2 py-1 rounded" />
          </label>
          <label className="text-sm">priority
            <input type="number" value={priority} onChange={e=>setPriority(parseInt(e.target.value||'0'))} className="border w-full px-2 py-1 rounded" />
          </label>
          <label className="text-sm col-span-3">field
            <select value={field} onChange={e=>setField(e.target.value)} className="border w-full px-2 py-1 rounded">
              <option value="title+summary+content">title+summary+content</option>
              <option value="title">title</option>
              <option value="summary">summary</option>
              <option value="content">content</option>
            </select>
          </label>
        </div>
        <button onClick={onAdd} className="px-3 py-1 rounded bg-black text-white">新增</button>
      </div>

      <div className="overflow-auto max-w-3xl">
        <table className="min-w-full text-sm border">
          <thead className="bg-gray-50">
            <tr>
              <th className="border px-2 py-1 text-left">ID</th>
              <th className="border px-2 py-1 text-left">pattern</th>
              <th className="border px-2 py-1">field</th>
              <th className="border px-2 py-1">priority</th>
              <th className="border px-2 py-1">操作</th>
            </tr>
          </thead>
          <tbody>
            {rules.map((r:any)=> (
              <tr key={r.id}>
                <td className="border px-2 py-1">{r.id}</td>
                <td className="border px-2 py-1">{r.pattern}</td>
                <td className="border px-2 py-1 text-center">{r.field}</td>
                <td className="border px-2 py-1 text-center">{r.priority}</td>
                <td className="border px-2 py-1 text-center">
                  <button onClick={()=>onDelete(r.id)} className="px-2 py-0.5 rounded border text-red-600">删除</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}



