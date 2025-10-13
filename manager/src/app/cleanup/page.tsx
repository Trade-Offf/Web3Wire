"use client";
import { useEffect, useState } from 'react';
import { getStats } from '@/lib/api';

function Bar({ label, value, max }:{label:string; value:number; max:number}){
  const pct = max>0 ? Math.round((value/max)*100) : 0;
  return (
    <div style={{display:'flex',alignItems:'center',gap:8}}>
      <div style={{width:140}}><span className="muted">{label}</span></div>
      <div style={{flex:1, background:'var(--bg-card-2)', border:'1px solid var(--divider)', borderRadius:6, overflow:'hidden'}}>
        <div style={{width:`${pct}%`, background:'var(--primary)', height:10}}></div>
      </div>
      <div style={{width:60, textAlign:'right'}}>{value}</div>
    </div>
  );
}

export default function CleanupPage(){
  const [days, setDays] = useState(3);
  const [batch, setBatch] = useState(1000);
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<any>(null);

  useEffect(()=>{ (async()=>{ try{ const s = await getStats(); setStats(s); }catch{} })(); },[]);

  async function onRun(){
    setLoading(true); setMsg('');
    try{
      const res = await fetch('/api/v1/maintenance/cleanup', {
        method: 'POST',
        headers: { 'Content-Type':'application/json' },
        body: JSON.stringify({ days, batchSize: batch })
      });
      const json = await res.json();
      if(!res.ok) throw new Error(json?.error || res.statusText);
      setMsg(`完成: ${JSON.stringify(json)}`);
    }catch(e:any){
      setMsg(`运行失败: ${e?.message||'未知错误'}`);
    }finally{ setLoading(false); }
  }

  const langRows = Array.isArray(stats?.newsByLanguage) ? stats.newsByLanguage.map((x:any)=>({ key: x.language, val: x._count?._all ?? x._count ?? 0 })) : [];
  const statusRows = Array.isArray(stats?.newsByStatus) ? stats.newsByStatus.map((x:any)=>({ key: x.status, val: x._count?._all ?? x._count ?? 0 })) : [];
  const sourceRows = Array.isArray(stats?.newsBySource) ? stats.newsBySource.map((x:any)=>({ key: x.name||x.id, val: x.count })) : [];
  const langMax = Math.max(0, ...langRows.map((r:any)=>Number(r.val)||0));
  const statusMax = Math.max(0, ...statusRows.map((r:any)=>Number(r.val)||0));
  const sourceMax = Math.max(0, ...sourceRows.map((r:any)=>Number(r.val)||0));

  return (
    <div className="container">
      <div className="header"><h1>清理与统计</h1></div>

      <div className="card">
        <div className="card-header">概览</div>
        <div className="metrics-grid">
          <div className="metric-card"><div className="metric-label">新闻总数</div><div className="metric-value">{stats?.totals?.news ?? '-'}</div></div>
          <div className="metric-card"><div className="metric-label">来源总数</div><div className="metric-value">{stats?.totals?.sources ?? '-'}</div></div>
          <div className="metric-card"><div className="metric-label">标签总数</div><div className="metric-value">{stats?.totals?.tags ?? '-'}</div></div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">按语言</div>
        <div className="space-y-2" style={{display:'grid', gap:8}}>
          {langRows.map((r:any)=> <Bar key={r.key} label={String(r.key)} value={Number(r.val)||0} max={langMax} />)}
        </div>
      </div>

      <div className="card">
        <div className="card-header">按状态</div>
        <div className="space-y-2" style={{display:'grid', gap:8}}>
          {statusRows.map((r:any)=> <Bar key={r.key} label={String(r.key)} value={Number(r.val)||0} max={statusMax} />)}
        </div>
      </div>

      <div className="card">
        <div className="card-header">来源排行（Top 10）</div>
        <div className="space-y-2" style={{display:'grid', gap:8}}>
          {sourceRows.map((r:any)=> <Bar key={r.key} label={String(r.key)} value={Number(r.val)||0} max={sourceMax} />)}
        </div>
      </div>

      <div className="card">
        <div className="card-header">最近抓取活动</div>
        <div className="overflow-auto">
          <table className="table">
            <thead><tr><th>来源</th><th>状态</th><th>发现</th><th>保存</th><th>更新</th><th>开始</th><th>耗时</th></tr></thead>
            <tbody>
              {(stats?.recentActivity||[]).map((r:any)=> (
                <tr key={`${r.sourceId}-${r.startedAt}`}>
                  <td>{r.sourceName}</td>
                  <td>{r.status}</td>
                  <td>{r.itemsFound}</td>
                  <td>{r.itemsSaved}</td>
                  <td>{r.itemsUpdated}</td>
                  <td>{r.startedAt ? new Date(r.startedAt).toLocaleString() : '-'}</td>
                  <td>{typeof r.duration==='number' ? `${(r.duration/1000).toFixed(1)}s` : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card cleanup-card">
        <div className="card-header">清理工具</div>
        <div className="form-row"><label>清理天数</label><input type="number" min={1} max={30} value={days} onChange={e=>setDays(parseInt(e.target.value||'3'))}/></div>
        <div className="form-row"><label>每批数量</label><input type="number" min={100} max={5000} value={batch} onChange={e=>setBatch(parseInt(e.target.value||'1000'))}/></div>
        <div className="action-bar">
          <button className={`btn btn-primary ${loading?'loading':''}`} disabled={loading} onClick={onRun}>立即清理{loading? <span className="spinner"></span>: null}</button>
        </div>
        <div className="helper-text">{msg}</div>
      </div>
    </div>
  );
}



