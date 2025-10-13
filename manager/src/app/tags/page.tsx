"use client";
import { useEffect, useMemo, useState } from 'react';
import { listTags, createTag, updateTag, deleteTagApi, listSources, listTagSources, setTagSources, retagRecent } from '@/lib/api';

export default function TagsPage(){
  const [loading, setLoading] = useState(false);
  const [tags, setTags] = useState<any[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [form, setForm] = useState<{slug:string; label:string; region?:string}>({ slug: '', label: '', region: '' });
  const [allSources, setAllSources] = useState<any[]>([]);
  const [boundIds, setBoundIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [retagMsg, setRetagMsg] = useState('');
  const [retagDays, setRetagDays] = useState(7);
  const [retagLimit, setRetagLimit] = useState(200);
  const [saveMsg, setSaveMsg] = useState('');

  const filtered = useMemo(()=>{
    const q = search.trim().toLowerCase();
    if (!q) return tags;
    return tags.filter((t:any)=> String(t.slug||'').toLowerCase().includes(q) || String(t.label||'').toLowerCase().includes(q));
  }, [tags, search]);

  async function reloadTags(){
    setLoading(true);
    try {
      const data = await listTags({ limit: 200 });
      const itemsRaw = (data && (data.items ?? data.data)) ?? [];
      const arr = Array.isArray(itemsRaw) ? itemsRaw : [];
      setTags(arr);
      if (!activeId && arr.length) setActiveId(arr[0].id);
    } finally {
      setLoading(false);
    }
  }

  async function reloadSources(){
    const src = await listSources({});
    const sitems = (src && (src.items ?? src.data)) ?? [];
    setAllSources(Array.isArray(sitems) ? sitems : []);
  }

  async function reloadBindings(tid: string){
    if (!tid) return;
    const res = await listTagSources(tid);
    const itemsRaw = (res && (res.items ?? res.data)) ?? [];
    const arr = Array.isArray(itemsRaw) ? itemsRaw : [];
    setBoundIds(new Set(arr.map((x:any)=>x.id)));
  }

  useEffect(()=>{ reloadTags(); reloadSources(); }, []);
  useEffect(()=>{ if (activeId) { const t = tags.find((t:any)=>t.id===activeId); setForm({ slug: t?.slug||'', label: t?.label||'', region: t?.region||'' }); reloadBindings(activeId);} }, [activeId, tags]);

  async function onSave(){
    const payload = { slug: form.slug.trim(), label: form.label.trim(), region: (form.region||'').trim() };
    if (!payload.slug || !payload.label) { alert('请填写 slug 与 名称'); return; }
    setSaveMsg('');
    try{
      if (activeId) await updateTag(activeId, payload); else {
        const r = await createTag(payload);
        if (r?.success === false) throw new Error(r?.message || '创建失败');
        const item = r.item || r.data || r; setActiveId(item?.id || '');
      }
      await reloadTags();
      setSaveMsg('已保存');
    }catch(e:any){
      const msg = e?.message || '';
      if (/slug/i.test(msg)) alert('Slug 已存在，请更换'); else alert(msg || '保存失败');
    }
  }

  async function onDelete(){
    if (!activeId) return;
    if (!confirm('确定删除该标签？')) return;
    await deleteTagApi(activeId);
    setActiveId('');
    await reloadTags();
  }

  function toggleBind(id:string){
    const next = new Set(boundIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setBoundIds(next);
  }

  async function onSaveBindings(){
    if (!activeId) return;
    await setTagSources(activeId, Array.from(boundIds));
    alert('来源绑定已保存');
  }

  async function onRetag(){
    setRetagMsg('执行中...');
    try{
      const res = await retagRecent({ days: retagDays, limit: retagLimit });
      setRetagMsg(`已处理: ${res.processed ?? 0}, 新增关联: ${res.linksCreated ?? 0}`);
    }catch(e:any){ setRetagMsg(e?.message||'失败'); }
  }

  return (
    <div className="container">
      <div className="header"><h1>标签管理</h1></div>

      <div className="card tag-layout">
        <div className="tag-sidebar">
          <div className="card-header header-with-actions" style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:'8px'}}>
            <span>标签列表</span>
            <div className="input-group" style={{display:'flex',gap:'8px',alignItems:'center'}}>
              <input className="btn" placeholder="搜索标签" value={search} onChange={e=>setSearch(e.target.value)} />
              <button className="btn" onClick={reloadTags}>刷新</button>
              <button className="btn btn-primary" onClick={()=>{ setActiveId(''); setForm({ slug:'', label:'', region:'' }); setSaveMsg(''); }}>新增标签</button>
            </div>
          </div>
          <ul className="tag-list">
            {loading ? <li className="muted">加载中...</li> : (
              filtered.length ? filtered.map((t:any)=> (
                <li key={t.id} className={`tag-item item${activeId===t.id?' active':''}`} onClick={()=>{ setActiveId(t.id); setSaveMsg(''); }}>
                  <div className="tag-title"><b>{t.label}</b> <span className="muted">({t.slug})</span></div>
                  <div className="muted">{t.region||'-'}</div>
                </li>
              )) : <li className="muted empty">暂无标签</li>
            )}
          </ul>
        </div>

        <div className="tag-editor">
          <div className="card-header">{activeId ? '编辑标签' : '新增标签'} <span className="muted" style={{marginLeft:8}}>{saveMsg}</span></div>
          <div className="form-row"><label>Slug*</label><input className="btn" value={form.slug} onChange={e=>setForm(v=>({...v, slug: e.target.value}))} placeholder="唯一英文标识" /></div>
          <div className="form-row"><label>名称*</label><input className="btn" value={form.label} onChange={e=>setForm(v=>({...v, label: e.target.value}))} placeholder="展示名称" /></div>
          <div className="form-row"><label>Region</label><input className="btn" value={form.region||''} onChange={e=>setForm(v=>({...v, region: e.target.value}))} placeholder="可选：地区/分组" /></div>
          <div className="action-bar">
            <button className="btn btn-primary" onClick={onSave}>{activeId ? '保存' : '创建'}</button>
            {activeId ? <button className="btn btn-danger" onClick={onDelete}>删除</button> : null}
          </div>

          {activeId ? (
            <>
              <div className="card-header section-title">绑定来源</div>
              <div className="form-row form-row--compact">
                <span>已选择 <b>{boundIds.size}</b> 个来源</span>
                <button className="btn" onClick={onSaveBindings}>保存绑定</button>
              </div>
              <div className="src-list">
                {allSources.map((s:any)=> (
                  <label key={s.id} className="src-row">
                    <input type="checkbox" className="src_ck" checked={boundIds.has(s.id)} onChange={()=>toggleBind(s.id)} />
                    <span>{s.name||s.id} <span className='muted'>({s.type})</span></span>
                  </label>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </div>

      <div className="card">
        <div className="card-header">重打标工具</div>
        <div className="form-row form-row--compact">
          <label>天数</label>
          <input type="number" value={retagDays} onChange={e=>setRetagDays(parseInt(e.target.value||'7'))} />
          <label>数量上限</label>
          <input type="number" value={retagLimit} onChange={e=>setRetagLimit(parseInt(e.target.value||'200'))} />
          <button onClick={onRetag} className="btn btn-primary">重打标</button>
        </div>
        <div className="muted">{retagMsg}</div>
      </div>
    </div>
  );
}


