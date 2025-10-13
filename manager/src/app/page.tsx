"use client";
import { useEffect, useMemo, useState } from 'react';
import { listSources, createSource, updateSource, deleteSource, crawlSourceNow, syncSources } from '@/lib/api';

export default function Page() {
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [typeFilter, setTypeFilter] = useState('');
  const [enabledFilter, setEnabledFilter] = useState('');
  const [showSync, setShowSync] = useState(false);
  const [syncText, setSyncText] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [sortKey, setSortKey] = useState<'type'|'enabled'|''>('');
  const [sortAsc, setSortAsc] = useState(true);

  const filtered = useMemo(() => {
    let arr = items.slice();
    if (sortKey === 'type') arr.sort((a:any,b:any)=> String(a.type||'').localeCompare(String(b.type||'')) * (sortAsc?1:-1));
    if (sortKey === 'enabled') arr.sort((a:any,b:any)=> (Number(!!a.enabled)-Number(!!b.enabled)) * (sortAsc?1:-1));
    return arr;
  }, [items, sortKey, sortAsc]);

  async function reload() {
    setLoading(true);
    try {
      const data = await listSources({ type: typeFilter || undefined, enabled: enabledFilter === '' ? undefined : enabledFilter === 'true', page, limit, search: search.trim() || undefined });
      setItems((data.items || data.data || data) ?? []);
      setTotal(Number(data.total || 0));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { reload(); }, []);
  useEffect(() => { reload(); }, [typeFilter, enabledFilter, page, limit]);

  async function onCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const fd = new FormData(form);
    const id = String(fd.get('id')||'').trim();
    const name = String(fd.get('name')||'').trim();
    const type = String(fd.get('type')||'').trim();
    const url = String(fd.get('url')||'').trim();
    const interval = Number(fd.get('interval')||10);
    const enabled = fd.get('enabled') === 'on';
    if (!id || !name || !type || !url) return alert('请完整填写');
    await createSource({ id, name, type, interval, enabled, config: { url } });
    try { form.reset(); } catch {}
    setPage(1);
    reload();
  }

  async function onToggleEnabled(it: any) {
    await updateSource(it.id, { enabled: !it.enabled });
    reload();
  }

  async function onCrawl(it: any) {
    await crawlSourceNow(it.id);
    alert('已触发爬取');
  }

  async function onDelete(it: any) {
    if (!confirm(`删除 ${it.id}?`)) return;
    await deleteSource(it.id);
    reload();
  }

  async function onIntervalChange(it:any, val:string){
    const v = val === 'day' ? 1440 : 60;
    await updateSource(it.id, { interval: v });
    reload();
  }

  async function onSyncSubmit(){
    try{
      let list: any[] = [];
      const txt = syncText.trim();
      if (txt) {
        try {
          const parsed = JSON.parse(txt);
          if (Array.isArray(parsed)) list = parsed;
        } catch {
          const lines = txt.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
          const rows = lines.map(l=> l.split(',').map(x=>x.trim()));
          list = rows.map(cols=>({ id: cols[0], name: cols[1], type: cols[2], config: { url: cols[3] }, interval: Number(cols[4]||'10'), enabled: cols[5] ? ['1','true','on','yes'].includes(cols[5].toLowerCase()) : true }));
        }
      }
      await syncSources(list);
      alert(`同步完成，共 ${list.length} 条`);
      setShowSync(false); setSyncText('');
      setPage(1);
      reload();
    }catch(e:any){ alert(e?.message||'同步失败'); }
  }

  function onSort(key:'type'|'enabled'){
    if (sortKey === key) setSortAsc(!sortAsc); else { setSortKey(key); setSortAsc(true); }
  }

  return (
    <div className="container">
      <div className="header"><h1>Sources 管理</h1></div>

      <div className="filters">
        <div className="filter-group">
          <label>类型
            <select value={typeFilter} onChange={(e)=>setTypeFilter(e.target.value)}>
              <option value="">全部</option>
              <option value="RSS">RSS</option>
              <option value="API">API</option>
              <option value="HTML">HTML</option>
            </select>
          </label>
          <label>启用
            <select value={enabledFilter} onChange={(e)=>setEnabledFilter(e.target.value)}>
              <option value="">全部</option>
              <option value="true">启用</option>
              <option value="false">禁用</option>
            </select>
          </label>
          <input className="btn" placeholder="搜索ID或名称" value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>{ if(e.key==='Enter'){ setPage(1); reload(); } }} />
          <button onClick={()=>{ setPage(1); reload(); }} className="btn">搜索</button>
          <button onClick={reload} className="btn">刷新</button>
          <button onClick={()=>setShowSync(true)} className="btn btn-primary">批量同步</button>
        </div>
      </div>

      <div className="card">
        <table className="sources-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>名称</th>
              <th style={{cursor:'pointer'}} onClick={()=>onSort('type')}>类型 {sortKey==='type' ? (sortAsc?'▲':'▼') : ''}</th>
              <th>启用</th>
              <th>间隔</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td className="loading" colSpan={6}>加载中...</td></tr>
            ) : (
              filtered.map((it)=> (
                <tr key={it.id}>
                  <td>{it.id}</td>
                  <td>{it.name}</td>
                  <td><span className={`type-badge type-${String(it.type||'').toLowerCase()}`}>{it.type}</span></td>
                  <td className="text-center">
                    <label className="switch">
                      <input type="checkbox" checked={!!it.enabled} onChange={()=>onToggleEnabled(it)} />
                      <span className="slider"></span>
                    </label>
                  </td>
                  <td>
                    <select className="btn" defaultValue={it.interval>=1440?'day':'hour'} onChange={e=>onIntervalChange(it, e.target.value)}>
                      <option value="hour">小时级(60)</option>
                      <option value="day">天级(1440)</option>
                    </select>
                  </td>
                  <td>
                    <div className="action-group">
                      <button className="btn btn-primary" onClick={()=>onCrawl(it)}>爬取</button>
                      <button className="btn btn-danger" onClick={()=>onDelete(it)}>删除</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="action-bar" style={{justifyContent:'space-between'}}>
          <div className="muted">共 {total} 条</div>
          <div style={{display:'flex',alignItems:'center',gap:8}}>
            <button className="btn" disabled={page<=1} onClick={()=>{ setPage(p=>Math.max(1,p-1)); }}>上一页</button>
            <span className="muted">{page}</span>
            <button className="btn" disabled={(page*limit)>=total} onClick={()=>{ setPage(p=>p+1); }}>下一页</button>
            <select className="btn" value={limit} onChange={e=>{ setLimit(parseInt(e.target.value||'10')); setPage(1); }}>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="section-title">新增 Source</h3>
        <form onSubmit={onCreate} className="form-grid">
          <label>ID</label><input name="id" />
          <label>名称</label><input name="name" />
          <label>类型</label>
          <select name="type">
            <option value="RSS">RSS</option>
            <option value="API">API</option>
            <option value="HTML">HTML</option>
          </select>
          <label>抓取间隔(分钟)</label><input name="interval" type="number" min={1} defaultValue={10} />
          <label>URL</label><input name="url" />
          <label>启用</label><input type="checkbox" name="enabled" />
          <div></div><button type="submit" className="btn btn-success">创建</button>
        </form>
      </div>

      {showSync ? (
        <div className="modal" style={{display:'flex'}} onClick={(e)=>{ if(e.currentTarget===e.target) setShowSync(false); }}>
          <div className="modal-content" style={{maxWidth:'920px', width:'92vw'}}>
            <div className="card-header">批量同步 Sources</div>
            <div style={{padding:'12px'}}>
              <p className="muted">粘贴 JSON 数组，或粘贴/上传 CSV（列：id,name,type,url,interval,enabled）</p>
              <textarea value={syncText} onChange={e=>setSyncText(e.target.value)} style={{width:'100%', height:'240px'}} className="btn" placeholder='[{"id":"demo","name":"Demo","type":"RSS","config":{"url":"https://..."},"interval":10,"enabled":true}]'></textarea>
              <div className="action-bar" style={{justifyContent:'flex-end'}}>
                <button className="btn" onClick={()=>setShowSync(false)}>取消</button>
                <button className="btn btn-primary" onClick={onSyncSubmit}>提交同步</button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
