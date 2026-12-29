document.addEventListener('click',(event)=>{const feedback=event.target.closest('#feedback');if(!feedback)return;event.preventDefault();const url=feedback.dataset.googleFormUrl||localStorage.getItem('clined_google_form_url')||'';if(!url){showToast('Link formulir masukan belum diatur. Hubungi admin.',true);return;}const opened=window.open(url,'_blank','noopener,noreferrer');if(!opened)window.location.href=url;});const CLINED_SCHEMA_VERSION=4;(function migrateStorageSchema(){try{const current=Number(localStorage.getItem('clined_schema_version')||0);if(current<1){const aliases=[['xp','clined_xp'],['streak','clined_streak'],['gems','clined_gems']];aliases.forEach(([legacy,next])=>{if(localStorage.getItem(next)===null&&localStorage.getItem(legacy)!==null)localStorage.setItem(next,localStorage.getItem(legacy));});}if(current<2){if(!localStorage.getItem('clined_migrated_at'))localStorage.setItem('clined_migrated_at',new Date().toISOString());}if(current<3){}if(current<4){try{const wrong=JSON.parse(localStorage.getItem('gaster_v8_wrong_stats')||'[]');if(Array.isArray(wrong)){let changed=false;const normalized=wrong.map(item=>{if(!item||typeof item!=='object')return item;if(!item.lastWrong){item.lastWrong=item.lastSeen||new Date().toISOString();changed=true;}if(!Number.isFinite(Number(item.wrong))){item.wrong=1;changed=true;}return item;});if(changed)localStorage.setItem('gaster_v8_wrong_stats',JSON.stringify(normalized));}}catch{}}localStorage.setItem('clined_schema_version',String(CLINED_SCHEMA_VERSION));}catch(e){console.warn('CLINED storage migration skipped',e);}})();const $=id=>document.getElementById(id);const APP_VERSION="v36.8-static-banks-v18-materials";const KEY={theme:"gaster_v8_theme",book:"gaster_v8_bookmarks",hist:"gaster_v8_history",session:"gaster_v8_quiz_session",bankSessions:"clined_bank_sessions_v1",bankBest:"clined_bank_best_v1",sound:"gaster_v8_sound",wrong:"gaster_v8_wrong_stats",goal:"gaster_v9_daily_goal",qstats:"gaster_v22_question_performance",abilityMap:"gaster_v22_question_ability_map",xp:"gaster_v11_xp",navVisible:"medical_rpg_nav_visible_v21",navPos:"medicalRpgNavPos_v21",dailyStreak:"gaster_daily_streak_v1"};let selectedCount=20,selectedBank="utama",quiz=[],pos=0,score=0,answered=false;let soundEnabled=true;let selectedAnswer=null,streak=0,sessionStart=0,timerSeconds=0,timerDuration=0,timerDeadline=0,timerId=null;let quizMode="study",flagged=new Set();let sessionXP=0,lastXPGain=0;let playerHP=100,wrongCombo=0,enemyHP=100;const get=(k,d)=>{try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v)}catch{return d}};const set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){console.warn("CLINED storage write failed",e);return false}};const del=k=>{try{localStorage.removeItem(k)}catch{}};function showToast(message,isError){let t=document.getElementById('clinedToast');if(!t){t=document.createElement('div');t.id='clinedToast';t.className='clined-toast';document.body.appendChild(t);}t.textContent=message;t.classList.toggle('is-error',!!isError);t.classList.add('show');clearTimeout(t._timer);t._timer=setTimeout(()=>t.classList.remove('show'),Math.max(isError?4200:2200,String(message).length*55));}const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const letter=i=>String.fromCharCode(65+i);
const qid=(bank,i,q)=>q.id || `${bank}-${q.no||i+1}`;
// RPG progression: 100 levels dengan kurva progresif (Lv.L -> L+1 butuh 250 + (L-1)*100 XP).
const XP_MAX_LEVEL=100;
function xpLevelStart(level){
  const L=Math.max(1,Math.min(XP_MAX_LEVEL,Math.floor(Number(level)||1)));
  return 50*(L-1)*(L+3);
}
function xpLevel(xp){
  const total=Math.max(0,Number(xp)||0);
  let lv=Math.floor(Math.sqrt(total/50+4)+1e-9)-1;
  while(lv<XP_MAX_LEVEL && xpLevelStart(lv+1)<=total) lv++;
  while(lv>1 && xpLevelStart(lv)>total) lv--;
  return Math.max(1,Math.min(XP_MAX_LEVEL,lv));
}
function xpInfo(xp){
  const total=Math.max(0,Number(xp)||0);
  const level=xpLevel(total);
  if(level>=XP_MAX_LEVEL){
    const maxCap=xpLevelStart(XP_MAX_LEVEL);
    const maxStep=250+(XP_MAX_LEVEL-2)*100;
    return {level:XP_MAX_LEVEL,current:maxStep,need:maxStep,next:maxCap,total};
  }
  const start=xpLevelStart(level);
  const next=xpLevelStart(level+1);
  const need=next-start;
  const current=Math.max(0,total-start);
  return {level,current,need,next,total};
}
function xpTitle(level){
  if(level>=90) return "Clinical Master";
  if(level>=75) return "Konsulen";
  if(level>=60) return "Dokter Spesialis";
  if(level>=45) return "Dokter";
  if(level>=30) return "Dokter Muda";
  if(level>=20) return "Koas Senior";
  if(level>=10) return "Koas";
  if(level>=5) return "Mahasiswa Klinik";
  return "Mahasiswa Pre-Klinik";
}
function todayXpKey(){
  try{
    const d=new Date(Date.now()+7*3600000);
    return d.toISOString().slice(0,10);
  }catch{return new Date().toISOString().slice(0,10);}
}
function claimDailyXpRef(kind,ref,amount=0){
  const req=Math.max(0,Math.round(Number(amount)||0));
  if(req<=0)return {delta:0,total:0,duplicate:true};
  if(!ref || String(ref).startsWith('rnd:'))return {delta:req,total:req,duplicate:false};
  try{
    const day=todayXpKey(), key='clined_xp_daily_refs_v1';
    const raw=JSON.parse(localStorage.getItem(key)||'{}');
    const sameDay=Boolean(raw && raw.day===day && raw.refs && typeof raw.refs==='object');
    const isV2=sameDay && Number(raw.v)>=2;
    const map=sameDay?{...raw.refs}:{};
    const token=`${kind||'quiz'}|${String(ref).slice(0,80)}`;
    const prevRaw=map[token];
    const prev=prevRaw ? (isV2 ? (Number(prevRaw)||0) : Infinity) : 0;
    if(req<=prev)return {delta:0,total:Number.isFinite(prev)?prev:req,duplicate:true};
    const nextMap={};
    for(const [k,v] of Object.entries(map)){
      nextMap[k]=isV2?(Number(v)||0):(v?9999:0);
    }
    nextMap[token]=req;
    localStorage.setItem(key,JSON.stringify({v:2,day,refs:nextMap}));
    return {delta:req-prev,total:req,upgraded:prev>0,duplicate:false};
  }catch{return {delta:req,total:req,duplicate:false};}
}
function addXP(amount,reason="",meta){
  const before=Number(get(KEY.xp,0))||0;
  const requested=Math.max(0,Math.round(amount));
  const kind=meta?.kind||"quiz";
  const ref=meta?.ref||("rnd:"+Math.random().toString(36).slice(2,10));
  const claim=claimDailyXpRef(kind,ref,requested);
  if(requested<=0 || claim.delta<=0){
    if(!meta?.silent && meta?.notifyDuplicate){
      showToast("✓ XP soal ini sudah tercatat hari ini");
    }
    return {before,after:before,gained:0,leveledUp:false,duplicate:true};
  }
  const gained=claim.delta;
  const nonBlockKind=kind==='quest'||kind==='duel'||kind==='userbank'||/^(duel-local:|bl:|igd2:|rl:|quest:|ub:|rnd:)/i.test(String(ref||''));
  const explicitBlock=meta && Object.prototype.hasOwnProperty.call(meta,'block') ? meta.block : undefined;
  const rawBankBlock=(!nonBlockKind&&explicitBlock===undefined&&typeof blockForBank==='function'&&typeof selectedBank!=='undefined'&&!window.__clinedCustomQuiz)?blockForBank(selectedBank):'';
  const evBlock=(nonBlockKind||explicitBlock===null)
    ? ''
    : (explicitBlock||(rawBankBlock&&rawBankBlock!=='OTHER'?rawBankBlock:'')||(typeof selectedBank!=='undefined'&&selectedBank==='userbank'?'':(typeof getCurrentBlockId==='function'?getCurrentBlockId():'')));
  try{if(claim.total>0 && kind!=="userbank")window.CLINED_XP?.enqueue(kind,ref,claim.total,evBlock);}catch(e){}
  const after=before+gained;
  set(KEY.xp,after);
  // Push XP immediately instead of waiting for the periodic sync interval.
  try{window.CLINED_ONLINE_SYNC?.markDirty?.();}catch(e){console.warn('XP sync trigger skipped',e);}
  if(before<100000 && after>=100000){
    try{window.CLINED_XP?.flush?.();}catch{}
    try{window.CLINED_ONLINE_SYNC?.sync?.({force:true});}catch{}
  }
  lastXPGain=gained;sessionXP+=gained;
  renderXP();
  try{window.dispatchEvent(new CustomEvent('clined:xp-gained',{detail:{before,after,gained,kind,ref}}));}catch{}
  const leveledUp=xpLevel(after)>xpLevel(before);
  if(!meta?.silent)showXPPopup(gained,claim.upgraded?`${reason||"Jawaban benar"} (upgrade XP)`:reason,leveledUp);
  scheduleAchievementCheck(false);
  return {before,after,gained,leveledUp,upgraded:!!claim.upgraded};
}
function scheduleAchievementCheck(silent=false){
  clearTimeout(window.__clinedAchTimer);
  window.__clinedAchTimer=setTimeout(()=>{
    const run=()=>{try{if(typeof checkNewAchievements==='function')checkNewAchievements(silent?{silent:true}:{});}catch{}};
    if(typeof requestIdleCallback==='function')requestIdleCallback(run,{timeout:1200});
    else run();
  },600);
}
function renderXP(){
  const info=xpInfo(Number(get(KEY.xp,0))||0);
  const pct=Math.min(100,Math.round(info.current/Math.max(1,info.need)*100));
  const fmtTotal=info.total.toLocaleString('id-ID');
  if($("levelBadge"))$("levelBadge").textContent=`Lv. ${info.level}`;
  if($("xpTitle"))$("xpTitle").textContent=xpTitle(info.level);
  if($("xpTotal"))$("xpTotal").textContent=`${fmtTotal} XP`;
  setProgress($("xpBar"),pct);
  if($("xpProgressText"))$("xpProgressText").textContent=`${info.current.toLocaleString('id-ID')} / ${info.need.toLocaleString('id-ID')} XP`;
  if($("xpNextText"))$("xpNextText").textContent=info.level>=XP_MAX_LEVEL?"MAX LEVEL":`${(info.need-info.current).toLocaleString('id-ID')} XP ke Level ${info.level+1}`;
  if($("xpLive"))$("xpLive").innerHTML=`<img class="duo-ico duo-ico-xs duo-ico-gap" src="assets/icons/duo/xp-bolt.svg" alt="" width="15" height="15">${fmtTotal} XP`;
  if($("duoHudXp"))$("duoHudXp").textContent=fmtTotal;
  if($("uabXpStat"))$("uabXpStat").textContent=fmtTotal;
  document.querySelectorAll("[data-ml-xp-live]").forEach(el=>{el.innerHTML=`<img class="duo-ico duo-ico-xs duo-ico-gap" src="assets/icons/duo/xp-bolt.svg" alt="" width="15" height="15">${fmtTotal} XP`;});
  if($("playerBadges")){
    $("playerBadges").querySelectorAll(":scope > span").forEach(el=>el.remove());
  }
}
function showXPPopup(gained,reason,levelUp=false){
  if(!gained)return;
  const layer=document.createElement("div");layer.className="xp-popup-layer";
  layer.innerHTML=`<div class="xp-popup ${levelUp?"level-up":""}"><b>+${gained} XP</b><span>${levelUp?"LEVEL UP!":esc(reason||"Progress bertambah")}</span></div>`;
  document.body.appendChild(layer);
  requestAnimationFrame(()=>layer.classList.add("show"));
  setTimeout(()=>layer.remove(),1200);
  if(levelUp){vibrate([30,45,30,45,60]);beep("level");}
}
const BANKS={};
window.BANKS=BANKS;
let banksLoadPromise=null;
let serverBanksLoadedOk=false;
let staticManifestLoadedOk=false;
let staticBankManifest=null;
function canonicalBlockName(value){
  const v=String(value||'').trim().replace(/^BLOK\s+/i,'').replace(/_/g,' ').replace(/\s+/g,' ').toUpperCase();
  if(!v)return 'OTHER';
  if(v==='MUSKULO'||v==='MUSKULOSKELETAL')return 'MUSKULOSKELETAL';
  if(v==='ENDO'||v==='ENDOKRIN'||v==='ENDOKRINE')return 'ENDOKRINE';
  if(v==='RESPIRASI'||v==='RESPIRATORY')return 'RESPIRATORY';
  if(v==='KARDIO'||v==='KARDIOVASKULAR'||v==='KARDIOVASKULER'||v==='KARDIOLOGI')return 'KARDIOLOGI';
  if(v==='HEMATO'||v==='HEMATOLOGI')return 'HEMATOLOGI';
  if(v==='REPRO'||v==='REPRODUKSI')return 'REPRODUKSI';
  if(v==='GASTRO'||v==='GASTROINTESTINAL'||v==='GIT')return 'GIT';
  if(v==='PANCAINDRA'||v==='PANCA INDRA')return 'PANCA INDRA';
  if(v==='KEDOKTERAN KOMUNITAS'||v==='KEDOKOM'||v==='KEDKOM')return 'KEDKOM';
  if(v==='KEDOKTERAN KELUARGA'||v==='KEDKEL')return 'KEDKEL';
  if(v==='MULTISISTEM'||v==='MULTI SISTEM'||v==='MULSIS')return 'MULSIS';
  return v;
}
window.CLINED_CANONICAL_BLOCK=canonicalBlockName;
// Embedded metadata is a deliberate fallback: all static question banks must remain visible
// even if a hosting rewrite/CDN temporarily serves the manifest incorrectly.
const STATIC_BANK_META=[
  {"id":"kedkel-2026-tryout-1","name":"TRY OUT 1 KEDKEL by Reza (generated by AI based on all materi)","block":"KEDKEL","version":2,"count":100},
  {"id":"kedkel-2026-tryout-2","name":"TRY OUT 2 KEDKEL by Reza (generated by AI based on all materi)","block":"KEDKEL","version":2,"count":100},
  {"id":"endo-2019","name":"ENDO 2019","block":"ENDOKRINE","version":2,"count":100},
  {"id":"endo-2023","name":"ENDO 2023","block":"ENDOKRINE","version":2,"count":101},
  {"id":"ginjal-2018","name":"GINJAL 2018","block":"GINJAL","version":2,"count":100},
  {"id":"ginjal-2019","name":"GINJAL 2019","block":"GINJAL","version":2,"count":100},
  {"id":"ginjal-2020","name":"GINJAL 2020","block":"GINJAL","version":2,"count":100},
  {"id":"ginjal-2021","name":"GINJAL 2021","block":"GINJAL","version":3,"count":71},
  {"id":"ginjal-2022","name":"GINJAL 2022","block":"GINJAL","version":2,"count":97},
  {"id":"ginjal-2023","name":"GINJAL 2023","block":"GINJAL","version":2,"count":100},
  {"id":"kardio-2023","name":"KARDIO 2023","block":"KARDIOLOGI","version":2,"count":93},
  {"id":"kedkel-2018","name":"KEDKEL 2018","block":"KEDKEL","version":2,"count":92},
  {"id":"kedkel-2019","name":"KEDKEL 2019","block":"KEDKEL","version":2,"count":44},
  {"id":"kedkel-2020","name":"KEDKEL 2020","block":"KEDKEL","version":2,"count":123},
  {"id":"kedkel-2021","name":"KEDKEL 2021","block":"KEDKEL","version":2,"count":100},
  {"id":"kedkel-2022","name":"KEDKEL 2022","block":"KEDKEL","version":2,"count":92},
  {"id":"kedkom-2018","name":"KEDKOM 2018","block":"KEDKOM","version":2,"count":100},
  {"id":"kedkom-2019","name":"KEDKOM 2019","block":"KEDKOM","version":2,"count":41},
  {"id":"kedkom-2020","name":"KEDKOM 2020","block":"KEDKOM","version":2,"count":157},
  {"id":"kedkom-2021","name":"KEDKOM 2021","block":"KEDKOM","version":2,"count":99},
  {"id":"kedkom-2022","name":"KEDKOM 2022","block":"KEDKOM","version":2,"count":90},
  {"id":"muskulo-2019","name":"MUSKULO 2019","block":"MUSKULOSKELETAL","version":2,"count":100},
  {"id":"muskulo-2020","name":"MUSKULO 2020","block":"MUSKULOSKELETAL","version":2,"count":100},
  {"id":"muskulo-2021","name":"MUSKULO 2021","block":"MUSKULOSKELETAL","version":2,"count":99},
  {"id":"muskulo-2022","name":"MUSKULO 2022","block":"MUSKULOSKELETAL","version":2,"count":100}
];
function seedStaticBankCatalog(list){
  for(const b of (list||[])){
    const id=String(b.id);
    if(!id)continue;
    const prev=BANKS[id];
    const hasLoadedData=Boolean(prev?.loaded && Array.isArray(prev.data) && prev.data.length);
    const staticUrl=`/seed-data/banks/${encodeURIComponent(id)}.json`;
    const staticVersion=Number(b.version||1);
    const block=canonicalBlockName(b.block||prev?.block||'OTHER');
    if(!prev){
      BANKS[id]={name:String(b.name||id),count:Number(b.count||0),block,data:[],loaded:false,version:staticVersion,staticUrl,staticVersion,serverVersion:0,source:'static'};
    }else{
      prev.name=String(b.name||prev.name||id);
      prev.block=block;
      prev.staticUrl=staticUrl;
      prev.staticVersion=staticVersion;
      if(!hasLoadedData){
        prev.count=Math.max(Number(prev.count||0),Number(b.count||0));
        prev.version=Math.max(Number(prev.version||0),staticVersion);
        if(!prev.source||prev.source==='legacy-compat') prev.source='static';
      }
      if(!Array.isArray(prev.data)) prev.data=[];
    }
  }
}
seedStaticBankCatalog(STATIC_BANK_META);
// Start with a real static bank instead of the legacy placeholder "utama".
if(!BANKS[selectedBank]) selectedBank=STATIC_BANK_META[0]?.id||"";
async function loadStaticBankManifest(force=false){
  if(staticBankManifest && staticManifestLoadedOk && !force)return staticBankManifest;
  const manifestUrl='/seed-data/manifest.json';
  try{
    const r=await fetch(manifestUrl,{credentials:'same-origin',cache:'no-store'});
    if(r.ok){
      staticBankManifest=await r.json();
      staticManifestLoadedOk=true;
      seedStaticBankCatalog(staticBankManifest.banks||[]);
      return staticBankManifest;
    }
  }catch(e){ console.warn('Static bank manifest fetch failed; using embedded catalog.',e); }
  seedStaticBankCatalog(STATIC_BANK_META);
  staticBankManifest={schemaVersion:2,banks:STATIC_BANK_META};
  return staticBankManifest;
}
window.CLINED_BANK_ORDERS = window.CLINED_BANK_ORDERS || {};
const adminBankReorder = { block: '', draftIds: [], saving: false };

function isAdminBankReorderAllowed(){
  try{ return typeof authCurrentUser === 'function' && authCurrentUser()?.role === 'admin'; }
  catch{ return false; }
}

function defaultSortBankEntries(entries){
  return [...entries].sort((a,b)=>{
    const ya=Number((a[0].match(/(?:19|20)\d{2}/)||['0'])[0]);
    const yb=Number((b[0].match(/(?:19|20)\d{2}/)||['0'])[0]);
    return yb-ya || String(a[1].name||a[0]).localeCompare(String(b[1].name||b[0]));
  });
}

function sortBlockBankEntries(block, entries){
  const blk = canonicalBlockName(block || '');
  const baseSorted = defaultSortBankEntries(entries);
  const custom = Array.isArray(window.CLINED_BANK_ORDERS?.[blk]) ? window.CLINED_BANK_ORDERS[blk] : [];
  if(!custom.length) return baseSorted;
  const idxMap = new Map(custom.map((id, i) => [String(id), i]));
  return [...baseSorted].sort((a, b) => {
    const ia = idxMap.has(a[0]) ? idxMap.get(a[0]) : 1e9;
    const ib = idxMap.has(b[0]) ? idxMap.get(b[0]) : 1e9;
    if(ia !== ib) return ia - ib;
    return 0;
  });
}

function applyDraftReorderEntries(block, entries){
  const blk = canonicalBlockName(block || '');
  if(adminBankReorder.block !== blk || !adminBankReorder.draftIds.length) return entries;
  const byId = new Map(entries);
  const out = [];
  const seen = new Set();
  for(const id of adminBankReorder.draftIds){
    if(byId.has(id) && !seen.has(id)){
      seen.add(id);
      out.push([id, byId.get(id)]);
    }
  }
  for(const ent of entries){
    if(!seen.has(ent[0])) out.push(ent);
  }
  return out;
}

window.CLINED_SET_BANK_ORDERS = function(ordersMap){
  if(!ordersMap || typeof ordersMap !== 'object') return;
  const next = {};
  for(const [k, v] of Object.entries(ordersMap)){
    const blk = canonicalBlockName(k);
    if(blk && Array.isArray(v) && v.length) next[blk] = v.map(x => String(x));
  }
  window.CLINED_BANK_ORDERS = next;
};

window.CLINED_APPLY_REMOTE_BANK_ORDER = function(block, bankIds){
  const blk = canonicalBlockName(block || '');
  if(!blk) return;
  const clean = Array.isArray(bankIds) ? bankIds.map(x => String(x)).filter(Boolean) : [];
  if(clean.length) window.CLINED_BANK_ORDERS[blk] = clean;
  else delete window.CLINED_BANK_ORDERS[blk];
  if(adminBankReorder.block === blk && !adminBankReorder.saving){
    adminBankReorder.block = '';
    adminBankReorder.draftIds = [];
  }
  renderAllVisibleBankUI();
};

async function saveAdminBankOrder(block, bankIds, onDone){
  const blk = canonicalBlockName(block || '');
  if(!blk || adminBankReorder.saving) return;
  adminBankReorder.saving = true;
  if(typeof onDone === 'function') onDone();
  try{
    const r = await fetch('/api/admin/banks/order', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ block: blk, bankIds: Array.isArray(bankIds) ? bankIds : [] })
    });
    const data = await r.json().catch(() => ({}));
    if(!r.ok) throw Error(data.error || 'Gagal menyimpan urutan bank soal.');
    if(Array.isArray(data.bankIds) && data.bankIds.length){
      window.CLINED_BANK_ORDERS[blk] = data.bankIds;
    }else{
      delete window.CLINED_BANK_ORDERS[blk];
    }
    adminBankReorder.block = '';
    adminBankReorder.draftIds = [];
    showToast(data.message || `Urutan bank soal ${blk} tersimpan untuk semua pengguna.`);
    renderAllVisibleBankUI();
  }catch(e){
    showToast(e.message || 'Gagal menyimpan urutan bank soal.', true);
  }finally{
    adminBankReorder.saving = false;
    if(typeof onDone === 'function') onDone();
  }
}

function wireAdminBankReorder(container, block, rerender){
  if(!container) return;
  const blk = canonicalBlockName(block || '');
  container.querySelectorAll('[data-admin-reorder-start]').forEach(btn => {
    btn.onclick = () => {
      const ids = [...container.querySelectorAll('[data-reorder-bank-id]')].map(el => el.dataset.reorderBankId).filter(Boolean);
      adminBankReorder.block = blk;
      adminBankReorder.draftIds = ids;
      rerender();
    };
  });
  container.querySelectorAll('[data-admin-reorder-cancel]').forEach(btn => {
    btn.onclick = () => {
      adminBankReorder.block = '';
      adminBankReorder.draftIds = [];
      rerender();
    };
  });
  container.querySelectorAll('[data-admin-reorder-save]').forEach(btn => {
    btn.onclick = () => saveAdminBankOrder(blk, adminBankReorder.draftIds, rerender);
  });
  container.querySelectorAll('[data-admin-reorder-reset]').forEach(btn => {
    btn.onclick = () => saveAdminBankOrder(blk, [], rerender);
  });
  container.querySelectorAll('[data-reorder-move]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation();
      const id = btn.dataset.reorderId;
      const dir = Number(btn.dataset.reorderMove || 0);
      const list = [...adminBankReorder.draftIds];
      const idx = list.indexOf(id);
      const nextIdx = idx + dir;
      if(idx < 0 || nextIdx < 0 || nextIdx >= list.length) return;
      [list[idx], list[nextIdx]] = [list[nextIdx], list[idx]];
      adminBankReorder.draftIds = list;
      rerender();
    };
  });

  // HTML5 Drag & Drop for desktop reordering
  let draggingId = '';
  container.querySelectorAll('.is-reorder-row[draggable="true"]').forEach(row => {
    row.addEventListener('dragstart', e => {
      draggingId = row.dataset.reorderBankId || '';
      row.classList.add('is-dragging');
      try{ e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', draggingId); }catch{}
    });
    row.addEventListener('dragover', e => {
      e.preventDefault();
      if(!draggingId || row.dataset.reorderBankId === draggingId) return;
      row.classList.add('is-drag-over');
    });
    row.addEventListener('dragleave', () => row.classList.remove('is-drag-over'));
    row.addEventListener('drop', e => {
      e.preventDefault();
      row.classList.remove('is-drag-over');
      const targetId = row.dataset.reorderBankId || '';
      const srcId = draggingId || (e.dataTransfer ? e.dataTransfer.getData('text/plain') : '');
      if(!srcId || !targetId || srcId === targetId) return;
      const list = [...adminBankReorder.draftIds];
      const fromIdx = list.indexOf(srcId);
      const toIdx = list.indexOf(targetId);
      if(fromIdx < 0 || toIdx < 0) return;
      list.splice(fromIdx, 1);
      list.splice(toIdx, 0, srcId);
      adminBankReorder.draftIds = list;
      rerender();
    });
    row.addEventListener('dragend', () => {
      draggingId = '';
      container.querySelectorAll('.is-dragging, .is-drag-over').forEach(el => el.classList.remove('is-dragging', 'is-drag-over'));
    });
  });
}

function renderAllVisibleBankUI(){
  renderBanks();
  renderCounts();
  const activeView=document.querySelector('.view.active[data-block-key]');
  if(activeView){
    const activeBlock=canonicalBlockName(activeView.dataset.blockKey||'');
    renderUniversalBlockControls(activeBlock,activeView.id);
  }else{
    renderAvailableBlockControls?.('SSP','SSP');
  }
}
window.CLINED_REFRESH_BANK_UI=renderAllVisibleBankUI;
async function loadServerBanks(options={}){
  const force=Boolean(options?.force);
  if(banksLoadPromise && !force)return banksLoadPromise;
  const run=(async()=>{
    await loadStaticBankManifest(force);
    let meta={banks:[]};
    try{
      const r=await fetch('/api/banks',{credentials:'same-origin',cache:'no-cache'});
      if(!r.ok)throw Error('Daftar bank soal server tidak dapat dimuat.');
      meta=await r.json();
      serverBanksLoadedOk=true;
      if(meta.bankOrders && typeof meta.bankOrders==='object'){
        window.CLINED_SET_BANK_ORDERS(meta.bankOrders);
      }
    }catch(e){
      serverBanksLoadedOk=false;
      console.warn('Server bank catalog unavailable; using static banks.',e);
    }
    const liveGlobalIds=new Set();
    for(const b of (meta.banks||[])){
      const id=String(b.id);
      liveGlobalIds.add(id);
      const block=canonicalBlockName(b.block||BANKS[id]?.block||'OTHER');
      const serverVersion=Number(b.version||1);
      const serverCount=Number(b.count||0);
      if(!BANKS[id]) BANKS[id]={name:String(b.name||id),count:serverCount,block,data:[],loaded:false,version:serverVersion,serverVersion,source:'server'};
      else {
        BANKS[id].name=String(b.name||BANKS[id].name);
        BANKS[id].block=block;
        BANKS[id].serverVersion=serverVersion;
        if(serverVersion>Number(BANKS[id].staticVersion||0) && serverCount>0){
          BANKS[id].count=serverCount;
          if(BANKS[id].loaded && BANKS[id].source==='static') BANKS[id].loaded=false;
        }else{
          BANKS[id].count=Math.max(Number(BANKS[id].count||0),serverCount);
        }
      }
      if(!BANKS[id].staticUrl) BANKS[id].source='server';
      if(window.CLINED_BANK_ENGINE?.banks?.[id]){
        window.CLINED_BANK_ENGINE.banks[id].name=BANKS[id].name;
        window.CLINED_BANK_ENGINE.banks[id].block=block;
        window.CLINED_BANK_ENGINE.banks[id].count=BANKS[id].count;
      }
    }
    if(serverBanksLoadedOk){
      for(const existingId of Object.keys(BANKS)){
        if(existingId.startsWith('server-uab-') || existingId.startsWith('user-')) continue;
        if(!liveGlobalIds.has(existingId)){
          delete BANKS[existingId];
          if(window.CLINED_BANK_ENGINE?.banks?.[existingId]) delete window.CLINED_BANK_ENGINE.banks[existingId];
        }
      }
      if(selectedBank && !BANKS[selectedBank]) selectedBank=Object.keys(BANKS)[0]||'';
    }
    if(typeof window.CLINED_HYDRATE_UAB==='function' && typeof authCurrentUser==='function' && authCurrentUser()){
      try{await window.CLINED_HYDRATE_UAB({full:false,force});}catch{}
    }
    syncAbilityCatalog();
    // Re-render the currently open block after the static manifest/server catalog
    // finishes loading. Without this, a block page opened before the async bank
    // load could remain in the disabled "Bank soal belum tersedia" state.
    renderAllVisibleBankUI();
    return BANKS;
  })().catch(e=>{banksLoadPromise=null;showToast?.(e.message||'Bank soal gagal dimuat.',true);throw e;});
  banksLoadPromise=run;
  const result=await run;
  if(!serverBanksLoadedOk && banksLoadPromise===run) banksLoadPromise=null;
  return result;
}
async function ensureServerBankLoaded(id){
  const key=String(id||'');
  if(!key || !BANKS[key]) return false;
  const bank=BANKS[key];
  if(bank.loaded && Array.isArray(bank.data) && bank.data.length>0) return true;
  // Preserve the v97.1 TRY OUT fix: UAB content packages are hydrated from
  // /api/content/packages and not stored as rows in question_banks.
  // If only metadata was loaded on boot, hydrate full UAB questions on demand.
  if(key.startsWith('server-uab-')){
    if(Array.isArray(bank.data) && bank.data.length>0){
      bank.count=bank.data.length;
      bank.loaded=true;
      return true;
    }
    if(typeof window.CLINED_HYDRATE_UAB==='function'){
      await window.CLINED_HYDRATE_UAB({full:true});
      const updated=BANKS[key];
      if(updated && Array.isArray(updated.data) && updated.data.length>0){
        updated.count=updated.data.length;
        updated.loaded=true;
        return true;
      }
    }
    throw Error(`Bank ${bank.name||key} tidak dapat dimuat.`);
  }
  // Stable baseline: load the question JSON directly from the deployment, not Neon.
  // If admin has published a newer server version, server becomes the source of truth.
  if(bank.staticUrl && Number(bank.serverVersion||0)<=Number(bank.staticVersion||1)){
    try{
      const r=await fetch(bank.staticUrl,{credentials:'same-origin',cache:'no-store'});
      if(r.ok){
        const questions=await r.json();
        bank.data=Array.isArray(questions)?questions:[];
        bank.count=bank.data.length||bank.count;
        bank.version=Number(bank.staticVersion||1);
        bank.loaded=true;
        bank.source='static';
        return true;
      }
    }catch{}
  }
  const r=await fetch(`/api/banks/${encodeURIComponent(key)}`,{credentials:'same-origin',cache:'no-cache'});
  if(!r.ok) throw Error(`Bank ${bank.name} tidak dapat dimuat.`);
  const payload=await r.json();
  const b=payload.bank||{};
  bank.data=Array.isArray(b.questions)?b.questions:[];
  bank.count=bank.data.length||bank.count;
  bank.version=Number(b.version||bank.version||1);
  bank.loaded=true;
  bank.source='server-admin-override';
  return true;
}
window.CLINED_BANKS_READY=(opts)=>loadServerBanks(opts);
window.CLINED_ENSURE_BANK_LOADED=ensureServerBankLoaded;

// Bank soal stabil dibaca dari static JSON deployment sehingga tidak menguras egress Neon.
// Neon tetap menjadi source of truth untuk bank yang memiliki versi admin lebih baru.
window.addEventListener("clined:bank-updated",()=>{
  renderAllVisibleBankUI();
});
let __spaHistoryLock=false;
let __spaCurrentView="home";
let __spaNavFrame=0;
let __spaLastNavigationAt=0;
function show(id, options={}){
  const target=$(id); if(!target)return;
  if(!options.allowGuest && typeof authCurrentUser==='function' && !authCurrentUser()){
    window.CLINED_AUTH_GATE?.lock?.();
    authOpenModal?.('login');
    return;
  }
  if(__spaNavFrame) cancelAnimationFrame(__spaNavFrame);
  const previous=__spaCurrentView;
  if(previous===id && !options.force){
    window.scrollTo({top:0,behavior:'auto'});
    return;
  }
  __spaCurrentView=id;
  try{
    sessionStorage.setItem('clined_last_view_v1',id);
    if(id!=='quiz'&&id!=='result'&&id!=='review'){
      window.__clinedQuizReturnView=id;
      sessionStorage.setItem('clined_quiz_return_view_v1',id);
    }
  }catch{}
  document.querySelectorAll(".view.active").forEach(v=>v.classList.remove("active"));
  target.classList.add("active");
  document.querySelectorAll(".view.motion-page-enter").forEach(v=>v.classList.remove("motion-page-enter"));
  document.body.classList.toggle("quiz-context", id === "quiz");
  document.body.classList.toggle("home-context", id === "home");
  document.documentElement.classList.toggle("uab-river-open", id === "uabPage");
  const headerNavBtn=document.getElementById("headerNavBtn");
  if(headerNavBtn) headerNavBtn.hidden = (id !== "quiz");

  if(!options.fromHistory && !__spaHistoryLock){
    try{
      const state={clinedView:id};
      if(location.hash!=="#"+id) history.pushState(state,"", "#"+id);
    }catch{}
  }

  if(id==="home"){renderHomeClinicalDashboard();renderXP();}
  if(id==="uabPage"){renderXP();syncUabStats();}
  if(id==="clinicalDashboard") renderXP();
  if(id==="achievementsPage" && typeof renderAchievements==="function") renderAchievements();
  const __blockPages={
    blokBm1Page:["BM1","blokBm1Page"],blokBm2Page:["BM2","blokBm2Page"],blokHncPage:["HNC","blokHncPage"],
    blokMp1Page:["MP1","blokMp1Page"],blokMp2Page:["MP2","blokMp2Page"],blokMptPage:["MPT","blokMptPage"],
    blokMuskuloskeletalPage:["MUSKULOSKELETAL","blokMuskuloskeletalPage"],blokRespiratoryPage:["RESPIRATORY","blokRespiratoryPage"],
    blokKardiologiPage:["KARDIOLOGI","blokKardiologiPage"],blokHematologiPage:["HEMATOLOGI","blokHematologiPage"],blokGitPage:["GIT","blokGitPage"],
    blokGinjalPage:["GINJAL","blokGinjalPage"],blokSspPage:["SSP","blokSspPage"],blokPancaIndraPage:["PANCA INDRA","blokPancaIndraPage"],
    blokEndokrinePage:["ENDOKRINE","blokEndokrinePage"],blokReproduksiPage:["REPRODUKSI","blokReproduksiPage"],blokForensikPage:["FORENSIK","blokForensikPage"],
    blokKedkomPage:["KEDKOM","blokKedkomPage"],blokKedkelPage:["KEDKEL","blokKedkelPage"],blokMulsisPage:["MULSIS","blokMulsisPage"]
  };
  if(__blockPages[id]){const [block,pageId]=__blockPages[id];setCurrentBlockId(block);renderUniversalBlockControls(block,pageId);renderBlockMateri(block,pageId);}

  const navKey=id==="clinicalDashboard"?"dashboard":id==="accountPage"?"account":id==="home"?"home":null;
  if(navKey && typeof window.setFloatingNavActive==='function') window.setFloatingNavActive(navKey);

  // Stable navigation: transform-only on normal pages. Dashboard gets a tiny,
  // bounded blur trail; opacity is never animated, preventing WebView flicker.
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if(!reduced && previous!==id && id!=="mejaJagaIgdPage" && id!=="rujukLangkaPage" && id!=="blokLysisPage"){
    requestAnimationFrame(()=>target.classList.add("motion-page-enter"));
  }
  document.querySelectorAll(".view.motion-enter").forEach(v=>v.classList.remove("motion-enter"));
  document.querySelectorAll(".dashboard-motion").forEach(v=>v.classList.remove("dashboard-motion"));
  const dashboardPanel=document.getElementById("homeClinicalDashboard");
  if(!reduced && previous!==id){
    if(id==="clinicalDashboard") target.classList.add("motion-enter");
    if(id==="home" && dashboardPanel && !dashboardPanel.hidden) dashboardPanel.classList.add("dashboard-motion");
    __spaNavFrame=requestAnimationFrame(()=>{
      const delay=id==="clinicalDashboard"?360:300;
      window.setTimeout(()=>{
        target.classList.remove("motion-enter");
        target.classList.remove("motion-page-enter");
        dashboardPanel?.classList.remove("dashboard-motion");
      },delay);
    });
  }
  window.scrollTo({top:0,behavior:'auto'});
  __spaLastNavigationAt=performance.now();
  try{window.dispatchEvent(new CustomEvent("clined:view-change",{detail:id}));}catch{}
}
function initSPAHistory(){
  try{
    const initial=(location.hash||"#home").slice(1);
    const valid=document.getElementById(initial);
    history.replaceState({clinedView:valid?initial:"home"},"",valid?"#"+initial:"#home");
    window.addEventListener("popstate",e=>{
      const id=e.state?.clinedView || (location.hash||"#home").slice(1) || "home";
      if(document.getElementById(id)) show(id,{fromHistory:true,instant:true});
    });
  }catch{}
}
function shuffle(a){return [...a].sort(()=>Math.random()-.5)}
function vibrate(pattern){try{if(navigator.vibrate)navigator.vibrate(pattern)}catch{}}

// Keep the Duolingo-inspired HUD synchronized with the existing progress state.
// This is additive: it never replaces or mutates the existing storage model.
(function initMotionHud(){
  function sync(){
    try{
      const xpEl=document.getElementById("xpTotal");
      const streakEl=document.getElementById("duoStreakValue");
      const dailyEl=document.getElementById("dailyStreakCount");
      const hudXp=document.getElementById("duoHudXp");
      const hudStreak=document.getElementById("duoHudStreak");
      const hudGoal=document.getElementById("duoHudGoal");
      if(hudXp && xpEl) hudXp.textContent=(xpEl.textContent||"0").replace(/\s*XP/i,"");
      if(hudStreak) hudStreak.textContent=String(calculateDailyStreak(streakData().counts));
      if(hudGoal && dailyEl) hudGoal.textContent=dailyEl.textContent||"0/5";
    }catch(e){}
  }
  document.addEventListener("click",()=>requestAnimationFrame(sync),{passive:true});
  window.addEventListener("load",()=>{sync();setTimeout(sync,500);setTimeout(sync,1500)});
  window.clinedSyncMotionHud=sync;
})();

/* Transform-driven progress updates avoid layout work during gameplay. */
function setProgress(element, percent){
  if(!element)return;
  const value=Math.max(0,Math.min(100,Number(percent)||0));
  element.style.setProperty('--motion-progress',String(value/100));
  element.setAttribute('aria-valuenow',String(Math.round(value)));
}

// Tiny tactile motion on important controls; never interferes with click handling.
document.addEventListener("pointerdown",(e)=>{
  const el=e.target.closest("button,.answer,.choice,.exam-launch-card,.block-card,.menu-item,.feedback-card,.materi-button");
  if(!el || el.disabled || el.classList.contains("uab-node")) return;
  el.classList.add("motion-pressed");
  window.setTimeout(()=>el.classList.remove("motion-pressed"),180);
},{passive:true});

let __clinedAudioCtx=null;
function beep(type="correct"){
  if(!soundEnabled)return;
  try{
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    if(!__clinedAudioCtx || __clinedAudioCtx.state==='closed') __clinedAudioCtx=new C();
    const ctx=__clinedAudioCtx;
    if(ctx.state==='suspended') ctx.resume().catch(()=>{});
    const o=ctx.createOscillator(),g=ctx.createGain();
    o.connect(g);g.connect(ctx.destination);
    const now=ctx.currentTime;
    if(type==="correct"){
      o.frequency.setValueAtTime(520,now);o.frequency.exponentialRampToValueAtTime(760,now+.11);
    }else if(type==="level"){
      o.frequency.setValueAtTime(520,now);o.frequency.exponentialRampToValueAtTime(1040,now+.18);
    }else{
      o.frequency.setValueAtTime(220,now);o.frequency.exponentialRampToValueAtTime(140,now+.14);
    }
    g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(.055,now+.012);
    g.gain.exponentialRampToValueAtTime(.0001,now+.17);
    o.start(now);o.stop(now+.18);
  }catch{}
}

function combatFx(type,damageInfo=null){
  const card=document.querySelector("#quiz.quiz-card");
  if(!card)return false;
  const lowMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || Number(navigator.hardwareConcurrency||8)<=4 || Number(navigator.deviceMemory||8)<=4;
  const rect=card.getBoundingClientRect();
  const layer=document.createElement("div");
  layer.className=`combat-fx ${type}`;
  // Put the effect on top of the whole card so it is always visible,
  // even when the quiz content is scrolled or another element has a z-index.
  Object.assign(layer.style,{position:"fixed",left:rect.left+"px",top:rect.top+"px",width:rect.width+"px",height:rect.height+"px",zIndex:"99999",pointerEvents:"none",overflow:"hidden",borderRadius:getComputedStyle(card).borderRadius||"18px"});
  if(type==="hit"){
    layer.innerHTML=`
      <div class="battle-whiteout"></div>
      <div class="battle-impact"><span></span></div>
      <div class="battle-slash s1"></div><div class="battle-slash s2"></div><div class="battle-slash s3"></div>
      <div class="battle-label">🩺 CLINICAL STRIKE!</div><div class="battle-sub">DIAGNOSTIC IMPACT</div>`;
    for(let i=0;i<(lowMotion?10:18);i++){
      const p=document.createElement("i");p.className="battle-particle";
      p.style.setProperty("--a",(Math.random()*360)+"deg");
      p.style.setProperty("--d",(70+Math.random()*170)+"px");
      p.style.setProperty("--s",(.45+Math.random()*1.25).toFixed(2));
      p.style.setProperty("--delay",(Math.random()*.16).toFixed(2)+"s");
      layer.appendChild(p);
    }
    document.body.appendChild(layer);
    requestAnimationFrame(()=>layer.classList.add("show"));
    vibrate([18,25,45,15,70]); beep("correct");
    setTimeout(()=>layer.remove(),1050);
    return true;
  }else{
    layer.innerHTML=`
      <div class="battle-redout"></div>
      <div class="battle-damage-ring"></div>
      <div class="battle-crack c1"></div><div class="battle-crack c2"></div><div class="battle-crack c3"></div>
      <div class="battle-label damage">🚨 CLINICAL ERROR!</div><div class="battle-sub damage-sub">-${damageInfo?.damage||1} VITALITY • ERROR COMBO ${damageInfo?.combo||1}x</div>`;
    for(let i=0;i<(lowMotion?6:10);i++){
      const p=document.createElement("i");p.className="damage-particle";
      p.style.setProperty("--a",(Math.random()*360)+"deg");
      p.style.setProperty("--d",(35+Math.random()*100)+"px");
      p.style.setProperty("--delay",(Math.random()*.1).toFixed(2)+"s");
      layer.appendChild(p);
    }
    document.body.appendChild(layer);
    requestAnimationFrame(()=>layer.classList.add("show"));
    card.classList.remove("damage-shake");
    requestAnimationFrame(()=>card.classList.add("damage-shake"));
    vibrate([70,35,100]); beep("wrong");
    setTimeout(()=>{layer.remove();card.classList.remove("damage-shake")},900);
    return true;
  }
}
function answerReward(button){
  if(!button||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||window.innerWidth<700)return;
  const colors=['#34c759','#67e8f9','#facc15','#a7f3d0','#ffffff'];
  for(let n=0;n<14;n++){
    const particle=document.createElement('i');particle.className='clined-reward-particle';
    const angle=Math.random()*Math.PI*2,distance=45+Math.random()*100;
    particle.style.setProperty('--x',`${Math.cos(angle)*distance}px`);particle.style.setProperty('--y',`${Math.sin(angle)*distance}px`);
    particle.style.setProperty('--r',`${Math.round(Math.random()*540-270)}deg`);particle.style.setProperty('--particle-color',colors[n%colors.length]);
    button.appendChild(particle);setTimeout(()=>particle.remove(),850);
  }
}
function celebrate(){
  const lowMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || Number(navigator.hardwareConcurrency||8)<=4 || Number(navigator.deviceMemory||8)<=4;
  const hitFx=combatFx("hit");
  const layer=document.createElement("div");layer.className="pop-celebration";
  layer.innerHTML=`<div class="pop-burst"><span>✓</span></div><div class="pop-text">Benar!</div>`;
  document.body.appendChild(layer);
  for(let i=0;i<(lowMotion?6:10);i++){
    const p=document.createElement("i");p.className="confetti";
    p.style.setProperty("--x",(Math.random()*180-90)+"px");
    p.style.setProperty("--r",(Math.random()*540-270)+"deg");
    p.style.setProperty("--d",(.25+Math.random()*.3)+"s");
    layer.appendChild(p);
  }
  requestAnimationFrame(()=>layer.classList.add("show"));
  setTimeout(()=>layer.remove(),900);
  if(!hitFx){vibrate([18,35,18]);beep("correct");}
}
function wrongFx(playBeep=true){
  $("quiz")?.classList.add("shake");
  setTimeout(()=>$("quiz")?.classList.remove("shake"),430);
  vibrate(28);if(playBeep)beep("wrong");
}

function initTheme(){
  document.documentElement.classList.toggle("dark",get(KEY.theme,"light")==="dark");
  soundEnabled=get(KEY.sound,true);updateThemeIcon();updateSoundIcon();
}
function updateThemeIcon(){
  const d=document.documentElement.classList.contains("dark");
  const tb=$("themeBtn");
  if(tb){
    const src=d?"assets/icons/duo/sun.svg":"assets/icons/duo/moon.svg";
    tb.innerHTML=`<img class="duo-ico duo-ico-hdr" src="${src}" alt="" width="22" height="22">`;
    tb.setAttribute("aria-label",d?"Mode terang":"Mode gelap");
    tb.title=d?"Mode terang":"Mode gelap";
  }
  const m=document.querySelector('meta[name="theme-color"]');
  if(m)m.setAttribute("content",d?"#0f1513":"#f6f8f6");
}
function updateSoundIcon(){
  const sb=$("soundBtn");
  if(sb){
    const src=soundEnabled?"assets/icons/duo/sound.svg":"assets/icons/duo/sound-muted.svg";
    sb.innerHTML=`<img class="duo-ico duo-ico-hdr" src="${src}" alt="" width="22" height="22">`;
    sb.setAttribute("aria-label",soundEnabled?"Matikan suara":"Aktifkan suara");
    sb.title=soundEnabled?"Suara aktif":"Suara mati";
  }
}
$("themeBtn").onclick=()=>{
  document.documentElement.classList.toggle("dark");
  set(KEY.theme,document.documentElement.classList.contains("dark")?"dark":"light");
  updateThemeIcon();
};
if($("soundBtn"))$("soundBtn").onclick=()=>{
  soundEnabled=!soundEnabled;set(KEY.sound,soundEnabled);updateSoundIcon();
};

function currentBank(){
  const bank=BANKS[selectedBank];
  return Array.isArray(bank?.data)?bank.data:[];
}
function bankName(){return BANKS[selectedBank]?.name||"Bank Soal"}

/* =========================================================
   Automatic competency analysis
   Every question in every bank is classified locally from
   its stem, options, explanation and clinical note.
   ========================================================= */
const ABILITIES=["Physiology","Anatomy","Diagnostics","Histology","Pharmacology","Recall"];
const ABILITY_RULES={
  Physiology:[
    [/\bhomeostasis|fisiologi|mekanisme fisiolog|fungsi normal|regulasi|feedback negatif|feedback positif\b/gi,5],
    [/\bpotensial aksi|depolarisasi|repolarisasi|kontraksi|curah jantung|preload|afterload|ventilasi|perfusi|filtrasi|reabsorpsi|sekresi|osmolaritas\b/gi,4],
    [/\bhormon|endokrin|ovulasi|menstruasi|metabolisme|enzim|asam basa|elektrolit|konduksi jantung|ekg\b/gi,3],
    [/\btekanan darah|denyut jantung|frekuensi napas|saturasi|gfr\b/gi,2]
  ],
  Anatomy:[
    [/\banatomi|struktur|lokasi|letak|hubungan anatomi|topografi|lapisan|kompartemen\b/gi,5],
    [/\botot|tulang|sendi|saraf|arteri|vena|vaskularisasi|innervasi|ligamen|tendon|foramen|kanalis|nervus\b/gi,4],
    [/\borgan|lobus|korteks|medula|papila|pelvis renalis|atrium|ventrikel|bronkus|alveolus|hepar|gaster|usus\b/gi,2]
  ],
  Diagnostics:[
    [/\bdiagnosis|diagnostik|diagnosa|diagnosis banding|ddx|pemeriksaan penunjang|interpretasi|temuan klinis\b/gi,5],
    [/\blaboratorium|lab\b|darah lengkap|hemoglobin|hematokrit|leukosit|trombosit|ferritin|tibc|kreatinin|ureum|urinalisis|bilirubin|transaminase|glukosa\b/gi,4],
    [/\bekg|ekokardiografi|rontgen|x-?ray|ct scan|mri|usg|spirometri|kultur|biopsi|serologi|coombs|retikulosit|apusan darah\b/gi,4],
    [/\bgejala|tanda|anamnesis|pemeriksaan fisik|kasus|pasien|keluhan utama|tatalaksana\b/gi,2]
  ],
  Histology:[
    [/\bhistologi|histopatologi|mikroskop|mikroskopis|jaringan|epitel|epithelium|stroma|parenkim|lamina propria\b/gi,6],
    [/\bsel|inti sel|sitoplasma|organel|fibroblas|makrofag|limfosit|neutrofil|osteosit|kondrosit|adiposit|hepatosit|glomerulus\b/gi,4],
    [/\bpewarnaan|h&e|hematoksilin|eosin|imunohistokimia|basofilik|eosinofilik|folikel|kriptus\b/gi,4]
  ],
  Pharmacology:[
    [/\bfarmakologi|farmakodinamik|farmakokinetik|obat|medikasi|antibiotik|antimikroba|analgesik|antihipertensi|antikoagulan|antiplatelet\b/gi,5],
    [/\bdosis|dosis terapi|mekanisme kerja|reseptor|agonis|antagonis|efek samping|kontraindikasi|interaksi obat|toksisitas|metabolisme obat|clearance|half[- ]life\b/gi,5],
    [/\bpenisilin|amoksisilin|metronidazol|ceftri|cipro|warfarin|heparin|aspirin|parasetamol|ibuprofen|insulin|steroid|beta blocker|ace inhibitor|statin\b/gi,4]
  ],
  Recall:[
    [/\bdefinisi|istilah|disebut|dikenal sebagai|nama|manakah yang merupakan|apa yang dimaksud|komponen utama|faktor|golongan\b/gi,2],
    [/\bberapa|berapa persen|berapa hari|berapa jam|nilai normal|normal\b/gi,2],
    [/\bmanakah|yang paling tepat|yang benar|yang paling sesuai|kecuali|tidak benar|tidak tepat|bukan\b/gi,1]
  ]
};

function questionAbilityProfile(q){
  // Setiap soal sudah diaudit dan diberi satu komponen utama di bank.
  // Metadata eksplisit diprioritaskan agar statistik tidak berubah hanya karena
  // kata tertentu muncul di opsi/pembahasan.
  const explicit=String(q?.komponenStatistik||"").trim();
  if(ABILITIES.includes(explicit)){
    return {primary:explicit,weights:{[explicit]:1},scores:{[explicit]:1}};
  }

  // Fallback untuk soal tanpa metadata (mis. hasil import admin): klasifikasi berdasarkan kalimat pertanyaan.
  const api=window.CLINED_ABILITY_CLASSIFIER;
  if(api){
    const r=api.classify(q);
    return {primary:r.primary,weights:{[r.primary]:1},scores:r.scores};
  }
  return {primary:"Recall",weights:{Recall:1},scores:{Recall:1}};
}
function syncAbilityCatalog(){
  const old=get(KEY.abilityMap,{});
  const next={...(old&&typeof old==='object'?old:{})};
  let mapChanged=false;
  for(const [bankId,bankObj] of Object.entries(BANKS||{})){
    (bankObj.data||[]).forEach((q,i)=>{
      const id=qid(bankId,i,q), p=questionAbilityProfile(q);
      const prev=next[id];
      if(!prev || prev.primary!==p.primary || JSON.stringify(prev.weights)!==JSON.stringify(p.weights)){
        next[id]={bank:bankId,no:q.no||i+1,primary:p.primary,weights:p.weights};
        mapChanged=true;
      }
    });
  }
  if(mapChanged) set(KEY.abilityMap,next);
  // Migrasikan statistik lama ke komponen audit terbaru supaya histori
  // yang sudah pernah dikerjakan ikut masuk ke komponen yang benar.
  const qstats=get(KEY.qstats,{});
  let changed=false;
  for(const [bankId,bankObj] of Object.entries(BANKS||{})){
    (bankObj.data||[]).forEach((q,i)=>{
      const id=qid(bankId,i,q);
      if(qstats[id]){
        const p=questionAbilityProfile(q);
        if(qstats[id].primary!==p.primary || JSON.stringify(qstats[id].weights)!==JSON.stringify(p.weights)){
          qstats[id].primary=p.primary;
          qstats[id].weights=p.weights;
          changed=true;
        }
      }
    });
  }
  if(changed) set(KEY.qstats,qstats);
}

function recordQuestionPerformance(q,correct){
  if(!q || q.jawabanBenar==null || q.incomplete) return;
  const all=get(KEY.qstats,{});
  const id=q.id||qid(q.bank||selectedBank,q.no||0,q);
  const p=questionAbilityProfile(q);
  const prev=all[id]||{attempts:0,correct:0,wrong:0};
  prev.attempts=Number(prev.attempts||0)+1;
  if(correct) prev.correct=Number(prev.correct||0)+1;
  else prev.wrong=Number(prev.wrong||0)+1;
  prev.lastAnswered=new Date().toISOString(); prev.bank=q.bank||selectedBank; prev.no=q.no;
  prev.primary=p.primary; prev.weights=p.weights;
  all[id]=prev; set(KEY.qstats,all);
  scheduleAchievementCheck(false);
}

function abilityEvidence(){
  const qstats=get(KEY.qstats,{}), wrongList=get(KEY.wrong,[]), abilityMap=get(KEY.abilityMap,{})||{};
  const wrongById={};
  (Array.isArray(wrongList)?wrongList:[]).forEach(w=>wrongById[w.id]=Number(w.wrong||0));
  const evidence={}; ABILITIES.forEach(a=>evidence[a]={attempts:0,correct:0,wrong:0,questions:0});
  for(const [id,st] of Object.entries(qstats||{})){
    const attempts=Number(st.attempts||0); if(!attempts) continue;
    const profile=st.weights||abilityMap[id]?.weights||{Recall:1};
    const correct=Number(st.correct||0), wrong=Number(st.wrong||Math.max(0,attempts-correct));
    for(const ability of Object.keys(profile)){
      const w=Number(profile[ability])||0;
      evidence[ability].attempts+=attempts*w;
      evidence[ability].correct+=correct*w;
      evidence[ability].wrong+=wrong*w;
      evidence[ability].questions+=w;
    }
  }
  for(const [id,wrongCount] of Object.entries(wrongById)){
    if(qstats[id]) continue;
    const profile=abilityMap[id]?.weights; if(!profile) continue;
    for(const ability of Object.keys(profile)){
      const w=Number(profile[ability])||0;
      evidence[ability].attempts+=wrongCount*w;
      evidence[ability].wrong+=wrongCount*w;
      evidence[ability].questions+=w;
    }
  }
  return evidence;
}
function renderBanks(){
  const host=$('bankChoices'); if(!host)return;
  const sorted=sortBlockBankEntries('SSP', Object.entries(BANKS||{}).filter(([id,b])=>blockForBank(id)==='SSP' && Number(b.count||b.data?.length||0)>0));
  const isAdmin=isAdminBankReorderAllowed() && sorted.length>=2;
  const isReordering=isAdmin && adminBankReorder.block==='SSP';
  const displayEntries=isReordering ? applyDraftReorderEntries('SSP', sorted) : sorted;
  const adminBar=isAdmin ? (isReordering
    ? `<div class="bank-reorder-bar"><span class="bank-reorder-hint">Seret <b>⠿</b> atau klik <b>▲▼</b>, lalu simpan untuk semua user</span><div class="bank-reorder-btns"><button type="button" class="bank-reorder-save" data-admin-reorder-save ${adminBankReorder.saving?'disabled':''}>${adminBankReorder.saving?'Menyimpan…':'💾 Simpan Urutan'}</button><button type="button" class="bank-reorder-reset" data-admin-reorder-reset ${adminBankReorder.saving?'disabled':''}>↺ Reset</button><button type="button" class="bank-reorder-cancel" data-admin-reorder-cancel ${adminBankReorder.saving?'disabled':''}>Batal</button></div></div>`
    : `<div class="bank-reorder-head-only"><button type="button" class="bank-reorder-toggle" data-admin-reorder-start>↕️ Atur Urutan</button></div>`
  ) : '';
  host.innerHTML=`${adminBar}<div class="bank-picker ${isReordering?'is-reordering':''}" role="group" aria-label="Pilih bank soal">${displayEntries.map(([id,b], idx)=>{
    const desc=`${b.count||b.data?.length||0} soal`;
    const isDone=Boolean(getBankBest(id));
    if(isReordering){
      return `<div class="clinical-bank-row is-reorder-row" draggable="true" data-reorder-bank-id="${esc(id)}"><span class="bank-drag-handle" aria-hidden="true" title="Seret untuk memindahkan">⠿</span><div class="bank-choice block-bank-choice is-reorder-card ${isDone?'is-done':''}"><span class="bank-name">${esc(b.name)}</span><span class="bank-desc">${esc(desc)}</span></div><div class="bank-move-controls"><button type="button" class="bank-move-btn" data-reorder-id="${esc(id)}" data-reorder-move="-1" ${idx===0?'disabled':''} aria-label="Naikkan urutan" title="Naikkan">▲</button><button type="button" class="bank-move-btn" data-reorder-id="${esc(id)}" data-reorder-move="1" ${idx===displayEntries.length-1?'disabled':''} aria-label="Turunkan urutan" title="Turunkan">▼</button></div></div>`;
    }
    return `<button type="button" class="bank-choice block-bank-choice ${id===selectedBank?"selected":""} ${isDone?"is-done":""}" data-bank="${esc(id)}" data-reorder-bank-id="${esc(id)}" aria-pressed="${id===selectedBank}"><span class="bank-name">${esc(b.name)}</span><span class="bank-desc">${esc(desc)}</span><i>${id===selectedBank?"✓":""}</i></button>`;
  }).join("")}</div>`;
  $('bankNote').textContent="";
  if(isReordering){
    wireAdminBankReorder(host, 'SSP', renderBanks);
  }else{
    host.querySelectorAll('.bank-choice').forEach(b=>b.onclick=()=>{selectedBank=b.dataset.bank;selectedCount=10;renderBanks();renderCounts();});
    if(isAdmin) wireAdminBankReorder(host, 'SSP', renderBanks);
  }
}
function renderCounts(){
  const bank=currentBank(), max=bank.length || Number(BANKS[selectedBank]?.count||0);
  const choices=[10,20,50,100].filter(n=>n<=max);
  if(max>0)choices.push('all');
  if(selectedCount!==max && !choices.includes(selectedCount))selectedCount=choices[0]||max;
  $('countChoices').innerHTML=choices.map(n=>{const val=n==='all'?max:n;return `<button class="choice ${selectedCount===val?"selected":""}" data-n="${val}">${n==='all'?"Semua":n}<small>${n==='all'?` (${max})`:"soal"}</small></button>`}).join('');
  document.querySelectorAll('#countChoices .choice').forEach(b=>b.onclick=()=>{selectedCount=+b.dataset.n;renderCounts();});
  const books=get(KEY.book,[]),hist=get(KEY.hist,[]);
  if($('totalStat'))$('totalStat').textContent=max;
  if($('bookmarkStat'))$('bookmarkStat').textContent=books.length;
  if($('historyStat'))$('historyStat').textContent=hist.length;
  if($('bestStat'))$('bestStat').textContent=hist.length?Math.max(...hist.map(x=>x.pct))+"%":"0%";
  renderBanks();renderResume();
}
function optionExplanation(q,index){
  if(Array.isArray(q?.pembahasanPilihan) && q.pembahasanPilihan[index]) return String(q.pembahasanPilihan[index]).trim();
  if(q?.pembahasan_klinis && typeof q.pembahasan_klinis==='object'){
    const key=String.fromCharCode(65+index);
    if(q.pembahasan_klinis[key]) return String(q.pembahasan_klinis[key]).trim();
  }
  return "";
}
function coreExplanation(q){
  const direct=String(q?.pembahasan||"").trim();
  if(direct && !/^[A-E]\.\s*/.test(direct)) return direct;
  const idx=Number(q?.jawabanBenar);
  const fromOptions=Number.isInteger(idx)?optionExplanation(q,idx):"";
  return fromOptions || direct;
}

function attachQuestionMateriMeta(target, raw, bankId){
  const merged = window.CLINED_KEDKEL_2026_MATERI?.forQuestion?.({ ...raw, bank: bankId || raw?.bank || target?.bank });
  if(merged){
    target.materiNo=merged.materiNo;
    target.materi=merged.materi;
    target.materiTitle=merged.materiTitle;
    target.materiDosen=merged.materiDosen;
    target.materiPptName=merged.materiPptName;
    target.materiPptUrl=merged.materiPptUrl;
    target.materiFolderUrl=merged.materiFolderUrl;
    target.materiFiles=merged.materiFiles;
  }else if(raw?.materiPptUrl){
    target.materiNo=raw.materiNo||null;
    target.materi=raw.materi||raw.materiTitle||'';
    target.materiTitle=raw.materiTitle||raw.materi||'';
    target.materiDosen=raw.materiDosen||'';
    target.materiPptName=raw.materiPptName||'';
    target.materiPptUrl=raw.materiPptUrl;
    target.materiFolderUrl=raw.materiFolderUrl||'';
    target.materiFiles=Array.isArray(raw.materiFiles)?raw.materiFiles:[];
  }
  return target;
}

function buildQuiz(count){
  const bank=currentBank();
  return shuffle(bank).slice(0,count).map((q)=>{
    const originalIndex=bank.indexOf(q);
    const id=qid(selectedBank,originalIndex,q);
    const order=shuffle(q.opsi.map((_,i)=>i));
    const correct=q.jawabanBenar==null?null:order.indexOf(q.jawabanBenar);
    return attachQuestionMateriMeta({
      id, bank:selectedBank, source:q.source||bankName(), no:q.no||originalIndex+1,
      source_id:q.source_id,
      origIndex:originalIndex, order,
      soal:q.soal, opsi:order.map(i=>q.opsi[i]), jawabanBenar:correct,
      pembahasan:coreExplanation(q),
      pembahasanPilihan:order.map(i=>optionExplanation(q,i)||"Belum ada pembahasan khusus untuk opsi ini."),
      catatanKlinis:q.catatanKlinis||"", incomplete:!!q.incomplete,
      abilityProfile:questionAbilityProfile(q)
    }, q, selectedBank);
  });
}

function getBankSessionMap(){
  const m=get(KEY.bankSessions,{});
  return m && typeof m==='object' && !Array.isArray(m) ? m : {};
}
function bankDoneTimestamp(bankId){
  if(!bankId)return 0;
  const best=getBankBest(bankId);
  return Date.parse(best?.lastAt||'')||Number(best?.at)||0;
}
function getBankSession(bankId){
  if(!bankId)return null;
  const s=getBankSessionMap()[bankId];
  const doneMs=bankDoneTimestamp(bankId);
  if(s && !s.deleted && Array.isArray(s.items) && s.items.length){
    const sUpd=Math.max(Number(s.updated)||0,Date.parse(s.savedAt||'')||0);
    const sStart=Number(s.startedAt)||0;
    if(doneMs>0 && !(sStart>0 ? sStart>doneMs : sUpd>doneMs)) return null;
    return s;
  }
  const legacy=get(KEY.session,null);
  if(legacy && !legacy.deleted && !legacy.isCustom && legacy.selectedBank===bankId && Array.isArray(legacy.quiz) && legacy.quiz.length){
    const lUpd=Math.max(Number(legacy.updated)||0,Date.parse(legacy.savedAt||'')||0);
    const lStart=Number(legacy.startedAt)||0;
    if(doneMs>0 && !(lStart>0 ? lStart>doneMs : lUpd>doneMs)) return null;
    return {
      bankId, bankName:BANKS[bankId]?.name||bankId,
      pos:legacy.pos||0, score:legacy.score||0,
      doneCount:legacy.quiz.filter(q=>q?.selectedAnswer!=null).length,
      total:legacy.quiz.length, legacyOnly:true
    };
  }
  return null;
}
function clearBankSession(bankId, explicitAt=0, explicitSid=''){
  if(!bankId)return;
  const m={...getBankSessionMap()};
  const prev=m[bankId];
  if(explicitAt>0 || (prev && !prev.deleted)){
    const prevMs=Math.max(Number(prev?.updated)||0,Date.parse(prev?.savedAt||'')||0);
    const ts=Math.max(Date.now(),Number(explicitAt)||0,prevMs+1);
    const sid=explicitSid||prev?.sessionId||'';
    m[bankId]={
      deleted:true,
      bankId,
      updated:ts,
      savedAt:new Date(ts).toISOString(),
      ...(sid?{sessionId:sid}:{})
    };
    set(KEY.bankSessions,m);
  }
}
function getBankBestMap(){
  const raw=get(KEY.bankBest,{});
  const map=(raw && typeof raw==='object' && !Array.isArray(raw))?{...raw}:{};
  const hist=get(KEY.hist,[]);
  if(Array.isArray(hist)){
    for(const h of hist){
      const id=h?.bank;
      if(!id)continue;
      const pct=Number(h.pct);
      if(!Number.isFinite(pct))continue;
      const prev=map[id];
      if(!prev || pct>(Number(prev.bestPct)||0)){
        map[id]={
          bestPct:pct,
          bestScore:Number(h.score)||0,
          bestTotal:Number(h.validTotal||h.total)||0,
          attempts:Math.max(1,Number(prev?.attempts)||1),
          lastAt:h.date||prev?.lastAt||''
        };
      }
    }
  }
  return map;
}
function getBankBest(bankId){
  return bankId ? (getBankBestMap()[bankId] || null) : null;
}
function recordBankBest(bankId, pct, sc, total, atIso=''){
  if(!bankId)return;
  const raw=get(KEY.bankBest,{});
  const map=(raw && typeof raw==='object' && !Array.isArray(raw))?{...raw}:{};
  const prev=map[bankId]||getBankBest(bankId);
  const nextBest=(!prev || pct>=Number(prev.bestPct||0));
  map[bankId]={
    bestPct:nextBest?pct:Number(prev.bestPct||0),
    bestScore:nextBest?sc:Number(prev.bestScore||0),
    bestTotal:nextBest?total:Number(prev.bestTotal||0),
    lastPct:pct,
    attempts:(Number(prev?.attempts)||0)+1,
    lastAt:atIso||new Date().toISOString()
  };
  set(KEY.bankBest,map);
}
function bankProgressMetaHTML(bankId, bankTotal){
  const sess=getBankSession(bankId);
  const best=getBankBest(bankId);
  const parts=[];
  if(sess){
    const total=Math.max(1,Number(sess.total||bankTotal||1));
    const done=Math.min(total,Math.max(0,Number(sess.doneCount||0)));
    const pct=Math.round((done/total)*100);
    parts.push(`<span class="bank-prog-badge">⏳ ${done}/${total} dijawab</span>`);
    parts.push(`<span class="bank-prog-track" aria-hidden="true"><i style="width:${pct}%"></i></span>`);
  }
  if(best){
    const bp=Math.round(Number(best.bestPct)||0);
    const tier=bp>=75?'good':bp>=55?'mid':'low';
    parts.push(`<span class="bank-best-badge ${tier}">🏆 Tertinggi: ${bp}%</span>`);
  }
  return parts.length?`<span class="bank-progress-meta">${parts.join('')}</span>`:'';
}
async function resumeBankSession(bankId){
  const sess=getBankSession(bankId);
  if(!sess){showToast('Sesi belum tersedia.',true);return;}
  if(sess.legacyOnly){$("resumeBtn")?.click();return;}
  try{
    await loadServerBanks();
    if(!BANKS[bankId]) throw Error('Bank soal tidak ditemukan.');
    await ensureServerBankLoaded(bankId);
  }catch(e){showToast(e.message||'Bank soal gagal dimuat.',true);return;}
  const bank=BANKS[bankId]?.data||[];
  const byId=new Map();
  bank.forEach((q,idx)=>byId.set(qid(bankId,idx,q),{q,idx}));
  const built=sess.items.map(it=>{
    let entry=byId.get(it.id);
    if(!entry && Number.isInteger(it.i) && bank[it.i]) entry={q:bank[it.i],idx:it.i};
    if(!entry)return null;
    const raw=entry.q;
    const order=Array.isArray(it.o)&&it.o.length===raw.opsi.length?it.o:raw.opsi.map((_,k)=>k);
    const correct=raw.jawabanBenar==null?null:order.indexOf(raw.jawabanBenar);
    const prevBank=selectedBank;
    selectedBank=bankId;
    const item=attachQuestionMateriMeta({
      id:qid(bankId,entry.idx,raw), bank:bankId, source:raw.source||BANKS[bankId]?.name||bankId,
      no:raw.no||entry.idx+1, source_id:raw.source_id, origIndex:entry.idx, order,
      soal:raw.soal, opsi:order.map(k=>raw.opsi[k]), jawabanBenar:correct,
      pembahasan:coreExplanation(raw),
      pembahasanPilihan:order.map(k=>optionExplanation(raw,k)||"Belum ada pembahasan khusus untuk opsi ini."),
      catatanKlinis:raw.catatanKlinis||"", incomplete:!!raw.incomplete,
      abilityProfile:questionAbilityProfile(raw),
      selectedAnswer:it.a==null?null:Number(it.a)
    }, raw, bankId);
    selectedBank=prevBank;
    return item;
  }).filter(Boolean);
  if(!built.length){clearBankSession(bankId);showToast('Soal sesi sebelumnya tidak ditemukan.',true);return;}
  window.__clinedCustomQuiz=false;
  window.__clinedFinishing=false;
  quizSessionId=String(sess.sessionId||`bank:${bankId}:${sess.savedAt||''}`);
  quizStartedAt=Number(sess.startedAt)||Number(sess.updated)||Date.parse(sess.savedAt||'')||Date.now();
  quiz=built;selectedBank=bankId;selectedCount=quiz.length;
  pos=Math.max(0,Math.min(quiz.length-1,Number(sess.pos)||0));
  score=Number(sess.score)||0;streak=Number(sess.streak)||0;
  sessionXP=Number(sess.sessionXP||0);
  playerHP=Number.isFinite(Number(sess.playerHP))?Math.max(0,Math.min(100,Number(sess.playerHP))):100;
  enemyHP=Number.isFinite(Number(sess.enemyHP))?Math.max(0,Math.min(100,Number(sess.enemyHP))):100;
  wrongCombo=Number(sess.wrongCombo||0);
  selectedAnswer=quiz[pos].selectedAnswer??null;
  answered=selectedAnswer!==null;
  quizMode=sess.quizMode||"study";
  timerDuration=Number(sess.timerDuration||0);
  timerSeconds=Number.isFinite(sess.timerSeconds)?sess.timerSeconds:timerDuration;
  timerDeadline=timerDuration?Date.now()+timerSeconds*1000:0;
  flagged=new Set(sess.flagged||[]);
  setLastWorkedBlock(blockForBank(selectedBank));
  renderDashboardBlockOptions();
  show("quiz");renderQuestion(true);startTimer();
}

let quizSessionId='';
let quizStartedAt=0;
function newQuizSessionId(){
  try{if(typeof crypto!=='undefined'&&crypto.randomUUID)return crypto.randomUUID();}catch{}
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2,10)}`;
}
function nextQuizStartMs(bankId){
  const prevBank=bankId?getBankSessionMap()[bankId]:null;
  const prevQuiz=get(KEY.session,null);
  const doneMs=bankId?bankDoneTimestamp(bankId):0;
  const anchor=Math.max(
    doneMs,
    Number(prevBank?.updated)||Date.parse(prevBank?.savedAt||'')||0,
    Number(prevQuiz?.updated)||Date.parse(prevQuiz?.savedAt||'')||0
  );
  return Math.max(Date.now(),anchor+1);
}

function saveSession(){
  if(window.__clinedFinishing || !quiz.length || !$("quiz")?.classList.contains("active"))return;
  if(!quizSessionId) quizSessionId=newQuizSessionId();
  if(!quizStartedAt) quizStartedAt=nextQuizStartMs(window.__clinedCustomQuiz?'':selectedBank);
  if(timerDuration && timerDeadline){
    timerSeconds=Math.max(0,Math.ceil((timerDeadline-Date.now())/1000));
  }
  const prevMap=getBankSessionMap();
  const prevBankMs=selectedBank?(Math.max(Number(prevMap[selectedBank]?.updated)||0,Date.parse(prevMap[selectedBank]?.savedAt||'')||0)):0;
  const prevQuiz=get(KEY.session,null);
  const prevQuizMs=Math.max(Number(prevQuiz?.updated)||0,Date.parse(prevQuiz?.savedAt||'')||0);
  const updated=Math.max(Date.now(),Number(quizStartedAt)||0,prevBankMs+1,prevQuizMs+1);
  const savedAt=new Date(updated).toISOString();
  const doneCount=quiz.filter(q=>q.selectedAnswer!=null).length;
  const isBankBacked=!window.__clinedCustomQuiz && selectedBank && BANKS[selectedBank];
  if(isBankBacked){
    const bankArr=BANKS[selectedBank]?.data||[];
    const items=quiz.map(q=>({
      i:Number.isInteger(q.origIndex)?q.origIndex:bankArr.findIndex((raw,idx)=>qid(selectedBank,idx,raw)===q.id),
      id:q.id,
      o:Array.isArray(q.order)?q.order:q.opsi.map((_,k)=>k),
      a:q.selectedAnswer??null
    }));
    const entries=Object.entries(prevMap).filter(([k])=>k!==selectedBank).slice(-24);
    entries.push([selectedBank,{
      sessionId:quizSessionId,
      startedAt:quizStartedAt,
      updated,
      bankId:selectedBank, bankName:bankName(),
      pos, score, streak, sessionXP, playerHP, enemyHP, wrongCombo,
      quizMode, timerSeconds, timerDuration,
      flagged:[...flagged],
      total:quiz.length,
      doneCount,
      items, savedAt
    }]);
    set(KEY.bankSessions,Object.fromEntries(entries));
    set(KEY.session,{
      sessionId:quizSessionId,
      startedAt:quizStartedAt,
      updated,
      compact:true,selectedBank,bankName:bankName(),
      pos,score,doneCount,selectedCount,total:quiz.length,
      isCustom:false,savedAt
    });
  }else{
    set(KEY.session,{
      sessionId:quizSessionId,
      startedAt:quizStartedAt,
      updated,
      doneCount,
      quiz,pos,score,selectedCount,selectedBank,streak,sessionXP,playerHP,enemyHP,wrongCombo,
      answered,selectedAnswer,quizMode,timerSeconds,timerDuration,timerDeadline,
      isCustom:!!window.__clinedCustomQuiz,
      flagged:[...flagged],savedAt
    });
  }
  renderResume();
}
function clearSession(explicitAt=0, explicitSid=''){
  stopTimer();
  const prev=get(KEY.session,null);
  if(explicitAt>0 || (prev && !prev.deleted)){
    const prevMs=Math.max(Number(prev?.updated)||0,Date.parse(prev?.savedAt||'')||0);
    const ts=Math.max(Date.now(),Number(explicitAt)||0,prevMs+1);
    const sid=explicitSid||prev?.sessionId||'';
    set(KEY.session,{
      deleted:true,
      updated:ts,
      savedAt:new Date(ts).toISOString(),
      ...(sid?{sessionId:sid}:{})
    });
  }
  renderResume();
}
function renderResume(){
  const s=get(KEY.session,null);
  if(!s||s.deleted){$("resumeCard").hidden=true;return}
  if(s.compact && s.selectedBank && !getBankSession(s.selectedBank)){$("resumeCard").hidden=true;return}
  const total=s.compact?Number(s.total||0):(s.quiz?.length||0);
  if(!total){$("resumeCard").hidden=true;return}
  $("resumeCard").hidden=false;
  $("resumeText").textContent=`${BANKS[s.selectedBank||"utama"]?.name||s.bankName||"Kuis"} • Soal ${Math.min((s.pos||0)+1,total)} dari ${total} • ${s.score||0} benar`;
}
$("resumeBtn").onclick=()=>{
  const s=get(KEY.session,null);if(!s||s.deleted)return;
  if(s.compact && s.selectedBank){
    if(typeof resumeBankSession==="function"){resumeBankSession(s.selectedBank);return;}
  }
  if(!Array.isArray(s.quiz)||!s.quiz.length)return;
  window.__clinedCustomQuiz=!!s.isCustom;
  window.__clinedFinishing=false;
  quizSessionId=String(s.sessionId||`legacy:${s.selectedBank||''}:${s.savedAt||''}`);
  quizStartedAt=Number(s.startedAt)||Number(s.updated)||Date.parse(s.savedAt||'')||Date.now();
  quiz=s.quiz;pos=s.pos||0;score=s.score||0;selectedCount=s.selectedCount||quiz.length;
  selectedBank=(s.selectedBank&&BANKS[s.selectedBank])?s.selectedBank:(s.quiz?.[0]?.bank&&BANKS[s.quiz[0].bank])?s.quiz[0].bank:(Object.keys(BANKS)[0]||"utama");streak=s.streak||0;sessionXP=Number(s.sessionXP||0);playerHP=Number.isFinite(Number(s.playerHP))?Math.max(0,Math.min(100,Number(s.playerHP))):100;enemyHP=Number.isFinite(Number(s.enemyHP))?Math.max(0,Math.min(100,Number(s.enemyHP))):100;wrongCombo=Number(s.wrongCombo||0);answered=!!s.answered;selectedAnswer=s.selectedAnswer??null;
  setLastWorkedBlock(blockForBank(selectedBank));
  renderDashboardBlockOptions();
  quizMode=s.quizMode||"study";
  timerDuration=Number(s.timerDuration||0);
  timerSeconds=Number.isFinite(s.timerSeconds)?s.timerSeconds:timerDuration;
  timerDeadline=Number(s.timerDeadline||0);
  if(timerDuration && !timerDeadline) timerDeadline=Date.now()+timerSeconds*1000;
  flagged=new Set(s.flagged||[]);
  show("quiz");renderQuestion(true);startTimer();
};
$("discardResumeBtn").onclick=async()=>{
  if(await clinedConfirm({title:"Hapus kuis tersimpan?",lines:["Progres kuis yang belum selesai akan dihapus dan tidak bisa dilanjutkan."],ok:"Hapus",cancel:"Batal",tone:"danger"})){
    const s=get(KEY.session,null);
    if(s?.selectedBank) clearBankSession(s.selectedBank);
    clearSession();
    renderAllVisibleBankUI();
  }
};


function blockUiKey(block){return String(block||'').toLowerCase().replace(/[^a-z0-9]+(.)/g,(_,c)=>String(c).toUpperCase());}
function renderUniversalBlockControls(block,pageId){
  const page=document.getElementById(pageId); if(!page)return;
  const normalized=String(block||'').toUpperCase();
  let key=blockUiKey(block);
  // SSP already has its own legacy control IDs (countChoices/modeChoices/timeChoices).
  // Reuse those controls instead of creating a second universal control card.
  if(normalized==='SSP' && page.querySelector('#countChoices') && page.querySelector('#modeChoices') && page.querySelector('#timeChoices')) key='';
  let material=page.querySelector('[data-universal-material]')||page.querySelector('.materi-section');
  if(!material){material=document.createElement('div');material.dataset.universalMaterial='1';material.className='materi-section';material.innerHTML='<span class="materi-button" aria-hidden="true">MATERI</span>';page.insertBefore(material,page.firstElementChild?.nextElementSibling||page.firstChild);}
  let mount=page.querySelector('[data-universal-block-controls]');
  const existingControls=key==='' ? true : (page.querySelector('#'+key+'CountChoices')&&page.querySelector('#'+key+'ModeChoices')&&page.querySelector('#'+key+'TimeChoices'));
  if(!mount&&!existingControls){
    mount=document.createElement('div'); mount.dataset.universalBlockControls='1'; mount.className='card nested-card';
    mount.innerHTML=`<div class="section-title">Jumlah soal</div><div class="choice-grid" id="${key}CountChoices"></div><div class="section-title sub-title">Mode</div><div class="choice-grid mode-grid" id="${key}ModeChoices"></div><div class="section-title sub-title">Batas waktu</div><div class="choice-grid mode-grid" id="${key}TimeChoices"></div><button class="primary block-disabled-start" type="button" disabled>Mulai Kuis</button><div class="block-empty-note">Bank soal akan muncul di sini setelah dimasukkan.</div>`;
    page.appendChild(mount);
  }
  // The same renderer is used by every UAB block, regardless of whether the page originally had controls.
  renderAvailableBlockControls(key,block,pageId);
}
function renderBlockMateri(blockName,pageId){
  const block=String(blockName||'').toUpperCase();
  const host=document.querySelector(`#${pageId} [data-materi-section="${blockName}"]`)||document.querySelector(`#${pageId} [data-universal-material]`)||document.querySelector(`#${pageId} .materi-section`); if(!host)return;
  const fallback=CLINED_MATERIAL_URLS[block]||'';
  const paint=(url,youtubeUrl)=>{host.innerHTML=`<div class="external-material-grid">${url?`<a class="materi-button" href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="Buka MATERI PPT">MATERI PPT</a>`:''}${youtubeUrl?`<a class="materi-button" href="${esc(youtubeUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Buka NINJA NERD">NINJA NERD</a>`:''}</div>`;};
  paint(fallback,'');
  Promise.all([fetch('/api/materials',{credentials:'same-origin'}),fetch('/api/youtube',{credentials:'same-origin'})]).then(async([mr,yr])=>{const [md,yd]=await Promise.all([mr.ok?mr.json():{},yr.ok?yr.json():{}]);const m=(md.materials||[]).find(x=>String(x.block).toUpperCase()===block);const y=(yd.links||[]).find(x=>String(x.block).toUpperCase()===block);paint(m&&m.url?m.url:fallback,y&&y.url?y.url:'');}).catch(()=>paint(fallback,''));
}
function renderEmptyBlockControls(key,blockOverride){
  const block=blockOverride?String(blockOverride).toUpperCase():String(key||'').toUpperCase();
  const countBox=$(key+"CountChoices"), modeBox=$(key+"ModeChoices"), timeBox=$(key+"TimeChoices");
  const page=document.querySelector(`[data-block-key="${key}"]`)||document.querySelector(`[data-block-key="${block}"]`);
  if(!countBox||!modeBox||!timeBox)return;
  const entries=sortBlockBankEntries(block, Object.entries(BANKS||{}).filter(([id,b])=>blockForBank(id)===block && Number(b.count||b.data?.length||0)>0));
  const startBtn=page?.querySelector('.block-disabled-start');
  const note=page?.querySelector('.block-empty-note');
  const inline=page?.querySelector('.empty-bank-inline');
  if(!entries.length){
    const counts=[10,20,50,100];
    countBox.innerHTML=counts.map(n=>`<button type="button" class="choice disabled-choice" disabled>${n}<small> soal</small></button>`).join("");
    const modes=[["📖Belajar","Pembahasan langsung setelah menjawab"],["📝Ujian","Pembahasan dibuka setelah selesai"]];
    modeBox.innerHTML=modes.map(([title,desc])=>`<button type="button" class="choice mode-choice disabled-choice" disabled><b>${title}</b><small>${desc}</small></button>`).join("");
    const times=[["Tanpa batas",0],["30 menit",1800],["60 menit",3600],["90 menit",5400]];
    timeBox.innerHTML=times.map(([label])=>`<button type="button" class="choice time-choice disabled-choice" disabled>${label}</button>`).join("");
    if(startBtn){startBtn.disabled=true;startBtn.textContent='Mulai Kuis';}
    if(note)note.textContent='Bank soal akan muncul setelah ditambahkan.';
    if(inline){inline.classList.remove('has-bank-picker');inline.innerHTML='<span class="empty-bank-icon">🩺</span><div><b>Bank soal belum tersedia</b><small>Bank soal akan aktif otomatis saat ditambahkan.</small></div>';}
    return;
  }
  if(!entries.some(([id])=>id===selectedBank)) selectedBank=entries[0][0];
  const bank=BANKS[selectedBank], max=Number(bank.count||bank.data?.length||0);
  const choices=[10,20,50,100].filter(n=>n<=max); if(max>0)choices.push(max);
  const unique=[...new Set(choices)]; if(!unique.includes(selectedCount)||selectedCount>max)selectedCount=unique[0]||max;
  const bankRowHTML=(id,b)=>{
    const count=Number(b.count||b.data?.length||0);
    const sess=getBankSession(id);
    const isDone=Boolean(getBankBest(id));
    const meta=bankProgressMetaHTML(id,count);
    const hasBobot=!!window.CLINED_KEDKEL_2026_MATERI?.hasBobotForBank?.(id);
    return `<div class="clinical-bank-row"><button type="button" class="bank-choice block-bank-choice ${id===selectedBank?'selected':''} ${isDone?'is-done':''}" data-block-bank="${esc(id)}" aria-pressed="${id===selectedBank}"><div class="bank-choice-main"><span class="bank-name">${esc(b.name)}</span>${meta}</div><span class="bank-desc">${count} soal</span><i>${id===selectedBank?'✓':''}</i></button><div class="clinical-bank-actions">${sess?`<button type="button" class="clinical-bank-resume" data-resume-bank="${esc(id)}">▶ Lanjutkan</button>`:''}${hasBobot?`<button type="button" class="clinical-bank-bobot" data-bobot-bank="${esc(id)}">📊 Deskripsi Bobot Soal</button>`:''}<button type="button" class="clinical-bank-review" data-review-bank="${esc(id)}">Review Soal</button></div></div>`;
  };
  if(inline){
    inline.classList.add('has-bank-picker');
    inline.innerHTML=`<div class="bank-picker-wrap"><div class="bank-picker-head"><div class="bank-picker-title"><span class="empty-bank-icon">🩺</span><b>${esc(entries.length===1?bank.name:`${entries.length} bank tersedia`)}</b></div></div><small class="bank-picker-label">Pilih bank soal yang ingin dikerjakan:</small><div class="bank-picker" role="group" aria-label="Pilih bank soal">${entries.map(([id,b])=>bankRowHTML(id,b)).join('')}</div></div>`;
  }
  inline?.querySelectorAll('[data-block-bank]').forEach(btn=>btn.onclick=()=>{selectedBank=btn.dataset.blockBank;selectedCount=10;renderEmptyBlockControls(key);});
  inline?.querySelectorAll('[data-resume-bank]').forEach(btn=>btn.onclick=()=>resumeBankSession(btn.dataset.resumeBank));
  inline?.querySelectorAll('[data-bobot-bank]').forEach(btn=>btn.onclick=()=>window.CLINED_KEDKEL_2026_MATERI?.openBobotModal?.(btn.dataset.bobotBank));
  countBox.innerHTML=unique.map(n=>`<button type="button" class="choice ${selectedCount===n?'selected':''}" data-block-count="${n}">${n===max?'Semua':n}<small>${n===max?` (${max})`:' soal'}</small></button>`).join('');
  countBox.querySelectorAll('[data-block-count]').forEach(btn=>btn.onclick=()=>{selectedCount=Number(btn.dataset.blockCount);renderEmptyBlockControls(key);});
  const modes=[["study","📖Belajar","Pembahasan langsung setelah menjawab"],["exam","📝Ujian","Pembahasan dibuka setelah selesai"]];
  modeBox.innerHTML=modes.map(([id,title,desc])=>`<button type="button" class="choice mode-choice ${quizMode===id?'selected':''}" data-block-mode="${id}"><b>${title}</b><small>${desc}</small></button>`).join('');
  modeBox.querySelectorAll('[data-block-mode]').forEach(btn=>btn.onclick=()=>{quizMode=btn.dataset.blockMode;renderEmptyBlockControls(key);});
  const times=[[0,'Tanpa batas'],[1800,'30 menit'],[3600,'60 menit'],[5400,'90 menit']];
  timeBox.innerHTML=times.map(([sec,label])=>`<button type="button" class="choice time-choice ${timerDuration===sec?'selected':''}" data-block-time="${sec}">${label}</button>`).join('');
  timeBox.querySelectorAll('[data-block-time]').forEach(btn=>btn.onclick=()=>{timerDuration=Number(btn.dataset.blockTime);renderEmptyBlockControls(key);});
  if(startBtn){startBtn.disabled=false;startBtn.textContent=`Mulai ${bank.name}`;startBtn.onclick=()=>{timerSeconds=timerDuration;startQuiz();};}
  if(note)note.textContent=`${entries.length} bank aktif · ${max} soal tersedia.`;
}

function renderAvailableBlockControls(key,blockOverride,pageId){
  const block=String(blockOverride||key||'').toUpperCase();
  const page=document.getElementById(pageId)||document.querySelector(`[data-block-key="${key}"]`)||document.querySelector(`[data-block-key="${block}"]`);
  const isLegacySsp=block==='SSP' && page?.querySelector('#countChoices') && page?.querySelector('#modeChoices') && page?.querySelector('#timeChoices');
  const countBox=isLegacySsp?page.querySelector('#countChoices'):$(key+"CountChoices");
  const modeBox=isLegacySsp?page.querySelector('#modeChoices'):$(key+"ModeChoices");
  const timeBox=isLegacySsp?page.querySelector('#timeChoices'):$(key+"TimeChoices");
  if(!countBox||!modeBox||!timeBox)return;
  const entries=sortBlockBankEntries(block, Object.entries(BANKS||{}).filter(([id,b])=>blockForBank(id)===block && Number(b.count||b.data?.length||0)>0));
  const startBtn=page?.querySelector('.block-disabled-start,#startBtn');
  const note=page?.querySelector('.block-empty-note');
  // SSP already has a dedicated Clinical Case Bank picker (#bankChoices).
  // Do not create the universal inline picker as a second copy on SSP.
  const sspBankHost = block==='SSP' ? page?.querySelector('#bankChoices') : null;
  let inline=page?.querySelector('.empty-bank-inline');
  if(block==='SSP' && sspBankHost){
    renderBanks();
    const note=page?.querySelector('#bankNote');
    if(note) note.textContent = entries.length ? `${entries.length} bank aktif · pilih bank di atas.` : 'Bank soal akan muncul setelah ditambahkan.';
  }
  if(!entries.length){
    const counts=[10,20,50,100];
    countBox.innerHTML=counts.map(n=>`<button type="button" class="choice disabled-choice" disabled>${n}<small> soal</small></button>`).join("");
    modeBox.innerHTML=[["study","📖Belajar","Pembahasan langsung setelah menjawab"],["exam","📝Ujian","Pembahasan dibuka setelah selesai"]].map(([id,title,desc])=>`<button type="button" class="choice mode-choice disabled-choice" disabled><b>${title}</b><small>${desc}</small></button>`).join("");
    timeBox.innerHTML=[[0,'Tanpa batas'],[1800,'30 menit'],[3600,'60 menit'],[5400,'90 menit']].map(([sec,label])=>`<button type="button" class="choice time-choice disabled-choice" disabled>${label}</button>`).join("");
    if(startBtn){startBtn.disabled=true;startBtn.textContent='Mulai Kuis';}
    if(note)note.textContent='Bank soal akan muncul setelah ditambahkan.';
    if(inline){inline.classList.remove('has-bank-picker');inline.innerHTML='<span class="empty-bank-icon">🩺</span><div><b>Bank soal belum tersedia</b><small>Bank soal akan aktif otomatis saat ditambahkan.</small></div>';}
    return;
  }
  if(!entries.some(([id])=>id===selectedBank))selectedBank=entries[0][0];
  const bank=BANKS[selectedBank]||entries[0][1],max=Number(bank.count||bank.data?.length||0);
  const counts=[10,20,50,100].filter(n=>n<=max);if(max>0&&!counts.includes(max))counts.push(max);
  if(!selectedCount||selectedCount>max)selectedCount=counts[0]||max;
  if(block!=='SSP'){
    if(!inline){
      inline=document.createElement('div');inline.className='empty-bank-inline';
      const card=page?.querySelector('.bank-card');
      if(card)card.appendChild(inline); else page?.prepend(inline);
    }
    inline.classList.add('has-bank-picker');
    const canAdminReorder=isAdminBankReorderAllowed() && entries.length>=2;
    const isReordering=canAdminReorder && adminBankReorder.block===block;
    const displayEntries=isReordering ? applyDraftReorderEntries(block, entries) : entries;
    const headerTools=canAdminReorder
      ? (isReordering
          ? `<span class="bank-reorder-badge">Mode Atur Urutan</span>`
          : `<button type="button" class="bank-reorder-toggle" data-admin-reorder-start>↕️ Atur Urutan</button>`)
      : '';
    const reorderBar=isReordering
      ? `<div class="bank-reorder-bar"><span class="bank-reorder-hint">Seret <b>⠿</b> atau tekan <b>▲▼</b> lalu simpan — berlaku untuk semua pengguna</span><div class="bank-reorder-btns"><button type="button" class="bank-reorder-save" data-admin-reorder-save ${adminBankReorder.saving?'disabled':''}>${adminBankReorder.saving?'Menyimpan…':'💾 Simpan Urutan'}</button><button type="button" class="bank-reorder-reset" data-admin-reorder-reset ${adminBankReorder.saving?'disabled':''}>↺ Reset</button><button type="button" class="bank-reorder-cancel" data-admin-reorder-cancel ${adminBankReorder.saving?'disabled':''}>Batal</button></div></div>`
      : '';
    inline.innerHTML=`<div class="bank-picker-wrap"><div class="bank-picker-head"><div class="bank-picker-title"><span class="empty-bank-icon">🩺</span><b>Bank soal tersedia</b></div>${headerTools}</div><small class="bank-picker-label">${isReordering?'Pindahkan posisi bank soal sesuai urutan prioritas yang diinginkan:':'Pilih bank soal yang ingin dikerjakan:'}</small>${reorderBar}<div class="bank-picker ${isReordering?'is-reordering':''}" role="group" aria-label="Pilih bank soal">${displayEntries.map(([id,b], idx)=>{
      const count=Number(b.count||b.data?.length||0);
      const sess=getBankSession(id);
      const isDone=Boolean(getBankBest(id));
      const meta=bankProgressMetaHTML(id,count);
      const hasBobot=!!window.CLINED_KEDKEL_2026_MATERI?.hasBobotForBank?.(id);
      if(isReordering){
        return `<div class="clinical-bank-row is-reorder-row" draggable="true" data-reorder-bank-id="${esc(id)}"><span class="bank-drag-handle" aria-hidden="true" title="Seret untuk memindahkan">⠿</span><div class="bank-choice block-bank-choice is-reorder-card ${isDone?'is-done':''}"><div class="bank-choice-main"><span class="bank-name">${esc(b.name)}</span>${meta}</div><span class="bank-desc">${count} soal</span></div><div class="bank-move-controls"><button type="button" class="bank-move-btn" data-reorder-id="${esc(id)}" data-reorder-move="-1" ${idx===0?'disabled':''} aria-label="Naikkan urutan" title="Naikkan">▲</button><button type="button" class="bank-move-btn" data-reorder-id="${esc(id)}" data-reorder-move="1" ${idx===displayEntries.length-1?'disabled':''} aria-label="Turunkan urutan" title="Turunkan">▼</button></div></div>`;
      }
      return `<div class="clinical-bank-row" data-reorder-bank-id="${esc(id)}"><button type="button" class="bank-choice block-bank-choice ${id===selectedBank?'selected':''} ${isDone?'is-done':''}" data-block-bank="${esc(id)}" aria-pressed="${id===selectedBank}"><div class="bank-choice-main"><span class="bank-name">${esc(b.name)}</span>${meta}</div><span class="bank-desc">${count} soal</span><i>${id===selectedBank?'✓':''}</i></button><div class="clinical-bank-actions">${sess?`<button type="button" class="clinical-bank-resume" data-resume-bank="${esc(id)}">▶ Lanjutkan</button>`:''}${hasBobot?`<button type="button" class="clinical-bank-bobot" data-bobot-bank="${esc(id)}">📊 Deskripsi Bobot Soal</button>`:''}<button type="button" class="clinical-bank-review" data-review-bank="${esc(id)}">Review Soal</button></div></div>`;
    }).join('')}</div></div>`;
    if(isReordering){
      wireAdminBankReorder(inline, block, () => renderAvailableBlockControls(key, block, pageId));
    }else{
      if(canAdminReorder) wireAdminBankReorder(inline, block, () => renderAvailableBlockControls(key, block, pageId));
      inline.querySelectorAll('[data-block-bank]').forEach(btn=>btn.onclick=()=>{if(btn.dataset.blockBank!==selectedBank){selectedBank=btn.dataset.blockBank;selectedCount=0;renderAvailableBlockControls(key,block,pageId);}});
      inline.querySelectorAll('[data-resume-bank]').forEach(btn=>btn.onclick=()=>resumeBankSession(btn.dataset.resumeBank));
      inline.querySelectorAll('[data-bobot-bank]').forEach(btn=>btn.onclick=()=>window.CLINED_KEDKEL_2026_MATERI?.openBobotModal?.(btn.dataset.bobotBank));
      inline.querySelectorAll('[data-review-bank]').forEach(btn=>btn.onclick=async()=>{
        const bankId=btn.dataset.reviewBank;
        try{
          await loadServerBanks();
          if(!BANKS[bankId]) throw Error("Bank soal tidak ditemukan.");
          await ensureServerBankLoaded(bankId);
          window.__clinedReviewBankId=bankId;
          window.__clinedStandaloneReview=true;
          renderReview("all");
          show("review");
          window.scrollTo({top:0,behavior:"auto"});
        }catch(e){
          showToast(e.message||"Bank soal gagal dimuat.",true);
        }
      });
    }
  }
  countBox.innerHTML=counts.map(n=>`<button type="button" class="choice ${selectedCount===n?'selected':''}" data-n="${n}">${n===max?'Semua':n}<small>${n===max?` (${max})`:' soal'}</small></button>`).join('');
  countBox.querySelectorAll('.choice').forEach(b=>b.onclick=()=>{selectedCount=Number(b.dataset.n);renderAvailableBlockControls(key,block,pageId);});
  modeBox.innerHTML=[["study","📖Belajar","Pembahasan langsung setelah menjawab"],["exam","📝Ujian","Pembahasan dibuka setelah selesai"]].map(([mode,title,desc])=>`<button type="button" class="choice mode-choice ${quizMode===mode?'selected':''}" data-mode="${mode}"><b>${title}</b><small>${desc}</small></button>`).join('');
  modeBox.querySelectorAll('.mode-choice').forEach(b=>b.onclick=()=>{quizMode=b.dataset.mode;renderAvailableBlockControls(key,block,pageId);});
  timeBox.innerHTML=[[0,'Tanpa batas'],[1800,'30 menit'],[3600,'60 menit'],[5400,'90 menit']].map(([sec,label])=>`<button type="button" class="choice time-choice ${Number(timerDuration||0)===sec?'selected':''}" data-sec="${sec}">${label}</button>`).join('');
  timeBox.querySelectorAll('.time-choice').forEach(b=>b.onclick=()=>{timerDuration=Number(b.dataset.sec);renderAvailableBlockControls(key,block,pageId);});
  if(startBtn){startBtn.disabled=false;startBtn.textContent='Mulai Kuis';startBtn.onclick=()=>{timerSeconds=timerDuration;startQuiz();};}
  if(note)note.textContent=`${entries.length} bank aktif · ${max} soal tersedia.`;
}

function renderModes(){
  const modeBox=$("modeChoices"), timeBox=$("timeChoices");
  if(!modeBox || !timeBox)return;
  const modes=[
    ["study","📖Belajar","Pembahasan langsung setelah menjawab"],
    ["exam","📝Ujian","Pembahasan dibuka setelah selesai"]
  ];
  modeBox.innerHTML=modes.map(([id,title,desc])=>
    `<button type="button" class="choice mode-choice ${quizMode===id?"selected":""}" data-mode="${id}">
      <b>${title}</b><small>${desc}</small>
    </button>`).join("");
  modeBox.querySelectorAll(".mode-choice").forEach(b=>b.onclick=()=>{
    quizMode=b.dataset.mode;
    renderModes();
  });

  const times=[
    [0,"Tanpa batas"],
    [1800,"30 menit"],
    [3600,"60 menit"],
    [5400,"90 menit"]
  ];
  timeBox.innerHTML=times.map(([sec,label])=>
    `<button type="button" class="choice time-choice ${timerDuration===sec?"selected":""}" data-sec="${sec}">${label}</button>`
  ).join("");
  timeBox.querySelectorAll(".time-choice").forEach(b=>b.onclick=()=>{
    timerDuration=Number(b.dataset.sec);
    renderModes();
  });
}
function getTimeSeconds(){
  const el=document.querySelector("#timeChoices .time-choice.selected");
  return el ? Number(el.dataset.sec||0) : Number(timerDuration||0);
}

async function confirmUabAiDisclaimer(){
  const uabBlocks=new Set(['BM1','BM2','HNC','MP1','MP2','MPT','MUSKULOSKELETAL','RESPIRATORY','KARDIOLOGI','HEMATOLOGI','GIT','FORENSIK','GINJAL','ENDOKRINE','REPRODUKSI','SSP','PANCA INDRA','KEDKOM','KEDKEL','MULSIS']);
  const activeModule=String(window.CLINED_ACTIVE_MODULE||'').trim().toUpperCase();
  let activeBlock='';
  try{ activeBlock=String(blockForBank(selectedBank)||'').replace(/^BLOK\s+/i,'').trim().toUpperCase(); }catch{}
  const isUab=activeModule==='UAB'||uabBlocks.has(activeBlock)||String(selectedBank||'').toLowerCase().includes('server-uab');
  if(!isUab)return true;
  return clinedConfirm({
    title:'Baca dulu sebelum mengerjakan soal UAB',
    icon:'⚠️',
    lines:[
      'Sebagian jawaban dan pembahasan di soal UAB dibuat atau dibantu **AI**, jadi masih bisa ada yang keliru.',
      ['Jangan jadikan ini satu-satunya sumber belajar.','Cek ulang ke buku, modul, atau materi dosen.','Kalau ada jawaban yang terasa janggal, ketuk **🚩 Laporkan soal**.'],
      'Siap lanjut mengerjakan?'
    ],
    ok:'Mengerti, mulai',
    cancel:'Kembali'
  });
}
async function startQuiz(){
  window.__clinedCustomQuiz=false;
  window.__clinedFinishing=false;
  if(!(await confirmUabAiDisclaimer()))return;
  try{await loadServerBanks();await ensureServerBankLoaded(selectedBank);}catch{return;}
  if(!selectedCount || !currentBank().length){
    showToast("Bank soal belum tersedia.",true);
    return;
  }
  clearSession();
  clearBankSession(selectedBank);
  quizSessionId=newQuizSessionId();
  quizStartedAt=nextQuizStartMs(selectedBank);
  setLastWorkedBlock(blockForBank(selectedBank));
  renderDashboardBlockOptions();
  quiz=buildQuiz(selectedCount);
  if(!quiz.length){
    showToast("Tidak ada soal yang dapat dimuat dari bank ini.",true);
    return;
  }
  pos=0;score=0;streak=0;sessionXP=0;lastXPGain=0;playerHP=100;enemyHP=100;wrongCombo=0;answered=false;selectedAnswer=null;
  flagged=new Set();sessionStart=Date.now();
  timerDuration=getTimeSeconds();timerSeconds=timerDuration;timerDeadline=timerDuration?Date.now()+timerDuration*1000:0;
  show("quiz");renderQuestion();startTimer();saveSession();
}

function updateFlagUI(){
  const q=quiz[pos]; if(!q)return;
  const on=flagged.has(q.id);
  $("flagBtn").textContent=on?"⚑Ditandai":"⚑Tandai soal";
  $("flagState").textContent=on?"Akan masuk daftar review":"";
}
$("flagBtn").onclick=()=>{
  if(!quiz[pos])return;
  const id=quiz[pos].id;
  if(flagged.has(id))flagged.delete(id);else flagged.add(id);
  updateFlagUI();saveSession();
};
$("reportQBtn").onclick=()=>{
  const q=quiz[pos]; if(!q)return;
  const L="ABCDE";
  const opsi=(q.opsi||[]).map((o,i)=>`${L[i]}. ${o}`).join("\n");
  const kunci=q.jawabanBenar==null?"(belum ada)":`${L[q.jawabanBenar]}`;
  const text=`[Laporan soal CLINED]\nBank: ${bankName()}\nNo. soal: ${q.no}\nID soal: ${q.id}\nSoal: ${q.soal}\n${opsi}\nKunci di aplikasi: ${kunci}\nMasalah: (tulis: kunci salah / ambigu / typo / lainnya)`;
  window.clinedReportQuestion({id:q.id,source:"bank",bank:bankName(),soal:q.soal,text});
};
$("startBtn").onclick=startQuiz;
$("againBtn").onclick=startQuiz;

function medicalSystem(q){
  const text=String((q&&q.soal)||'').toLowerCase();
  if(/jantung|koroner|aritmia|ekg|miokard|gagal jantung/.test(text)) return 'KARDIOVASKULAR';
  if(/paru|asma|copd|pneumonia|tb |tuberkulosis|sesak|spirometri/.test(text)) return 'RESPIRASI';
  if(/otak|stroke|kejang|epilepsi|afasia|saraf|neurolog/.test(text)) return 'NEUROLOGI';
  if(/ginjal|urin|nefro|glomerul|kreatinin/.test(text)) return 'NEFROLOGI';
  if(/lambung|usus|hepar|hati|gaster|diare|abdomen/.test(text)) return 'GASTROHEPATO';
  if(/kulit|dermat|tinea|molluscum/.test(text)) return 'DERMATOLOGI';
  if(/mata|oftalm|retina|glaukoma|katarak/.test(text)) return 'MATA';
  if(/telinga|hidung|laring|tonsil|t h t|tht/.test(text)) return 'THT';
  if(/psikiatri|depresi|cemas|skizofrenia|obat psiki/.test(text)) return 'PSIKIATRI';
  if(/anak|neonatus|bayi|pediatri/.test(text)) return 'PEDIATRI';
  return 'KASUS KLINIS';
}
function renderMedicalBattle(q){
  const hud=document.getElementById('medicalBattle'); if(!hud)return;
  const system=medicalSystem(q);
  const eh=Math.max(0,Math.min(100,Math.round(enemyHP)));
  hud.innerHTML=`<div class="clinical-battle-head"><span>🧑‍⚕️ CLINICAL CASE</span><b>${esc(system)}</b></div>
    <div class="case-target"><span class="case-pulse">●</span><div><b>Patient Case</b><small>Gunakan reasoning klinis untuk menaklukkan kasus</small></div><strong>${eh}%</strong></div>
    <div class="enemy-track"><i class="motion-progress-fill" style="--motion-progress:${eh/100}" aria-valuenow="${eh}"></i></div>
    <div class="battle-hint">✓ Benar = <b>Clinical Strike</b> &nbsp;•&nbsp; ✕ Salah = <b>Clinical Error</b></div>`;
}
function dealClinicalStrike(q){
  const total=Math.max(1,quiz.length);
  const damage=Math.max(8,Math.min(35,Math.ceil(100/total)+8));
  enemyHP=Math.max(0,enemyHP-damage);
  return damage;
}
function renderHP(){
  const hp=Math.max(0,Math.min(100,Math.round(playerHP)));
  const total=Math.max(1,quiz.length);
  const base=Math.max(1,Math.ceil(100/total));
  $("hpText").textContent=`${hp} / 100`;
  setProgress($("hpBar"),hp);
  $("hpBar").classList.toggle("critical",hp<=25);
  $("hpBar").classList.toggle("warning",hp<=50 && hp>25);
  $("damageHint").textContent=wrongCombo>0?`Combo salah ${wrongCombo}x • Damage berikutnya ${Math.min(100,base*Math.pow(2,wrongCombo))}`:`Clinical Error: ${base} HP`;
}
function applyDamage(){
  const total=Math.max(1,quiz.length);
  const base=Math.max(1,Math.ceil(100/total));
  wrongCombo++;
  const damage=Math.min(100,base*Math.pow(2,wrongCombo-1));
  const before=playerHP;
  playerHP=Math.max(0,playerHP-damage);
  renderHP();
  return {damage,before,after:playerHP,combo:wrongCombo,base};
}

function renderQuestion(resume=false){
  const q=quiz[pos]; if(!q)return;
  // Set the current question's state from the question itself so Back/Next
  // navigation never loses an already selected answer.
  selectedAnswer=q.selectedAnswer ?? null;
  const legacySess=resume?get(KEY.session,null):null;
  answered=selectedAnswer!==null || !!(legacySess && legacySess.selectedBank===selectedBank && legacySess.answered && pos===Number(legacySess.pos));
  $("info").textContent=`Soal ${pos+1} / ${quiz.length}`;
  if($("scoreLive"))$("scoreLive").textContent=`${score} benar`;
  renderXP();
  renderHP();
  $("streakLive").textContent=streak>1?`🔥 ${streak} beruntun`:"";
  setProgress($("progress"),(pos+1)/quiz.length*100);
  $("question").innerHTML=`<div>${esc(q.soal)}</div>`;
  const materiBar=$("quizMateriBar");
  if(materiBar){
    const barHTML=window.CLINED_KEDKEL_2026_MATERI?.renderPptBarHTML?.(q,'quiz')||'';
    materiBar.innerHTML=barHTML;
    materiBar.hidden=!barHTML;
  }

  $("answers").innerHTML=q.opsi.map((o,i)=>`<button class="answer" data-i="${i}">
    <span class="answer-letter">${letter(i)}</span><span>${esc(o)}</span>
  </button>`).join("");
  $("explain").style.display="none";
  $("nextBtn").hidden=!answered;
  $("nextBtn").style.display=answered?"block":"none";
  $("nextBtn").textContent=pos===quiz.length-1?"Lihat Hasil":"Selanjutnya";
  $("prevBtn").hidden=!(pos>0);
  $("prevBtn").style.display=pos>0?"block":"none";
  const b=get(KEY.book,[]);
  $("bookmarkBtn").textContent=b.includes(q.id)?"★Tersimpan":"☆Simpan";
  $("bookmarkBtn").onclick=()=>toggleBookmark(q.id);
  updateFlagUI();
  document.querySelectorAll(".answer").forEach(x=>x.onclick=()=>answer(+x.dataset.i));
  if(answered) applyAnsweredState();
  if(quizMode==="exam"){examUI();document.querySelectorAll(".answer").forEach((b,j)=>b.classList.toggle("picked",j===q.selectedAnswer));}
  else {const eb=$("examSubmitBtn");if(eb){eb.hidden=true;eb.style.display="none";}}
}
function mountBankQuestionComments(q, host){
  if(!q || !host || !window.CLINED_QC?.mount) return;
  const bank = String(q.bank || selectedBank || window.__clinedReviewBankId || 'bank-soal');
  const id = String(q.id ?? q.no ?? '');
  if(!id) return;
  let slot = host.querySelector(':scope > .qcomments-slot');
  if(!slot){
    slot = document.createElement('div');
    slot.className = 'qcomments-slot';
    slot.dataset.bankComments = '1';
    host.appendChild(slot);
  }
  window.CLINED_QC.mount(slot, window.CLINED_QC.keyOf(bank, id));
}

function applyAnsweredState(){
  const q=quiz[pos]; if(!q)return;
  const chosen=q.selectedAnswer ?? selectedAnswer;
  if(quizMode==="exam"){
    selectedAnswer=chosen;
    answered=chosen!==null;
    document.querySelectorAll(".answer").forEach((b,j)=>{
      b.disabled=false;
      b.classList.remove("correct","wrong");
      b.classList.toggle("picked",j===chosen);
    });
    $("explain").style.display="none";
    examUI();
    return;
  }
  document.querySelectorAll(".answer").forEach((b,j)=>{
    b.disabled=true;
    if(q.jawabanBenar!=null && j===q.jawabanBenar)b.classList.add("correct");
    if(chosen!=null && j===chosen && chosen!==q.jawabanBenar)b.classList.add("wrong");
  });
  selectedAnswer=chosen;
  answered=chosen!==null;
  if(quizMode==="study"){
    $("explainText").innerHTML=allExplanations(q);
    mountBankQuestionComments(q, $("explainText"));
    $("explain").style.display="block";
  }
  $("nextBtn").hidden=false;
  $("nextBtn").style.display="block";
  $("nextBtn").textContent=pos===quiz.length-1?"Lihat Hasil":"Selanjutnya";
}
function isNegativeStem(stem){
  return /\b(tidak benar|tidak tepat|yang salah|manakah yang salah|mana yang salah|kecuali|bukan merupakan|bukan yang|tidak sesuai|tidak termasuk)\b/i.test(stem||"");
}
function stripTruthLabel(s){
  return String(s||"").replace(/^\s*(BENAR|SALAH)\b\s*[\.:,;—–-]?\s*/i,"").trim();
}
function truthFromDetail(s){
  const m=String(s||"").match(/^\s*(BENAR|SALAH)\b/i);
  return m?m[1].toUpperCase():null;
}
function allExplanations(q){
  if(q.incomplete || q.jawabanBenar==null){
    return `<div class="explain-title">⚠️ Pembahasan Arsip</div><div class="option-review"><div class="option-review-text">${esc(q.pembahasan||"Soal ini tidak lengkap pada arsip asli.")}</div></div>`;
  }
  const negative=isNegativeStem(q.soal);
  const keyLabel=negative?"✓KUNCI—PERNYATAAN SALAH":"✓KUNCI—JAWABAN BENAR";
  const pptExplain=window.CLINED_KEDKEL_2026_MATERI?.renderPptBarHTML?.(q,'explain')||'';
  return `<div class="explain-title">Pembahasan semua pilihan</div>
    <div class="main-explain"><b>🎯 Konsep inti:</b> ${esc(q.pembahasan||"Tidak ada pembahasan khusus.")}</div>`+
    (q.catatanKlinis?`<div class="clinical-note"><b>🩺 Catatan klinis:</b> ${esc(q.catatanKlinis)}</div>`:"")+
    pptExplain+
    q.opsi.map((o,i)=>{
      const good=i===q.jawabanBenar;
      let detail=(q.pembahasanPilihan&&q.pembahasanPilihan[i])||"";
      const truth = negative ? (good ? "SALAH" : "BENAR") : (good ? "BENAR" : "SALAH");
      detail=stripTruthLabel(detail);
      const truthLabel=`<span class="truth-badge ${truth==="BENAR"?"truth-true":"truth-false"}">Pernyataan ${truth==="BENAR"?"BENAR":"SALAH"}</span>`;
      const status=good?keyLabel:(negative?"✕BUKAN KUNCI":"✕SALAH—BUKAN JAWABAN");
      if(!detail){
        detail=good?(q.pembahasan||"Sesuai dengan konsep yang diuji."):`Opsi ini tidak paling sesuai dengan temuan pada stem.`;
      }
      return `<div class="option-review ${good?"is-correct":"is-wrong"}">
        <div class="option-review-head"><b>${letter(i)}. ${esc(o)}</b><span>${status}</span></div>
        <div class="option-truth">${truthLabel}</div>
        <div class="option-review-text">${esc(detail)}</div>
      </div>`;
    }).join("");
}

function answerExam(i){
  const q=quiz[pos];
  if(!q)return;
  q.selectedAnswer=q.selectedAnswer===i?null:i;
  selectedAnswer=q.selectedAnswer;
  answered=selectedAnswer!==null;
  document.querySelectorAll(".answer").forEach((b,j)=>{
    b.disabled=false;
    b.classList.remove("correct","wrong");
    b.classList.toggle("picked",j===selectedAnswer);
  });
  examUI();
  renderQuestionNav();
  saveSession();
}
function examUI(){
  if(quizMode!=="exam")return;
  const last=pos===quiz.length-1;
  $("nextBtn").hidden=last;
  $("nextBtn").style.display=last?"none":"block";
  $("nextBtn").textContent="Selanjutnya";
  let b=$("examSubmitBtn");
  if(!b){
    b=document.createElement("button");
    b.id="examSubmitBtn";
    b.type="button";
    b.className="primary exam-submit";
    $("nextBtn").parentNode.insertBefore(b,$("nextBtn").nextSibling);
    b.onclick=examSubmit;
  }
  const done=quiz.filter(q=>q.selectedAnswer!=null).length;
  b.textContent=`Selesai & kumpulkan (${done}/${quiz.length} terjawab)`;
  b.hidden=false;
  b.style.display="block";
}
async function examSubmit(){
  const left=quiz.filter(q=>q.selectedAnswer==null).length;
  const ok=await clinedConfirm({
    title:left?`Masih ${left} soal belum dijawab`:"Kumpulkan jawaban?",
    tone:"info",
    lines:[left
      ?"Soal yang kosong akan dihitung salah. Kumpulkan sekarang?"
      :"Setelah dikumpulkan, jawaban tidak bisa diubah. Nilai dan pembahasan akan muncul."],
    ok:"Ya, kumpulkan",
    cancel:"Periksa lagi"
  });
  if(ok)finish();
}
function quizXpRef(q){
  const raw=String(q?.id||'').trim();
  const bank=String(q?.bank||selectedBank||'').trim();
  if(!raw)return bank?`${bank}-q${q?.no||pos+1}`:`q-${pos+1}`;
  if(bank && bank!=='userbank' && !raw.includes('-') && !raw.includes(':')){
    return `${bank}:${raw}`;
  }
  return raw;
}
function gradeExam(){
  let good=0,totalXP=0;
  quiz.forEach(q=>{
    if(q.graded)return;
    q.graded=true;
    const valid=q.jawabanBenar!=null&&!q.incomplete;
    const chosen=q.selectedAnswer!=null;
    const correct=valid&&chosen&&q.selectedAnswer===q.jawabanBenar;
    if(correct)good++;
    if(!chosen){
      if(valid){
        recordDailyQuestion();
        recordQuestionPerformance(q,false);
        recordWrong(q);
      }
      return;
    }
    recordDailyQuestion();
    const ref=quizXpRef(q);
    const kind=q.bank==="userbank"?"userbank":"quiz";
    const qRawBlock=(kind!=="userbank"&&q.bank)?blockForBank(q.bank):'';
    const qBlock=(qRawBlock&&qRawBlock!=='OTHER')?qRawBlock:undefined;
    if(!valid){
      const r=addXP(5,"Soal dikerjakan",{kind,ref,block:qBlock,silent:true});
      totalXP+=Number(r?.gained||0);
      return;
    }
    recordQuestionPerformance(q,correct);
    if(correct){
      recordRight(q);
      const r=addXP(20,"Jawaban benar",{kind,ref,block:qBlock,silent:true});
      totalXP+=Number(r?.gained||0);
    }else{
      recordWrong(q);
      const r=addXP(5,"Jawaban salah",{kind,ref,block:qBlock,silent:true});
      totalXP+=Number(r?.gained||0);
    }
  });
  score=good;
  renderXP();
  if(totalXP>0)showXPPopup(totalXP,"Ujian selesai");
}

function runChunkedAfterPaint(tasks){
  let idx=0;
  const step=()=>{
    if(idx>=tasks.length)return;
    const fn=tasks[idx++];
    try{fn();}catch{}
    if(idx<tasks.length){
      if(typeof requestIdleCallback==='function')requestIdleCallback(step,{timeout:240});
      else setTimeout(step,32);
    }
  };
  requestAnimationFrame(()=>setTimeout(step,40));
}

function answer(i){
  if(quizMode==="exam"){answerExam(i);return;}
  if(answered)return;
  answered=true;selectedAnswer=i;
  const q=quiz[pos];
  const answerPos=pos;
  const ref=quizXpRef(q);
  const kind=q.bank==="userbank"?"userbank":"quiz";
  const qRawBlock=(kind!=="userbank"&&q.bank)?blockForBank(q.bank):'';
  const qBlock=(qRawBlock&&qRawBlock!=='OTHER')?qRawBlock:undefined;
  if(q.incomplete || q.jawabanBenar==null){
    q.selectedAnswer=i;
    document.querySelectorAll(".answer").forEach(b=>b.disabled=true);
    $("nextBtn").hidden=false;$("nextBtn").style.display="block";$("nextBtn").textContent=pos===quiz.length-1?"Lihat Hasil":"Selanjutnya";
    try{recordDailyQuestion();}catch{}
    try{addXP(5,"Soal dikerjakan",{kind,ref,block:qBlock,notifyDuplicate:true});}catch{}
    try{saveSession();}catch{}
    requestAnimationFrame(()=>{
      if(pos!==answerPos)return;
      if(quizMode==="study"){$("explainText").innerHTML=allExplanations(q);$("explain").style.display="block";}
    });
    runChunkedAfterPaint([
      ()=>{if(quizMode==="study" && pos===answerPos)mountBankQuestionComments(q,$("explainText"));}
    ]);
    return;
  }
  const good=i===q.jawabanBenar;
  q.selectedAnswer=i;
  if(good){score++;streak++;}else{streak=0;}
  const ansBtns=document.querySelectorAll(".answer");
  ansBtns.forEach((b,j)=>{
    b.disabled=true;
    if(j===q.jawabanBenar)b.classList.add("correct");
    if(j===i&&!good)b.classList.add("wrong");
  });
  $("scoreLive").textContent=`${score} benar`;
  $("streakLive").textContent=streak>1?`🔥 ${streak} beruntun`:"";
  $("nextBtn").hidden=false;
  $("nextBtn").style.display="block";
  $("nextBtn").textContent=pos===quiz.length-1?"Lihat Hasil":"Selanjutnya";
  const curStreak=streak, curBtn=ansBtns[i];
  // Catat progres & XP secara sinkron agar #xpLive, #xpBar, sessionXP, dan hasil akhir selalu langsung naik tanpa delay.
  try{recordDailyQuestion();}catch{}
  try{recordQuestionPerformance(q,good);}catch{}
  try{if(good&&q.jawabanBenar!=null)recordRight(q);else if(!good)recordWrong(q);}catch{}
  try{
    if(good){
      const gain=20 + Math.min(30,Math.max(0,(curStreak-1)*5));
      addXP(gain,curStreak>1?`Jawaban benar • streak ${curStreak} 🔥`:"Jawaban benar",{kind,ref,block:qBlock,notifyDuplicate:true});
    }else{
      addXP(5,"Tetap semangat—jawaban salah",{kind,ref,block:qBlock,notifyDuplicate:true});
    }
  }catch{}
  try{saveSession();}catch{}
  requestAnimationFrame(()=>{
    if(pos!==answerPos)return;
    if(quizMode==="study"){
      $("explainText").innerHTML=allExplanations(q);
      $("explain").style.display="block";
    }
    if(good){
      wrongCombo=0; renderHP();
      dealClinicalStrike(q);celebrate();
      answerReward(curBtn);
    }else{
      const dmg=applyDamage();
      const hitDmgFx=combatFx("damage",dmg);
      wrongFx(!hitDmgFx);
    }
  });
  runChunkedAfterPaint([
    ()=>{if(quizMode==="study" && pos===answerPos)mountBankQuestionComments(q,$("explainText"));}
  ]);
}
function goToQuestion(target){
  if(!quiz.length)return;
  const next=Math.max(0,Math.min(quiz.length-1,target));
  if(next===pos)return;
  pos=next;
  selectedAnswer=quiz[pos].selectedAnswer ?? null;
  answered=selectedAnswer!==null;
  renderQuestion();
  saveSession();
}

$("prevBtn").onclick=()=>goToQuestion(pos-1);
$("nextBtn").onclick=()=>{
  if(quizMode!=="exam"&&!answered)return;
  if(pos<quiz.length-1)goToQuestion(pos+1);
  else if(quizMode==="exam")examSubmit();
  else finish();
};

function finish(reason="complete"){
  if(window.__clinedFinishing)return;
  window.__clinedFinishing=true;
  const finishedSessionId=quizSessionId||newQuizSessionId();
  const prevBankSess=selectedBank?getBankSessionMap()[selectedBank]:null;
  const prevQuizSess=get(KEY.session,null);
  const prevBest=selectedBank?getBankBest(selectedBank):null;
  const finishedMs=Math.max(
    Date.now(),
    Number(quizStartedAt)||0,
    (Number(prevBankSess?.updated)||Date.parse(prevBankSess?.savedAt||'')||0)+1,
    (Number(prevQuizSess?.updated)||Date.parse(prevQuizSess?.savedAt||'')||0)+1,
    (Date.parse(prevBest?.lastAt||'')||0)+1
  );
  const finishedIso=new Date(finishedMs).toISOString();
  quizSessionId='';
  quizStartedAt=0;
  if(quizMode==="exam")gradeExam();
  window.__examReview=quizMode==="exam";
  stopTimer();
  const validTotal=quiz.filter(q=>q.jawabanBenar!=null&&!q.incomplete).length;
  const total=quiz.length,pct=validTotal?Math.round(score/validTotal*100):0,h=get(KEY.hist,[]);
  h.unshift({
    date:finishedIso,score,total,pct,validTotal,
    bank:selectedBank,bankName:bankName(),mode:quizMode,
    duration:timerDuration?timerDuration-timerSeconds:null,reason
  });
  set(KEY.hist,h.slice(0,250));
  if(!window.__clinedCustomQuiz && selectedBank){
    clearBankSession(selectedBank,finishedMs,finishedSessionId);
    recordBankBest(selectedBank,pct,score,validTotal,finishedIso);
  }
  clearSession(finishedMs,finishedSessionId);
  try{
    window.CLINED_ONLINE_SYNC?.ensureQueued?.([
      'clined_bank_sessions_v1',
      'clined_bank_best_v1',
      'gaster_v8_quiz_session',
      'gaster_v8_history',
      'gaster_v11_xp',
      'gaster_daily_streak_v1',
      'clined_study_log_v1'
    ]);
    window.CLINED_ONLINE_SYNC?.sync?.({force:true});
  }catch{}
  $("resultScore").textContent=pct+"%";
  if($("resultXP"))$("resultXP").textContent=`+${sessionXP} XP`;
  if($("resultLevel"))$("resultLevel").textContent=`Lv. ${xpLevel(Number(get(KEY.xp,0))||0)}`;
  $("resultDetail").textContent=`${score} benar dari ${validTotal} soal dinilai${validTotal<total?` • ${total-validTotal} arsip tidak lengkap`:""}${reason==="timeout"?"•waktu habis":""}`;
  $("resultCorrect").textContent=score;
  $("resultWrong").textContent=Math.max(0,validTotal-score);
  $("resultTotal").textContent=total;
  setProgress($("resultBar"),pct);
  $("resultGrade").textContent=pct>=85?"🏆Sangat Baik":pct>=70?"✨Baik":pct>=60?"👍Cukup":"📚Perlu Belajar Lagi";
  $("reviewWrongBtn").style.display=quiz.some(q=>q.id && get(KEY.wrong,[]).some(x=>x.id===q.id))?"block":"none";
  $("reviewQuizBtn").style.display=quiz.length?"block":"none";
  show("result");renderCounts();
  try{window.dispatchEvent(new CustomEvent('clined:quiz-finished',{detail:{sessionId:finishedSessionId,score,validTotal,total,pct,bank:selectedBank}}));}catch{}
  try{if(typeof checkNewAchievements==='function')checkNewAchievements();}catch{}
}
function formatTime(s){
  s=Math.max(0,Math.floor(s||0)); const m=Math.floor(s/60),sec=s%60;
  return `${String(m).padStart(2,"0")}:${String(sec).padStart(2,"0")}`;
}
function updateTimerUI(){
  const el=$("timerLive"); if(!el)return;
  const clk='<img class="duo-ico duo-ico-xs duo-ico-gap" src="assets/icons/duo/timer-clock.svg" alt="" width="15" height="15">';
  if(!timerDuration){el.innerHTML=`${clk}∞`;el.classList.remove("urgent");return}
  if(timerDeadline) timerSeconds=Math.max(0,Math.ceil((timerDeadline-Date.now())/1000));
  el.innerHTML=`${clk}${formatTime(timerSeconds)}`;
  el.classList.toggle("urgent",timerSeconds<=60);
}
function startTimer(){
  stopTimer(); updateTimerUI();
  if(!timerDuration)return;
  if(!timerDeadline)timerDeadline=Date.now()+Math.max(0,timerSeconds)*1000;
  let lastSecond=timerSeconds;
  const tick=()=>{
    if(!timerId)return;
    const next=Math.max(0,Math.ceil((timerDeadline-Date.now())/1000));
    if(next!==lastSecond){
      timerSeconds=next;lastSecond=next;updateTimerUI();
      if(timerSeconds<=0){stopTimer();if(quiz.length && $("quiz").classList.contains("active"))finish("timeout");return;}
      if(timerSeconds%5===0)saveSession();
    }
    timerId=requestAnimationFrame(tick);
  };
  timerId=requestAnimationFrame(tick);
}
function stopTimer(){if(timerId){cancelAnimationFrame(timerId);timerId=null}}
function compactLocalWrongList(list){
  if(!Array.isArray(list)||list.length<=130)return list;
  const tsOf=x=>Math.max(Number(x?.updatedAt)||0,Date.parse(x?.lastWrong||'')||0,Date.parse(x?.lastOk||'')||0);
  const sorted=list.filter(x=>x&&x.id!=null).slice().sort((a,b)=>{
    const am=a.mastered?1:0,bm=b.mastered?1:0;
    if(am!==bm)return am-bm;
    return tsOf(b)-tsOf(a);
  }).slice(0,400);
  let fullCount=0;
  return sorted.map(item=>{
    const keepFull=!item.mastered&&fullCount<120;
    if(keepFull){fullCount++;return item;}
    const slim={id:item.id,bank:item.bank,wrong:Math.max(1,Number(item.wrong)||1),lastWrong:item.lastWrong||''};
    if(item.no!=null)slim.no=item.no;
    if(item.source_id!=null)slim.source_id=item.source_id;
    if(item.block!=null)slim.block=item.block;
    if(item.materi!=null)slim.materi=item.materi;
    if(item.materiNo!=null)slim.materiNo=item.materiNo;
    if(item.jawabanBenar!==undefined)slim.jawabanBenar=item.jawabanBenar;
    if(Number(item.ok)>0)slim.ok=Number(item.ok);
    if(item.lastOk)slim.lastOk=item.lastOk;
    if(Number(item.updatedAt)>0)slim.updatedAt=Number(item.updatedAt);
    if(item.mastered)slim.mastered=true;
    if(typeof item.soal==='string')slim.soal=item.soal.length>260?item.soal.slice(0,260):item.soal;
    return slim;
  });
}
function recordWrong(q){
  const w=get(KEY.wrong,[]);
  const nowMs=Date.now(),nowIso=new Date(nowMs).toISOString();
  const idx=w.findIndex(x=>x.id===q.id);
  if(idx>=0){w[idx].wrong++;w[idx].lastWrong=nowIso;w[idx].updatedAt=nowMs;w[idx].ok=0;delete w[idx].mastered;}
  else w.push(attachQuestionMateriMeta({id:q.id,bank:q.bank||selectedBank,no:q.no,source_id:q.source_id,wrong:1,lastWrong:nowIso,updatedAt:nowMs,soal:q.soal,opsi:q.opsi,jawabanBenar:q.jawabanBenar,pembahasan:q.pembahasan,pembahasanPilihan:q.pembahasanPilihan,catatanKlinis:q.catatanKlinis}, q, q.bank||selectedBank));
  set(KEY.wrong,compactLocalWrongList(w));
}
/* Jawaban benar pada soal yang pernah salah: 2 benar berturut-turut = dianggap dikuasai (tetap tersimpan, tidak ikut Smart Review). */
function recordRight(q){
  if(!q||q.id==null)return;
  const w=get(KEY.wrong,[]),idx=w.findIndex(x=>x.id===q.id);
  if(idx<0)return;
  const nowMs=Date.now();
  w[idx].ok=(Number(w[idx].ok)||0)+1;w[idx].lastOk=new Date(nowMs).toISOString();w[idx].updatedAt=nowMs;
  if(w[idx].ok>=2)w[idx].mastered=true;
  set(KEY.wrong,compactLocalWrongList(w));
}
function renderWrong(){
  const w=get(KEY.wrong,[]).sort((a,b)=>b.wrong-a.wrong),box=$("wrongList");
  $("wrongSummary").textContent=w.length?`${w.length} soal • Diurutkan dari yang paling sering salah`:"Belum ada soal yang salah.";
  if(!w.length){box.innerHTML='<div class="empty">Kerjakan kuis dulu. Soal yang kamu jawab salah akan muncul di sini.</div>';return}
  box.innerHTML=w.slice(0,50).map((q,i)=>`<div class="list-item wrong-item">
    <div><b>#${i+1} • ${BANKS[q.bank]?.name||q.bank} • salah ${q.wrong}×</b><br>${esc(q.soal)}</div>
    <span class="score">${letter(q.jawabanBenar)}</span>
  </div>`).join("");
}
$("wrongBtn").onclick=()=>{renderWrong();show("wrong")};

let reviewFilter='all';
function reviewStatus(q){
  if(q.incomplete||q.jawabanBenar==null)return 'nokey';
  if(q.selectedAnswer==null)return 'skip';
  return q.selectedAnswer===q.jawabanBenar?'ok':'bad';
}
function reviewExplainHTML(q,st){
  const negative=isNegativeStem(q.soal),selected=q.selectedAnswer,key=q.jawabanBenar;
  const title=st==='ok'?'✅ Benar!':st==='bad'?'❌ Kurang tepat':st==='skip'?'⏭️ Belum dijawab':'ℹ️ Pembahasan';
  const pptExplain=window.CLINED_KEDKEL_2026_MATERI?.renderPptBarHTML?.(q,'explain')||'';
  return `<div class="explain ml-explain">
    <div class="explain-title ${st}">${title}</div>
    ${q.pembahasan?`<div class="main-explain"><b>🎯 Konsep inti:</b> ${esc(q.pembahasan)}</div>`:''}
    ${q.catatanKlinis?`<div class="clinical-note"><b>🩺 Catatan klinis:</b> ${esc(q.catatanKlinis)}</div>`:''}
    ${pptExplain}
    ${q.opsi.map((o,i)=>{
      const isKey=i===key,truth=negative?(isKey?'SALAH':'BENAR'):(isKey?'BENAR':'SALAH');
      const txt=stripTruthLabel(q.pembahasanPilihan?.[i]||'')||'Belum ada pembahasan khusus untuk opsi ini.';
      return `<div class="option-review ml-review ${isKey?'is-correct':'is-wrong'}${selected===i?' is-picked':''}">
        <div class="option-review-head"><b>${letter(i)}. ${esc(o)}</b><span>${isKey?'✓ KUNCI':selected===i?'✕ PILIHANMU':'✕ BUKAN KUNCI'}</span></div>
        <div class="option-review-text">Pernyataan ${truth} · ${esc(txt)}</div></div>`;
    }).join('')}
  </div>`;
}
function renderReview(filter){
  reviewFilter=filter||'all';

  if(window.__clinedStandaloneReview){
    const bankId=window.__clinedReviewBankId;
    const bank=BANKS[bankId];
    const questions=Array.isArray(bank?.data)?bank.data:[];
    $("reviewSummary").textContent=`${bank?.name||bankId} • ${questions.length} soal • mode baca mandiri`;

    const splitOptionExplanations=(text)=>{
      const result={};
      const source=String(text||"").replace(/\r\n/g,"\n");
      const re=/(?:^|\n)\s*([A-E])\.\s*/g;
      const matches=[...source.matchAll(re)];
      if(matches.length<2) return result;
      for(let n=0;n<matches.length;n++){
        const start=matches[n].index+matches[n][0].length;
        const end=n+1<matches.length?matches[n+1].index:source.length;
        result[matches[n][1]]=source.slice(start,end).trim();
      }
      return result;
    };
    const detailFor=(q,i)=>{
      const letter=String.fromCharCode(65+i);
      const clinical=q.pembahasan_klinis;
      if(clinical && typeof clinical==="object" && clinical[letter]) return clinical[letter];

      const x=q.pembahasanPilihan;
      if(Array.isArray(x) && x[i] && !/^Belum ada pembahasan/i.test(String(x[i]).trim())) return x[i];
      if(x && typeof x==="object"){
        const value=x[letter]??x[i]??x[String(i)];
        if(value && !/^Belum ada pembahasan/i.test(String(value).trim())) return value;
      }

      return splitOptionExplanations(q.pembahasan)[letter]||"";
    };
    const coreForReview=(q)=>{
      const direct=String(q.pembahasan||"").trim();
      const parts=splitOptionExplanations(direct);
      if(Object.keys(parts).length>=2) return "";
      return direct;
    };

    $("reviewList").innerHTML=questions.length?questions.map((q,idx)=>{
      const opts=Array.isArray(q.opsi)?q.opsi:[];
      const rawKey=q.jawabanBenar;
      const key=rawKey==null||rawKey===""||!Number.isInteger(Number(rawKey))?null:Number(rawKey);
      const validKey=key!==null&&key>=0&&key<opts.length&&!q.incomplete;
      const coreText=coreForReview(q);
      const hasGeneral=!!coreText;
      const hasClinical=String(q.catatanKlinis||"").trim();
      const pptExplain=window.CLINED_KEDKEL_2026_MATERI?.renderPptBarHTML?.({ ...q, bank: bankId },'explain')||'';
      const hasOptionDetails=opts.some((_,i)=>String(detailFor(q,i)||"").trim());

      return `<article class="card ml-rv ${validKey?'ml-rv-study':'ml-rv-nokey'}">
        <div class="ml-top">
          <span class="ml-pill">${esc(bank?.name||bankId)} · Soal ${esc(q.no||idx+1)}</span>
          <span class="ml-rv-badge">${validKey?'Kunci tersedia':'Kunci belum tersedia'}</span>
        </div>
        <div class="ml-question ml-rv-q">${esc(q.soal||"Teks soal tidak tersedia.")}</div>

        <div class="ml-options">
          ${opts.map((o,i)=>{
            const isKey=validKey&&i===key;
            const detail=String(detailFor(q,i)||"").trim();
            return `<div class="ml-option-review${isKey?' is-correct':''}">
              <div class="ml-opt ml-opt-static${isKey?' ok':''}">
                <span class="ml-letter">${letter(i)}</span>
                <span class="ml-opt-text">${esc(o)}${isKey?' <em class="ml-tag">Kunci jawaban</em>':''}</span>
              </div>
              <div class="ml-option-explanation">
                <b>Penjelasan opsi ${letter(i)}</b>
                <div>${detail?esc(stripTruthLabel(detail)):'Penjelasan khusus untuk opsi ini belum tersedia.'}</div>
              </div>
            </div>`;
          }).join('')}
        </div>

        ${hasGeneral||hasClinical||pptExplain?`<section class="explain ml-explain">
          ${hasGeneral?`<div class="main-explain"><b>Konsep inti</b><div>${esc(coreText)}</div></div>`:''}
          ${hasClinical?`<div class="clinical-note"><b>Catatan klinis</b><div>${esc(q.catatanKlinis)}</div></div>`:''}
          ${pptExplain}
        </section>`:''}
        <details class="qcomments-details" data-qkey="${esc(window.CLINED_QC?.keyOf(bankId, q.id || `${bankId}-${q.no||idx+1}`) || '')}">
          <summary>Diskusi soal</summary>
          <div class="qcomments-slot"></div>
        </details>
      </article>`;
    }).join(''):'<div class="ml-empty"><b>Belum ada soal pada bank ini.</b></div>';

    window.CLINED_QC?.lazyDetails($("reviewList"));
    return;
  }

  const sts=quiz.map(reviewStatus);
  const cnt={all:quiz.length,bad:sts.filter(x=>x==='bad').length,skip:sts.filter(x=>x==='skip').length};
  $("reviewSummary").textContent=`${quiz.length} soal • ${score} benar • ${cnt.bad} salah${cnt.skip?` • ${cnt.skip} dilewati`:''}`;
  const chip=(k,label)=>`<button type="button" class="ml-chip${reviewFilter===k?' on':''}" data-rv-filter="${k}">${label} (${cnt[k]})</button>`;
  const badge={ok:'✓ Benar',bad:'✕ Salah',skip:'⏭ Dilewati',nokey:'Tanpa kunci'};
  const items=quiz.map((q,idx)=>({q,idx,st:sts[idx]})).filter(x=>reviewFilter==='all'||x.st===reviewFilter);
  $("reviewList").innerHTML=`<div class="ml-chips">${chip('all','Semua')}${chip('bad','Salah')}${cnt.skip?chip('skip','Dilewati'):''}</div>`+
    (items.length?items.map(({q,idx,st})=>{
      const selected=q.selectedAnswer,key=q.jawabanBenar;
      return `<article class="card ml-rv ml-rv-${st}">
        <div class="ml-top"><span class="ml-pill">Soal ${idx+1}</span><span class="ml-rv-badge ${st==='nokey'?'':st}">${badge[st]}</span></div>
        <div class="ml-question ml-rv-q">${esc(q.soal)}</div>
        <div class="ml-options">${q.opsi.map((o,i)=>`<div class="ml-opt ml-opt-static${i===key?' ok':selected===i?' bad':''}"><span class="ml-letter">${letter(i)}</span><span class="ml-opt-text">${esc(o)}${i===key?' <em class="ml-tag">Kunci</em>':selected===i?' <em class="ml-tag">Jawabanmu</em>':''}</span></div>`).join('')}</div>
        <details class="ml-rv-detail" data-qkey="${esc(window.CLINED_QC?.keyOf(q.bank || selectedBank, q.id || `${q.bank || selectedBank}-${q.no || ""}`) || "")}"${window.__examReview?" open":""}><summary>Lihat pembahasan</summary>${reviewExplainHTML(q,st)}<div class="qcomments-slot"></div></details>
      </article>`;
    }).join(''):'<div class="ml-empty"><span class="ml-empty-icon">🎉</span><b>Tidak ada soal di kategori ini</b></div>');
  window.CLINED_QC?.lazyDetails($("reviewList"));
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-rv-filter]');if(b&&$('review')?.classList.contains('active')){renderReview(b.dataset.rvFilter);window.scrollTo({top:0,behavior:'auto'});}});
$("reviewQuizBtn").onclick=()=>{renderReview("all");show("review");window.scrollTo({top:0,behavior:"auto"})};
$("reviewWrongBtn").onclick=()=>{const w=get(KEY.wrong,[]);const ids=new Set(w.map(x=>x.id));quiz=quiz.filter(q=>ids.has(q.id)).map(q=>({...q,selectedAnswer:null,graded:false}));if(!quiz.length){show("home");return}quizMode="study";window.__clinedCustomQuiz=true;window.__clinedFinishing=false;window.__examReview=false;quizSessionId=newQuizSessionId();pos=0;score=0;sessionXP=0;lastXPGain=0;answered=false;selectedAnswer=null;streak=0;wrongCombo=0;playerHP=100;enemyHP=100;timerDuration=0;timerSeconds=0;timerDeadline=0;flagged=new Set();show("quiz");renderQuestion();startTimer()};

const BLOCK_TO_PAGE={
  BM1:"blokBm1Page",BM2:"blokBm2Page",HNC:"blokHncPage",MP1:"blokMp1Page",MP2:"blokMp2Page",MPT:"blokMptPage",
  MUSKULOSKELETAL:"blokMuskuloskeletalPage",RESPIRATORY:"blokRespiratoryPage",KARDIOLOGI:"blokKardiologiPage",
  HEMATOLOGI:"blokHematologiPage",GIT:"blokGitPage",GINJAL:"blokGinjalPage",SSP:"blokSspPage",
  "PANCA INDRA":"blokPancaIndraPage",ENDOKRINE:"blokEndokrinePage",REPRODUKSI:"blokReproduksiPage",
  FORENSIK:"blokForensikPage",KEDKOM:"blokKedkomPage",KEDKEL:"blokKedkelPage",MULSIS:"blokMulsisPage"
};
function quizReturnTarget(){
  try{
    const prev=window.__clinedQuizReturnView||sessionStorage.getItem('clined_quiz_return_view_v1')||'';
    if(prev&&prev!=='quiz'&&prev!=='result'&&prev!=='review'&&prev!=='home'&&$(prev))return prev;
  }catch{}
  const blk=(typeof blockForBank==='function'?blockForBank(selectedBank):'')||(typeof getCurrentBlockId==='function'?getCurrentBlockId():'');
  const page=BLOCK_TO_PAGE[String(blk||'').toUpperCase()];
  return (page&&$(page))?page:'home';
}
$("quizBack").onclick=async()=>{
  if(await clinedConfirm({title:"Keluar dari kuis?",icon:"🚪",tone:"info",lines:["Progresmu **disimpan otomatis**, jadi bisa dilanjutkan nanti."],ok:"Keluar",cancel:"Lanjut mengerjakan"})){
    saveSession();stopTimer();show(quizReturnTarget());renderCounts();
  }
};
$("resultHome").onclick=()=>{show("home");renderCounts()};

function toggleBookmark(id){
  let b=get(KEY.book,[]);
  if(!Array.isArray(b))b=[];
  const removing=b.includes(id);
  b=removing?b.filter(x=>x!==id):[...b,id];
  const rawMeta=get('clined_bookmarks_meta_v1',{});
  const meta=(rawMeta&&typeof rawMeta==='object'&&!Array.isArray(rawMeta))?{...rawMeta}:{};
  const prevAt=Number(meta[id]?.at)||0;
  const at=Math.max(Date.now(),prevAt+1);
  meta[id]=removing?{deleted:true,at}:{at};
  set('clined_bookmarks_meta_v1',meta);
  set(KEY.book,b);
  try{if(typeof checkNewAchievements==='function')checkNewAchievements();}catch{}
  if($("bookmarkStat"))$("bookmarkStat").textContent=b.length;
  if(quiz[pos]&&$("bookmarkBtn"))$("bookmarkBtn").textContent=b.includes(quiz[pos].id)?"★Tersimpan":"☆Simpan";
}
function renderBookmarksLegacy(){
  const b=get(KEY.book,[]),w=$("bookmarkList");
  if(!b.length){w.innerHTML='<div class="empty">Belum ada soal yang disimpan.</div>';return}
  w.innerHTML=b.map(id=>{
    const [bank,...rest]=String(id).split(":"); const wanted=rest.join(":");
    const arr=BANKS[bank]?.data||[];
    const idx=arr.findIndex((q,i)=>qid(bank,i,q)===id || qid(bank,i,q)===wanted);
    const q=idx>=0?arr[idx]:null;
    if(!q)return '';
    return `<div class="list-item"><div><b>${BANKS[bank].name} • Soal ${q.no||idx+1}</b><br>${esc(q.soal)}</div><button class="bookmark" data-id="${esc(id)}">★</button></div>`;
  }).join("");
  w.querySelectorAll("[data-id]").forEach(x=>x.onclick=()=>{toggleBookmark(x.dataset.id);renderBookmarks();renderCounts()});
}
function renderHistory(){
  const h=get(KEY.hist,[]),w=$("historyList");
  if(!h.length){$("historySummary").textContent="";w.innerHTML='<div class="empty">Belum ada riwayat kuis.</div>';return}
  const avg=Math.round(h.reduce((a,x)=>a+x.pct,0)/h.length),best=Math.max(...h.map(x=>x.pct));
  $("historySummary").textContent=`${h.length} percobaan • Rata-rata ${avg}% • Terbaik ${best}%`;
  w.innerHTML=h.map(x=>`<div class="list-item"><div><b>${x.pct}%</b><div class="date">${x.bankName||"Kuis"} • ${x.mode==="exam"?"Ujian":"Belajar"} • ${new Date(x.date).toLocaleString("id-ID")}</div></div><span class="score">${x.score}/${x.validTotal||x.total}</span></div>`).join("");
}
$("bookmarksBtn").onclick=()=>{renderBookmarks();show("bookmarks")};
$("historyBtn").onclick=()=>{renderHistory();show("history")};
document.querySelectorAll("[data-home]").forEach(b=>b.onclick=()=>{show("home");renderCounts()});
$("clearHistory").onclick=async()=>{if(await clinedConfirm({title:"Hapus semua riwayat skor?",lines:["Seluruh riwayat skor akan dihapus dan tidak bisa dikembalikan."],ok:"Hapus semua",tone:"danger"})){set(KEY.hist,[]);renderHistory();renderCounts()}};


function localDayKey(d=new Date()){
  const x=d instanceof Date?d:new Date(d);
  if(Number.isNaN(x.getTime()))return "";
  const y=x.getFullYear();
  const m=String(x.getMonth()+1).padStart(2,"0");
  const day=String(x.getDate()).padStart(2,"0");
  return `${y}-${m}-${day}`;
}
function streakData(){
  const raw=get(KEY.dailyStreak,{counts:{},streak:0});
  const counts=raw&&typeof raw.counts==="object"?raw.counts:{};
  const cleaned={};
  const cutoff=new Date();cutoff.setDate(cutoff.getDate()-120);
  Object.entries(counts).forEach(([k,v])=>{
    const d=new Date(`${k}T12:00:00`);
    if(!Number.isNaN(d.getTime()) && d>=new Date(cutoff.getFullYear(),cutoff.getMonth(),cutoff.getDate())) cleaned[k]=Math.max(0,Number(v)||0);
  });
  return {counts:cleaned,streak:Math.max(0,Number(raw?.streak)||0)};
}
function calculateDailyStreak(counts){
  const today=localDayKey();
  const todayCount=Number(counts[today]||0);
  const qualifying=k=>Number(counts[k]||0)>=5;
  let anchor=new Date();
  if(!qualifying(today)) anchor.setDate(anchor.getDate()-1);
  const anchorKey=localDayKey(anchor);
  if(!qualifying(anchorKey))return 0;
  let n=0;
  for(let i=0;i<366;i++){
    const d=new Date(anchor);d.setDate(anchor.getDate()-i);
    if(qualifying(localDayKey(d)))n++;else break;
  }
  return n;
}
function renderDailyStreak(opts){
  const data=streakData(),today=localDayKey(),count=Math.min(5,Number(data.counts[today]||0));
  const streakDays=calculateDailyStreak(data.counts);
  if(!opts?.silent&&Number(data.streak||0)!==streakDays){data.streak=streakDays;set(KEY.dailyStreak,data);}
  if($("duoStreakValue"))$("duoStreakValue").textContent=String(count);
  const bar=$("dailyStreakBar"), title=$("dailyStreakTitle"), sub=$("dailyStreakSub"), countEl=$("dailyStreakCount"), flame=$("streakFlame");
  if(!bar||!title||!sub||!countEl)return;
  setProgress(bar,count/5*100);
  countEl.textContent=`${count}/5`;
  title.textContent=`${streakDays} ${streakDays===1?"hari":"hari"} streak`;
  if(count>=5){
    sub.textContent="Target hari ini tercapai! Besok lanjutkan lagi.";
    if(flame)flame.innerHTML='<img class="duo-ico duo-ico-md" src="assets/icons/duo/streak-flame.svg" alt="" width="24" height="24">';
    $("dailyStreakCard")?.classList.add("complete");
  }else{
    const left=5-count;
    sub.textContent=`Tinggal ${left} soal lagi untuk mengaktifkan streak hari ini`;
    if(flame)flame.innerHTML=`<img class="duo-ico duo-ico-md" src="assets/icons/duo/streak-flame.svg" alt="" width="24" height="24"${streakDays>0?"":' style="opacity:0.5;filter:grayscale(0.35)"'}>`;
    $("dailyStreakCard")?.classList.remove("complete");
  }
}
function recordDailyQuestion(){
  const data=streakData(),day=localDayKey();
  data.counts[day]=Number(data.counts[day]||0)+1;
  const before=calculateDailyStreak(data.counts);
  data.streak=before;
  set(KEY.dailyStreak,data);
  try{const lg=get("clined_study_log_v1",{});const cut=new Date();cut.setDate(cut.getDate()-800);const ck=localDayKey(cut);Object.keys(lg).forEach(k=>{if(k<ck)delete lg[k];});lg[day]=Number(lg[day]||0)+1;set("clined_study_log_v1",lg);}catch{}
  renderDailyStreak();
  if(data.counts[day]===5) showStreakMilestone(before);
}
function showStreakMilestone(days){
  let layer=$("streakMilestoneLayer");
  if(!layer){
    layer=document.createElement("div");layer.id="streakMilestoneLayer";layer.className="streak-milestone-layer";
    document.body.appendChild(layer);
  }
  layer.innerHTML=`<div class="streak-milestone"><div class="streak-big-flame">🔥</div><b>${days} ${days===1?"Hari":"Hari"} Streak!</b><span>5 soal hari ini selesai</span></div>`;
  layer.classList.add("show");
  setTimeout(()=>layer.classList.remove("show"),1800);
}
function dateKey(iso){
  try{return new Date(iso).toLocaleDateString("en-CA")}catch{return ""}
}
function daysStudied(history){
  return new Set(history.map(x=>dateKey(x.date)).filter(Boolean));
}
function currentStudyStreak(history){
  const days=daysStudied(history), now=new Date();
  let streakDays=0;
  for(let i=0;i<366;i++){
    const d=new Date(now);d.setHours(0,0,0,0);d.setDate(d.getDate()-i);
    const key=dateKey(d.toISOString());
    if(days.has(key)) streakDays++; else if(i>0) break;
  }
  return streakDays;
}
function renderAnalytics(){
  const h=get(KEY.hist,[]),w=get(KEY.wrong,[]),b=get(KEY.book,[]);
  const attempts=h.length, avg=attempts?Math.round(h.reduce((s,x)=>s+Number(x.pct||0),0)/attempts):0;
  const best=attempts?Math.max(...h.map(x=>Number(x.pct||0))):0;
  const answered=h.reduce((s,x)=>s+Number(x.validTotal||0),0);
  const correct=h.reduce((s,x)=>s+Number(x.score||0),0);
  const accuracy=answered?Math.round(correct/answered*100):0;
  const streakDays=calculateDailyStreak(streakData().counts);
  $("analyticsSummary").textContent=attempts?`${attempts} percobaan • Akurasi keseluruhan ${accuracy}% • ${streakDays} hari streak (≥5 soal/hari)`:`Belum ada data belajar. Mulai satu kuis untuk melihat analitik.`;
  $("analyticsCards").innerHTML=[
    [best+"%","Nilai terbaik"],[avg+"%","Rata-rata"],[w.length,"Soal perlu diulang"],[b.length,"Bookmark"]
  ].map(x=>`<div class="analytics-stat"><b>${x[0]}</b><span>${x[1]}</span></div>`).join("");
  const byBank={};
  h.forEach(x=>{const k=x.bank||"lainnya";(byBank[k]??={name:x.bankName||k,n:0,sum:0,best:0});byBank[k].n++;byBank[k].sum+=Number(x.pct||0);byBank[k].best=Math.max(byBank[k].best,Number(x.pct||0));});
  const bankEntries=Object.values(byBank);
  $("analyticsBanks").innerHTML=bankEntries.length?bankEntries.map(x=>{
    const avgB=Math.round(x.sum/x.n);return `<div class="analytics-row"><div><b>${esc(x.name)}</b><small>${x.n} percobaan • terbaik ${x.best}%</small></div><strong>${avgB}%</strong></div>`;
  }).join(""):"<div class='empty'>Belum ada riwayat per bank.</div>";
  const focus=w.sort((x,y)=>y.wrong-x.wrong).slice(0,5);
  $("analyticsFocus").innerHTML=focus.length?focus.map((x,i)=>`<div class="analytics-row"><div><b>${i+1}. ${esc(x.soal)}</b><small>${BANKS[x.bank]?.name||x.bank||"Soal"} • salah ${x.wrong}×</small></div><strong>${letter(x.jawabanBenar)}</strong></div>`).join(""):"<div class='empty'>Belum ada pola kesalahan.Terus latihan.</div>";
}
$("analyticsBtn").onclick=()=>{renderAnalytics();show("analytics")};

function wrongToQuiz(q){
  return attachQuestionMateriMeta({id:q.id,bank:q.bank||selectedBank,source:BANKS[q.bank]?.name||q.bank,no:q.no,source_id:q.source_id,soal:q.soal,opsi:q.opsi,
    jawabanBenar:q.jawabanBenar,pembahasan:q.pembahasan,pembahasanPilihan:q.pembahasanPilihan||[],catatanKlinis:q.catatanKlinis||"",incomplete:false,selectedAnswer:null}, q, q.bank||selectedBank);
}
function startCustomQuiz(list,{shuffleList=true,limit=20}={}){
  const base=(list||[]).filter(q=>q&&q.jawabanBenar!=null&&Array.isArray(q.opsi));
  if(!base.length){showToast("Belum ada soal untuk dilatih.");return false}
  window.__clinedCustomQuiz=true;
  window.__clinedFinishing=false;
  window.__examReview=false;
  clearSession();
  quizSessionId=newQuizSessionId();
  quizStartedAt=nextQuizStartMs('');
  quizMode="study";
  quiz=(shuffleList?shuffle(base):base).slice(0,limit).map(wrongToQuiz);
  selectedBank=quiz[0]?.bank||selectedBank;selectedCount=quiz.length;pos=0;score=0;streak=0;sessionXP=0;lastXPGain=0;playerHP=100;enemyHP=100;wrongCombo=0;answered=false;selectedAnswer=null;flagged=new Set();timerDuration=0;timerSeconds=0;timerDeadline=0;
  show("quiz");renderQuestion();startTimer();
  return true;
}
window.CLINED_startCustomQuiz=startCustomQuiz;
function practiceWrong(ids){
  const only=Array.isArray(ids)?new Set(ids):null;
  const w=get(KEY.wrong,[]).filter(q=>q.jawabanBenar!=null&&!q.mastered&&(!only||only.has(q.id)));
  if(!w.length){showToast("Belum ada soal yang pernah kamu jawab salah.");return}
  startCustomQuiz(w);
}
window.CLINED_practiceWrong=practiceWrong;
$("quickWrongBtn").onclick=()=>practiceWrong();

/* ===== v31 premium study engine: Smart Review / spaced repetition ===== */
function reviewPriority(item){
  const wrong=Number(item?.wrong||1);
  const last=new Date(item?.lastWrong||0).getTime();
  const ageDays=Number.isFinite(last)&&last>0 ? Math.max(0,(Date.now()-last)/86400000) : 30;
  // More errors = higher priority; older errors gradually rise again.
  return wrong*4 + Math.min(ageDays,14)*0.55;
}
function getSmartReviewRows(limit=10){
  return get(KEY.wrong,[])
    .filter(q=>q && q.jawabanBenar!=null && resolveQuestionRef(q.id))
    .sort((a,b)=>reviewPriority(b)-reviewPriority(a))
    .slice(0,limit);
}
function startSmartReview(){
  const rows=getSmartReviewRows(15);
  if(!rows.length){showToast('Belum ada soal yang perlu direview. Kerjakan kuis dulu.');return;}
  quiz=rows.map(q=>{
    const ref=resolveQuestionRef(q.id);
    return ref?rawToQuiz(ref.bankId,ref.idx):null;
  }).filter(Boolean);
  if(!quiz.length){showToast('Soal review tidak tersedia di bank saat ini.');return;}
  window.__clinedCustomQuiz=true;
  window.__clinedFinishing=false;
  window.__examReview=false;
  clearSession();
  quizSessionId=newQuizSessionId();
  quizStartedAt=nextQuizStartMs('');
  quizMode="study";
  selectedBank=quiz[0]?.bank||selectedBank;selectedCount=quiz.length;pos=0;score=0;streak=0;sessionXP=0;lastXPGain=0;playerHP=100;enemyHP=100;wrongCombo=0;answered=false;selectedAnswer=null;flagged=new Set();timerDuration=0;timerSeconds=0;timerDeadline=0;
  show('quiz');renderQuestion();startTimer();
}
function renderSmartReview(){
  const rows=getSmartReviewRows(6), box=$('smartReviewList'), summary=$('smartReviewSummary');
  if(!box)return;
  if(summary)summary.textContent=rows.length?`${rows.length} prioritas review • soal dengan error berulang muncul lebih dulu`:'Belum ada soal yang perlu direview.';
  box.innerHTML=rows.length?rows.map((q,i)=>`<div class="smart-review-row"><div><b>${i+1}. ${esc(q.soal)}</b><small>${esc(BANKS[q.bank]?.name||q.bank||'Soal')} • salah ${Number(q.wrong||1)}×</small></div><span>${Math.round(reviewPriority(q))}</span></div>`).join(''):`<div class="empty">Belum ada review prioritas. Latihan dulu, lalu CLINED akan menyusun antreannya otomatis.</div>`;
}

// Keyboard shortcuts make desktop study sessions faster without changing mobile behavior.
document.addEventListener("keydown",e=>{
  if(!$('quiz')?.classList.contains('active'))return;
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.target?.matches("input,textarea,select"))return;
  const q=quiz[pos];
  if(!q)return;
  const optsLen=Array.isArray(q.opsi)?q.opsi.length:0;
  const numIdx=/^[1-9]$/.test(e.key)?Number(e.key)-1:-1;
  const letterIdx='abcde'.indexOf(e.key.toLowerCase());
  const pickIdx=numIdx>=0?numIdx:letterIdx;
  if(pickIdx>=0 && pickIdx<optsLen && (!answered || quizMode==="exam")){e.preventDefault();answer(pickIdx);return;}
  if(e.key==="ArrowLeft" && pos>0){e.preventDefault();$("prevBtn")?.click();return;}
  if(e.key==="ArrowRight" && pos<quiz.length-1 && (answered || quizMode==="exam")){e.preventDefault();$("nextBtn")?.click();return;}
  if(e.key.toLowerCase()==="b"){e.preventDefault();toggleBookmark(q.id);updateFlagUI();return;}
  if(e.key==="Enter" && answered){e.preventDefault();$("nextBtn").click();}
});

window.addEventListener("beforeunload",saveSession,{capture:true});
window.addEventListener("pagehide",saveSession,{capture:true});
window.addEventListener("clined:before-sync-flush",()=>{try{saveSession();}catch{}});
document.addEventListener("visibilitychange",()=>{
  if(document.visibilityState==="hidden"){
    saveSession();
    stopTimer();
  }else if($("quiz").classList.contains("active") && quiz.length && !answered){
    updateTimerUI();
    startTimer();
  }
},{capture:true});

/* ===== v17 additive study upgrades ===== */
const ENH={flash:[],flashPos:0,flashShown:false};
function todayKey(){
  const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
function dailyAnswered(){
  const key=todayKey(), h=get(KEY.hist,[]);
  return h.filter(x=>dateKey(x.date)===key).reduce((n,x)=>n+Number(x.validTotal||0),0);
}
function renderDailyMission(){
  const done=Math.min(20,dailyAnswered()), pct=Math.round(done/20*100);
  const markup=`<div class="mission-top"><b>🎯 Misi hari ini · 20 soal</b><span class="mission-count">${done}/20</span></div><div class="mission-track"><i style="width:${pct}%"></i></div>${done>=20?'<small class="muted">Misi selesai! 🔥</small>':''}`;
  if($("dailyMission"))$("dailyMission").innerHTML=markup;
  if($("dailyHomeCard"))$("dailyHomeCard").innerHTML=markup;
}
function rawToQuiz(bankId,idx){
  const bank=BANKS[bankId]?.data||[], q=bank[idx]; if(!q)return null;
  const order=shuffle(q.opsi.map((_,i)=>i));
  return attachQuestionMateriMeta({id:qid(bankId,idx,q),bank:bankId,source:q.source||BANKS[bankId].name,no:q.no||idx+1,source_id:q.source_id,soal:q.soal,
    opsi:order.map(i=>q.opsi[i]),jawabanBenar:q.jawabanBenar==null?null:order.indexOf(q.jawabanBenar),
    pembahasan:coreExplanation(q),pembahasanPilihan:order.map(i=>optionExplanation(q,i)||"Belum ada pembahasan khusus untuk opsi ini."),
    catatanKlinis:q.catatanKlinis||"",incomplete:!!q.incomplete,selectedAnswer:null,_order:order,rid:q.id}, q, bankId);
}
function resolveQuestionRef(id){
  const raw=String(id||"");
  for(const [bankId,b] of Object.entries(BANKS)){
    const idx=b.data.findIndex((q,i)=>qid(bankId,i,q)===raw||q.id===raw||`${bankId}-${q.id||""}`===raw||`${bankId}-${q.no||i+1}`===raw);
    if(idx>=0)return {bankId,idx,q:b.data[idx]};
  }
  return null;
}
function startSingleQuestion(bankId,idx){
  const q=rawToQuiz(bankId,idx); if(!q)return;
  window.__clinedCustomQuiz=true;window.__clinedFinishing=false;window.__examReview=false;clearSession();quizSessionId=newQuizSessionId();quizStartedAt=nextQuizStartMs('');quizMode="study";
  selectedBank=bankId;selectedCount=1;quiz=[q];pos=0;score=0;streak=0;sessionXP=0;lastXPGain=0;playerHP=100;enemyHP=100;wrongCombo=0;answered=false;selectedAnswer=null;flagged=new Set();timerDuration=0;timerSeconds=0;timerDeadline=0;
  show("quiz");renderQuestion();startTimer();
}
function startBookmarkDrill(){
  const ids=get(KEY.book,[]),rows=[];
  ids.forEach(id=>{const ref=resolveQuestionRef(id);if(ref)rows.push(rawToQuiz(ref.bankId,ref.idx));});
  if(!rows.length){showToast("Belum ada soal bookmark. Simpan beberapa soal dulu.");return;}
  window.__clinedCustomQuiz=true;window.__clinedFinishing=false;window.__examReview=false;clearSession();quizSessionId=newQuizSessionId();quizStartedAt=nextQuizStartMs('');quizMode="study";
  quiz=shuffle(rows).slice(0,Math.min(20,rows.length));selectedCount=quiz.length;selectedBank=quiz[0].bank;pos=0;score=0;streak=0;sessionXP=0;playerHP=100;enemyHP=100;wrongCombo=0;answered=false;selectedAnswer=null;flagged=new Set();timerDuration=0;timerSeconds=0;timerDeadline=0;
  show("quiz");renderQuestion();startTimer();
}

function renderBookmarks(){
  const ids=get(KEY.book,[]),w=$("bookmarkList");
  if(!ids.length){w.innerHTML='<div class="empty">Belum ada soal yang disimpan.</div>';return}
  w.innerHTML=ids.map(id=>{
    const ref=resolveQuestionRef(id); if(!ref)return "";
    const q=ref.q;
    return `<div class="list-item"><div><b>${esc(BANKS[ref.bankId].name)} • Soal ${q.no||ref.idx+1}</b><br>${esc(q.soal)}</div><button class="bookmark" data-id="${esc(id)}">★</button></div>`;
  }).join("");
  if(!w.innerHTML)w.innerHTML='<div class="empty">Bookmark lama tidak ditemukan di bank saat ini.</div>';
  w.querySelectorAll("[data-id]").forEach(x=>x.onclick=()=>{toggleBookmark(x.dataset.id);renderBookmarks();renderCounts()});
}
function startSmart10(){
  const candidates=[];
  Object.entries(BANKS).forEach(([bankId,b])=>b.data.forEach((q,i)=>{if(q?.opsi?.length>=2)candidates.push(rawToQuiz(bankId,i));}));
  window.__clinedCustomQuiz=true;window.__clinedFinishing=false;window.__examReview=false;clearSession();quizSessionId=newQuizSessionId();quizStartedAt=nextQuizStartMs('');quizMode="study";
  quiz=shuffle(candidates).slice(0,10);selectedCount=quiz.length;selectedBank=quiz[0]?.bank||"utama";pos=0;score=0;streak=0;sessionXP=0;playerHP=100;enemyHP=100;wrongCombo=0;answered=false;selectedAnswer=null;flagged=new Set();timerDuration=0;timerSeconds=0;timerDeadline=0;
  show("quiz");renderQuestion();startTimer();
}
function initFlashcards(){
  const source=(BANKS[selectedBank]?.data||[]).filter(q=>q?.soal&&q?.opsi?.length);
  ENH.flash=shuffle(source).slice(0,Math.min(30,source.length));ENH.flashPos=0;ENH.flashShown=false;renderFlashcard();show("flashcards");
}
function renderFlashcard(){
  const q=ENH.flash[ENH.flashPos];if(!q)return;
  $("flashProgress").textContent=`${ENH.flashPos+1}/${ENH.flash.length}`;
  $("flashQuestion").textContent=q.soal;
  $("flashBack").hidden=!ENH.flashShown;
  $("flashAnswer").innerHTML=ENH.flashShown
    ? `<strong>${letter(q.jawabanBenar)}. ${esc(q.opsi[q.jawabanBenar]||"Kunci belum tersedia")}</strong><br><br>${esc(q.pembahasan||"Belum ada pembahasan khusus.")}`
    : "";
  $("flashRevealBtn").textContent=ENH.flashShown?"Sembunyikan Jawaban":"Tampilkan Jawaban";
}
let libraryRenderToken = 0;
let libraryMateriCache = { at: 0, packages: null };
let libraryLastResults = [];
let libraryShownCount = 25;

function syncLibraryBankOptions() {
  const sel = $("libraryBank");
  if (!sel || typeof BANKS !== "object") return;
  const cur = sel.value || "all";
  const entries = Object.entries(BANKS);
  const sig = entries.map(([id, b]) => `${id}:${b?.name || id}`).join("|");
  if (sel.dataset.bankSig === sig) return;
  sel.dataset.bankSig = sig;
  sel.innerHTML = `<option value="all">Semua bank</option>` + entries
    .map(([id, b]) => `<option value="${esc(id)}">${esc(b?.name || id)}</option>`)
    .join("");
  if ([...sel.options].some(o => o.value === cur)) sel.value = cur;
  else sel.value = "all";
}

function renderLibraryItemHTML(x) {
  const q = x.q;
  const opts = Array.isArray(q.opsi) ? q.opsi : [];
  const key = Number(q.jawabanBenar);
  const explanations = q.pembahasanPilihan;
  const explanationFor = i => {
    if (Array.isArray(explanations)) return explanations[i] || "";
    if (explanations && typeof explanations === "object")
      return explanations[i] || explanations[String(i)] || "";
    return "";
  };

  const optionHtml = opts.map((o, i) => {
    const correct = q.jawabanBenar != null && i === key;
    const exp = explanationFor(i);
    return `<div class="library-review-option${correct ? " is-key" : ""}">
      <b>${esc(letter(i))}. ${esc(o)}</b>
      ${correct ? "<small>Kunci jawaban</small>" : ""}
      ${exp ? `<p>${esc(exp)}</p>` : ""}
    </div>`;
  }).join("");

  const action = x.type === "bank"
    ? `<button class="secondary small-btn library-start"
         data-bank="${esc(x.bankId)}" data-idx="${x.idx}">Latihan soal ini</button>`
    : `<button class="secondary small-btn library-materi-open"
         data-block="${esc(x.pack.block || "")}">Buka Latihan Materi</button>`;

  return `<article class="library-result">
    <div class="library-result-head">
      <b>${esc(x.title)} • Soal ${esc(q.no || x.idx + 1)}</b>
      <small>${x.type === "materi" ? "Latihan Materi" :
        `Kunci ${q.jawabanBenar == null ? "Belum tersedia" : esc(letter(key))}`}</small>
    </div>
    <p>${esc(q.soal || "Teks soal tidak tersedia.")}</p>
    <details class="library-review-detail">
      <summary>Lihat kunci dan pembahasan</summary>
      <div class="library-review-options">${optionHtml}</div>
      <div class="library-answer">
        <b>Pembahasan</b>
        <p>${esc(q.pembahasan || q.catatan || "Belum ada pembahasan khusus.")}</p>
        ${window.CLINED_KEDKEL_2026_MATERI?.renderPptBarHTML?.(x.type === "bank" ? { ...q, bank: x.bankId } : q, "explain") || ""}
      </div>
    </details>
    ${action}
  </article>`;
}

function paintLibraryResults(query) {
  const summary = $("librarySummary");
  const output = $("libraryResults");
  if (!summary || !output) return;
  const total = libraryLastResults.length;
  const limited = libraryLastResults.slice(0, libraryShownCount);
  summary.textContent = query
    ? `${total} hasil ditemukan • menampilkan ${limited.length}`
    : `${total} soal tersedia • menampilkan ${limited.length}`;

  const moreBtn = total > limited.length
    ? `<button type="button" class="secondary library-load-more" id="libraryLoadMoreBtn">Muat lebih banyak (${Math.min(25, total - limited.length)} dari ${total - limited.length} tersisa)</button>`
    : "";

  output.innerHTML = limited.length
    ? limited.map(renderLibraryItemHTML).join("") + moreBtn
    : '<div class="empty">Tidak ditemukan. Coba kata kunci lain.</div>';

  output.querySelectorAll(".library-start").forEach(button => {
    button.onclick = () => startSingleQuestion(
      button.dataset.bank, Number(button.dataset.idx)
    );
  });

  output.querySelectorAll(".library-materi-open").forEach(button => {
    button.onclick = () => {
      const block = button.dataset.block;
      if (!block || !window.CLINED_LATIHAN_MATERI?.open) {
        showToast?.("Blok Latihan Materi tidak tersedia.", true);
        return;
      }
      window.CLINED_LATIHAN_MATERI.open(block, block, "home");
    };
  });

  const loadMore = $("libraryLoadMoreBtn");
  if (loadMore) {
    loadMore.onclick = () => {
      libraryShownCount += 25;
      paintLibraryResults(query);
    };
  }
}

async function renderLibrary(){
  const token = ++libraryRenderToken;
  const query = String($("librarySearch")?.value || "").trim().toLowerCase();
  const summary = $("librarySummary");
  const output = $("libraryResults");
  if (!summary || !output) return;

  summary.textContent = "Memuat bank soal dan Latihan Materi...";
  output.innerHTML = "";

  try {
    if (typeof window.CLINED_BANKS_READY === "function") {
      await window.CLINED_BANKS_READY();
    }
    syncLibraryBankOptions();

    const filter = window.__clinedReviewBankId || $("libraryBank")?.value || "all";
    const bankEntries = Object.entries(BANKS)
      .filter(([id]) => filter === "all" || id === filter);

    await Promise.allSettled(bankEntries.map(async ([id, bank]) => {
      if (!bank.loaded && typeof window.CLINED_ENSURE_BANK_LOADED === "function") {
        await window.CLINED_ENSURE_BANK_LOADED(id);
      }
    }));

    const results = [];

    for (const [bankId, bank] of bankEntries) {
      for (const [idx, q] of (Array.isArray(bank.data) ? bank.data : []).entries()) {
        const hay = [q.soal, q.pembahasan, ...(q.opsi || []),
          ...(Array.isArray(q.pembahasanPilihan)
            ? q.pembahasanPilihan
            : Object.values(q.pembahasanPilihan || {}))]
          .join(" ").toLowerCase();

        if (!query || hay.includes(query)) {
          results.push({
            type: "bank",
            bankId,
            idx,
            q,
            title: bank.name || bankId
          });
        }
      }
    }

    let packs = [];
    if (filter === "all") {
      if (Array.isArray(libraryMateriCache.packages) && (Date.now() - libraryMateriCache.at) < 60000) {
        packs = libraryMateriCache.packages;
      } else {
        try {
          const response = await fetch("/api/content/packages?module=MAT", {
            credentials: "same-origin",
            cache: "no-store"
          });
          if (!response.ok) throw new Error("Paket Latihan Materi tidak dapat dimuat.");
          const data = await response.json();
          packs = Array.isArray(data.packages) ? data.packages : [];
          libraryMateriCache = { at: Date.now(), packages: packs };
          try {
            localStorage.setItem("materi_packs_cache_v1",
              JSON.stringify({ at: Date.now(), packages: packs }));
          } catch {}
        } catch (err) {
          try {
            const cache = JSON.parse(localStorage.getItem("materi_packs_cache_v1") || "null");
            if (Array.isArray(cache?.packages)) packs = cache.packages;
          } catch {}
          if (!packs.length) console.warn("Pencarian Latihan Materi:", err);
        }
      }
    }

    for (const pack of packs) {
      const questions = Array.isArray(pack.questions) ? pack.questions : [];
      questions.forEach((q, idx) => {
        if (!q || !q.soal) return;
        const opts = Array.isArray(q.opsi) ? q.opsi : [];
        const explanations = q.pembahasanPilihan;
        const expValues = Array.isArray(explanations)
          ? explanations
          : Object.values(explanations || {});
        const hay = [
          pack.title, pack.block, q.soal, q.pembahasan, q.catatan,
          ...opts, ...expValues
        ].join(" ").toLowerCase();

        if (!query || hay.includes(query)) {
          results.push({
            type: "materi",
            pack,
            idx,
            q,
            title: `${pack.title || "Latihan Materi"} • ${pack.block || "Blok"}`
          });
        }
      });
    }

    if (token !== libraryRenderToken) return;

    libraryLastResults = results;
    libraryShownCount = 25;
    paintLibraryResults(query);
  } catch (err) {
    if (token !== libraryRenderToken) return;
    summary.textContent = "Pencarian gagal dimuat.";
    output.innerHTML = `<div class="empty">${esc(err.message || "Terjadi kesalahan.")}</div>`;
    console.error("Cari Soal:", err);
  }
}
function renderQuestionNav(){
  const box=$("questionNav");if(!box||!quiz.length)return;
  box.innerHTML=quiz.map((q,i)=>{
    const done=q.selectedAnswer!==undefined&&q.selectedAnswer!==null;
    const fl=flagged.has(q.id);
    return `<button class="qnav-btn ${i===pos?"current":""}${done?"done":""}${fl?"flagged":""}" data-pos="${i}" title="Soal ${i+1}">${i+1}</button>`;
  }).join("");
  box.querySelectorAll(".qnav-btn").forEach(b=>b.onclick=()=>goToQuestion(Number(b.dataset.pos)));
}
const _renderQuestionV17=renderQuestion;
renderQuestion=function(resume=false){_renderQuestionV17(resume);renderQuestionNav();syncNavVisibility();};
function setNavVisible(visible){
  const box=$("questionNav"),wrap=$("questionNavWrap");
  if(!box)return;
  // Saat ditutup, seluruh panel navigasi ikut hilang.
  // Tombol navigasi di header tetap ada untuk membukanya kembali.
  box.hidden=!visible;
  if(wrap){
    wrap.hidden=!visible;
    wrap.classList.toggle("nav-closed",!visible);
  }
  const t=$("questionNavToggle");
  if(t){
    const arrow=t.querySelector("span:last-child");
    if(arrow)arrow.textContent=visible?"⌃":"⌄";
  }
  const hb=$("headerNavBtn");
  if(hb){
    hb.textContent=visible?"☷":"☰";
    hb.setAttribute("aria-pressed",String(visible));
    hb.setAttribute("aria-label",visible?"Tutup navigasi soal":"Buka navigasi soal");
  }
  set(KEY.navVisible,!!visible);
}
function syncNavVisibility(){setNavVisible(get(KEY.navVisible,true)!==false)}
if($("questionNavToggle"))$("questionNavToggle").onclick=()=>setNavVisible($("questionNav")?.hidden===true);
if($("headerNavBtn"))$("headerNavBtn").onclick=()=>{
  if($("quiz")?.classList.contains("active")) setNavVisible($("questionNav")?.hidden===true);
};

const CURRENT_BLOCK_KEY = "alpha5_current_block_v1";
const LAST_WORKED_BLOCK_KEY = "alpha5_last_worked_block_v1";
const DASHBOARD_BLOCK_KEY = "alpha5_dashboard_block_v1";
function getCurrentBlockId(){ return localStorage.getItem(CURRENT_BLOCK_KEY) || "SSP"; }
function setCurrentBlockId(id){ localStorage.setItem(CURRENT_BLOCK_KEY, id || "SSP"); }
function getLastWorkedBlock(){ return localStorage.getItem(LAST_WORKED_BLOCK_KEY) || "SSP"; }
function setLastWorkedBlock(id){
  const block=id||"SSP";
  localStorage.setItem(LAST_WORKED_BLOCK_KEY,block);
  localStorage.setItem(DASHBOARD_BLOCK_KEY,block);
}
function blockForBank(bankId){
  const explicit=get('alpha5_bank_block_map_v1',{});
  if(explicit[bankId]) return canonicalBlockName(explicit[bankId]);
  const meta=BANKS?.[bankId]?.block;
  if(meta) return canonicalBlockName(meta);
  if(['utama','pulmonis','arsip2021'].includes(bankId)) return 'SSP';
  const k=String(bankId||'').toLowerCase();
  if(/\bbm1\b|^bm1[-_]/.test(k)) return 'BM1';
  if(/\bbm2\b|^bm2[-_]/.test(k)) return 'BM2';
  if(/\bhnc\b|^hnc[-_]/.test(k)) return 'HNC';
  if(/\bmp1\b|^mp1[-_]/.test(k)) return 'MP1';
  if(/\bmp2\b|^mp2[-_]/.test(k)) return 'MP2';
  if(/\bmpt\b|^mpt[-_]/.test(k)) return 'MPT';
  if(k.includes('kedkom')) return 'KEDKOM';
  if(k.includes('kedkel')) return 'KEDKEL';
  if(k.includes('muskulo')) return 'MUSKULOSKELETAL';
  if(k.includes('respir')||/^respi[-_]/.test(k)) return 'RESPIRATORY';
  if(k.includes('kardio')||k.startsWith('cvs-')) return 'KARDIOLOGI';
  if(k.includes('hemato')) return 'HEMATOLOGI';
  if(k.includes('gastro')||/^git[-_]/.test(k)) return 'GIT';
  if(k.includes('forensik')) return 'FORENSIK';
  if(k.includes('ginjal')) return 'GINJAL';
  if(k.includes('endo')||k.startsWith('gaster-')) return 'ENDOKRINE';
  if(k.includes('repro')) return 'REPRODUKSI';
  if(/\bssp\b|^ssp[-_]/.test(k)) return 'SSP';
  if(k.includes('mulsis')||k.includes('multisistem')) return 'MULSIS';
  if(k.includes('pancaindra')||k.includes('panca indra')||k.includes('panca_indra')) return 'PANCA INDRA';
  return 'OTHER';
}
function blockLabel(block){ return String(block||'SSP').replace(/^BLOK\s+/i,'').toUpperCase(); }
// Semua blok UAB. Dashboard boleh memilih blok mana pun, bukan hanya blok yang sudah pernah dikerjakan.
const DASHBOARD_ALL_BLOCKS=['BM1','BM2','HNC','MP1','MP2','MPT','MUSKULOSKELETAL','RESPIRATORY','KARDIOLOGI','HEMATOLOGI','GIT','FORENSIK','GINJAL','ENDOKRINE','REPRODUKSI','SSP','PANCA INDRA','KEDKOM','KEDKEL','MULSIS'];
function dashboardBlockIds(){
  const all=DASHBOARD_ALL_BLOCKS.slice();
  workedBlockIds().forEach(b=>{ if(b && b!=='OTHER' && !all.includes(b)) all.push(b); });
  return all;
}
function workedBlockIds(){
  const found=new Set();
  const hist=get(KEY.hist,[]);
  for(const h of hist){ const b=blockForBank(h?.bank); if(b && b!=='OTHER') found.add(b); }
  const qstats=get(KEY.qstats,{});
  for(const v of Object.values(qstats||{})){ const b=blockForBank(v?.bank); if(b && b!=='OTHER') found.add(b); }
  const last=getLastWorkedBlock(); if(last && last!=='OTHER') found.add(last);
  // Keep SSP available as the initial/default block for a fresh install.
  if(!found.size) found.add('SSP');
  const order=['SSP','KEDKOM','KEDKEL','MULSIS'];
  return [...found].sort((a,b)=>{
    const ia=order.indexOf(a),ib=order.indexOf(b);
    return (ia<0?999:ia)-(ib<0?999:ib) || a.localeCompare(b);
  });
}
function dashboardBlock(){
  const options=dashboardBlockIds();
  const saved=localStorage.getItem(DASHBOARD_BLOCK_KEY);
  if(saved && options.includes(saved)) return saved;
  const last=getLastWorkedBlock();
  return options.includes(last)?last:options[0];
}
function setDashboardBlock(id){
  const options=dashboardBlockIds();
  const block=options.includes(id)?id:(options.includes(getLastWorkedBlock())?getLastWorkedBlock():options[0]||'SSP');
  localStorage.setItem(DASHBOARD_BLOCK_KEY,block);
  return block;
}
function renderDashboardBlockOptions(){
  const worked=workedBlockIds().filter(b=>b!=='OTHER');
  const rest=dashboardBlockIds().filter(b=>!worked.includes(b));
  const selected=setDashboardBlock(dashboardBlock());
  const opt=block=>`<option value="${esc(block)}">${esc(blockLabel(block))}</option>`;
  // Blok yang sudah dikerjakan tampil di atas; semua blok lain tetap bisa dipilih.
  const html=(worked.length?`<optgroup label="Sudah dikerjakan">${worked.map(opt).join('')}</optgroup>`:'')+`<optgroup label="Semua blok">${rest.map(opt).join('')}</optgroup>`;
  ['dashboardStatScope','dashboardDetailStatScope'].forEach(id=>{
    const el=$(id); if(!el)return;
    el.innerHTML=html;
    el.value=selected;
  });
}
function currentBlockStatsScope(){ return dashboardBlock(); }
function blockResetMap(){return get('alpha5_block_stat_reset_v1',{});}
function qstatsForScope(scope='current'){
  const all=get(KEY.qstats,{}), resets=blockResetMap();
  const block=scope==='all'?null:(scope||dashboardBlock()), since=Number(block?resets[block]||0:0);
  if(scope==='all') return all;
  const out={};
  for(const [id,v] of Object.entries(all)){
    if(blockForBank(v?.bank)===block && (!since || Date.parse(v.lastAnswered||'')>=since)) out[id]=v;
  }
  return out;
}
function resetCurrentBlockStatistics(){
  const block=currentBlockStatsScope();
  const resets=blockResetMap();
  resets[block]=Date.now();
  set('alpha5_block_stat_reset_v1',resets);
  renderHomeClinicalDashboard();
  if($('dashboardRadarChart')) renderClinicalDashboard();
  const btn=$('resetBlockStatsBtn');
  if(btn){const old=btn.textContent;btn.textContent=`${blockLabel(block)} direset ✓`;setTimeout(()=>btn.textContent=old,1400);}
}
const __abilityTotalsCache=new Map();
function abilityQuestionTotals(scope="current"){
  const block=scope==='all'?null:(scope||dashboardBlock());
  const entries=Object.entries(BANKS||{});
  let sig=String(block||'all');
  for(let i=0;i<entries.length;i++){
    const [bankId,bankObj]=entries[i];
    if(scope!=="all" && blockForBank(bankId)!==block) continue;
    sig+='|'+bankId+':'+(bankObj?.data?.length||0);
  }
  const cached=__abilityTotalsCache.get(sig);
  if(cached) return {...cached};
  const totals=Object.fromEntries(ABILITIES.map(a=>[a,0]));
  for(let i=0;i<entries.length;i++){
    const [bankId,bankObj]=entries[i];
    if(scope!=="all" && blockForBank(bankId)!==block) continue;
    for(const q of (bankObj?.data||[])){
      const c=questionAbilityProfile(q).primary;
      if(ABILITIES.includes(c)) totals[c]++;
    }
  }
  __abilityTotalsCache.set(sig,totals);
  return {...totals};
}

function clinicalAbilityStats(scope='current'){
  const qs=qstatsForScope(scope);
  const totals=abilityQuestionTotals(scope);
  const evidence=Object.fromEntries(ABILITIES.map(a=>[a,{attempts:0,correct:0,wrong:0}]));
  for(const v of Object.values(qs)){
    const attempts=Number(v?.attempts||0),correct=Number(v?.correct||0),wrong=Number(v?.wrong||0);
    const weights=v?.weights||{};
    for(const ability of ABILITIES){
      const w=Number(weights[ability]||0); if(!w) continue;
      evidence[ability].attempts+=attempts*w;
      evidence[ability].correct+=correct*w;
      evidence[ability].wrong+=wrong*w;
    }
  }
  return ABILITIES.map(ability=>{
    const e=evidence[ability], attempts=Number(e.attempts||0), total=Number(totals[ability]||0);
    if(!attempts) return [ability,0,0,total];
    const raw=100*Number(e.correct||0)/attempts;
    return [ability,Math.round(Math.max(0,Math.min(100,raw))),Math.round(attempts),total];
  });
}
function renderRadarChart(targetId='homeRadarChart',legendId='radarLegend',scope=null){
  const target=$(targetId); if(!target)return;
  const selectedScope=scope||$('dashboardStatScope')?.value||dashboardBlock();
  const stats=clinicalAbilityStats(selectedScope);
  const labels=stats.map(x=>x[0]), values=stats.map(x=>Math.max(0,Math.min(100,x[1]))), has=stats.map(x=>x[2]>0);
  const anyData=has.some(Boolean);
  const W=380,H=320,cx=190,cy=158,R=98,n=labels.length;
  const uid=targetId.replace(/\W/g,'');
  const pt=(r,i)=>{const a=(-Math.PI/2)+(i*2*Math.PI/n);return [cx+Math.cos(a)*r,cy+Math.sin(a)*r]};
  const poly=(r)=>Array.from({length:n},(_,i)=>pt(r,i).map(v=>v.toFixed(1)).join(',')).join(' ');
  const dataPoly=values.map((v,i)=>pt(R*Math.max(v,anyData?3:0)/100,i).map(x=>x.toFixed(1)).join(',')).join(' ');
  const lvl=v=>v<60?'weak':v<80?'mid':'ok';
  // ability terlemah (hanya yang sudah punya data) untuk disorot
  let weakest=-1; has.forEach((h,i)=>{if(h&&(weakest<0||values[i]<values[weakest]))weakest=i;});
  let svg=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik radar kemampuan klinis">`;
  svg+=`<defs><radialGradient id="rg${uid}" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#58cc02" stop-opacity=".10"/><stop offset="100%" stop-color="#58cc02" stop-opacity=".42"/></radialGradient></defs>`;
  [1,.75,.5,.25].forEach((k,idx)=>{svg+=`<polygon points="${poly(R*k)}" class="radar-grid${idx===0?' radar-grid-outer':''}"></polygon>`;});
  // penanda skala 50% & 100% di sumbu atas
  svg+=`<text x="${cx+5}" y="${cy-R*.5+3}" class="radar-tick">50</text><text x="${cx+5}" y="${cy-R+3}" class="radar-tick">100</text>`;
  for(let i=0;i<n;i++){
    const [x,y]=pt(R,i),[lx,ly]=pt(R+24,i);
    const anchor=Math.abs(lx-cx)<8?'middle':(lx>cx?'start':'end');
    const dx=anchor==='middle'?0:(lx>cx?-8:8);
    svg+=`<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="radar-axis"></line>`;
    svg+=`<text x="${(lx+dx).toFixed(1)}" y="${(ly-(has[i]?5:0)).toFixed(1)}" class="radar-label${i===weakest&&values[i]<60?' is-weak':''}" text-anchor="${anchor}" dominant-baseline="middle">${esc(labels[i])}</text>`;
    if(has[i]) svg+=`<text x="${(lx+dx).toFixed(1)}" y="${(ly+8).toFixed(1)}" class="radar-value radar-value-${lvl(values[i])}" text-anchor="${anchor}" dominant-baseline="middle">${values[i]}%</text>`;
  }
  if(anyData){
    svg+=`<polygon points="${dataPoly}" class="radar-data" fill="url(#rg${uid})"></polygon>`;
    values.forEach((v,i)=>{ if(!has[i])return; const [x,y]=pt(R*Math.max(v,3)/100,i);
      svg+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5.5" class="radar-dot radar-dot-${lvl(v)}"></circle>`;});
  } else {
    svg+=`<text x="${cx}" y="${cy}" class="radar-empty-text" text-anchor="middle">Belum ada data</text><text x="${cx}" y="${cy+16}" class="radar-empty-sub" text-anchor="middle">Kerjakan soal blok ini dulu</text>`;
  }
  svg+='</svg>';
  target.innerHTML=svg;
  const legend=$(legendId);
  if(legend) legend.innerHTML=stats.map(([name,val,attempts,total],i)=>{
    const t=attempts?lvl(val):'none';
    return `<div class="radar-score radar-${t}${i===weakest&&val<60?' is-focus':''}"><div class="radar-score-top"><span class="radar-score-name">${esc(name)}</span><b>${attempts?val+'%':'—'}</b></div><div class="radar-mini"><i style="width:${attempts?Math.max(4,val):0}%"></i></div><small>${attempts?`${attempts}/${total} soal`:`0/${total} soal`}</small></div>`;
  }).join('');
}
function ensureHomeDashboardControls(){
  const panel=$("homeClinicalDashboard"); if(!panel)return;
  // Controls already exist in the home dashboard HTML. Do not inject a second copy.
  const controls=panel.querySelector('.dashboard-stat-controls');
  if(!controls)return;
  renderDashboardBlockOptions();
  if(!$('resetBlockStatsBtn'))return;
}

function renderHomeClinicalDashboard(){
  ensureHomeDashboardControls();
  renderDashboardBlockOptions();
  renderRadarChart('homeRadarChart','radarLegend',dashboardBlock());
}

function renderClinicalDashboard(){
  renderDashboardBlockOptions();
  const hist=get(KEY.hist,[]);
  const xp=Number(get(KEY.xp,0))||0;
  const wrong=get(KEY.wrong,{});
  const total=hist.reduce((a,h)=>a+(Number(h.validTotal??h.total)||0),0);
  const correct=hist.reduce((a,h)=>a+(Number(h.score??h.correct)||0),0);
  const acc=total?Math.round(correct/total*100):0;
  const today=new Date().toISOString().slice(0,10);
  const todayCount=hist.filter(h=>String(h.date||h.timestamp||'').slice(0,10)===today).reduce((a,h)=>a+(Number(h.total)||0),0);
  const mission={target:20,done:todayCount};
  renderRadarChart('dashboardRadarChart','dashboardRadarLegend',dashboardBlock());
  if($('dashboardMission'))$('dashboardMission').innerHTML=`<div><b>🎯 Misi Hari Ini</b><span>${Math.min(mission.done,mission.target)}/${mission.target} soal</span></div><div class="mission-track"><i style="width:${Math.min(100,mission.done/mission.target*100)}%"></i></div><small>${mission.done>=mission.target?'Misi selesai. Pertahankan momentum!':`Kurang ${mission.target-mission.done} soal lagi.`}</small>`;
  if($('dashboardStats'))$('dashboardStats').innerHTML=[['⚡',xp.toLocaleString('id-ID')+' XP','Clinical XP'],['📚',hist.length,'Sesi'],['🎯',acc+'%','Akurasi'],['📝',todayCount,'Soal hari ini']].map(x=>`<div class="dashboard-stat"><span>${x[0]}</span><b>${x[1]}</b><small>${x[2]}</small></div>`).join('');
  const wrongEntries=Object.entries(wrong||{}).sort((a,b)=>(b[1]?.wrong||0)-(a[1]?.wrong||0)).slice(0,3);
  const rec=wrongEntries.length?wrongEntries.map(([id,v])=>`<div class="recommend-card"><b>🔁 Review soal ${esc(id)}</b><small>${Number(v?.wrong||0)}× salah • jadikan target review</small></div>`).join(''):`<div class="recommend-card"><b>🧠 Mulai Smart 10</b><small>Latihan campuran untuk membangun clinical recall.</small></div>`;
  if($('dashboardRecommendations'))$('dashboardRecommendations').innerHTML=rec+`<button class="primary" id="dashboardSmartBtn">⚡ Mulai Smart 10</button>`;
  $('dashboardSmartBtn')?.addEventListener('click',startSmart10);
}

if($("backFromGoogleDrive"))$("backFromGoogleDrive").onclick=()=>show("home");
function syncUabStats(){
  const streak=typeof calculateDailyStreak==='function'?calculateDailyStreak(streakData().counts):Number(localStorage.getItem("clined_streak")||0);
  const xp=Number(get(KEY.xp,0))||0;
  const gems=Number(localStorage.getItem("clined_diamonds_v1")||localStorage.getItem("clined_gems")||0)||0;
  const a=document.getElementById("uabStreakStat"),b=document.getElementById("uabXpStat"),c=document.getElementById("uabGemStat");
  if(a)a.textContent=String(streak); if(b)b.textContent=xp.toLocaleString('id-ID'); if(c)c.textContent=String(gems);
}

/* UPI Flash Card — per-block active recall + spaced repetition. */
const UPI_BLOCKS=[
  {id:'BM1',name:'BM1',icon:'📘',desc:'Blok BM1'},
  {id:'BM2',name:'BM2',icon:'📗',desc:'Blok BM2'},
  {id:'HNC',name:'HNC',icon:'🧠',desc:'Head & Neck'},
  {id:'MP1',name:'MP1',icon:'🔬',desc:'Blok MP1'},
  {id:'MP2',name:'MP2',icon:'🔬',desc:'Blok MP2'},
  {id:'MPT',name:'MPT',icon:'🧪',desc:'Blok MPT'},
  {id:'MUSKULOSKELETAL',name:'Muskuloskeletal',icon:'🦴',desc:'Tulang, sendi & otot'},
  {id:'RESPIRATORY',name:'Respiratory',icon:'🫁',desc:'Sistem pernapasan'},
  {id:'KARDIOLOGI',name:'Kardiologi',icon:'❤️',desc:'Jantung & pembuluh darah'},
  {id:'HEMATOLOGI',name:'Hematologi',icon:'🩸',desc:'Darah & kelainan hematologi'},
  {id:'GIT',name:'Gastrointestinal',icon:'🫃',desc:'Saluran cerna & hati'},
  {id:'FORENSIK',name:'Forensik',icon:'⚕️',desc:'Ilmu kedokteran forensik'},
  {id:'GINJAL',name:'Ginjal',icon:'🫘',desc:'Ginjal & saluran kemih'},
  {id:'ENDOKRINE',name:'Endokrin',icon:'🧪',desc:'Sistem endokrin'},
  {id:'REPRODUKSI',name:'Reproduksi',icon:'🧬',desc:'Sistem reproduksi'},
  {id:'SSP',name:'SSP',icon:'🧠',desc:'Sistem saraf & perilaku'},
  {id:'PANCA INDRA',name:'Panca Indra',icon:'👁️',desc:'Sistem sensorik'},
  {id:'KEDKOM',name:'Kedokteran Komunitas',icon:'🏥',desc:'Kesehatan masyarakat'},
  {id:'KEDKEL',name:'Kedokteran Keluarga',icon:'👨‍👩‍👧',desc:'Keluarga & layanan primer'},
  {id:'MULSIS',name:'Mulsis',icon:'🧩',desc:'Muskuloskeletal & sistemik'}
];
const UPI_MATERIALS=[
  {id:'Histology',icon:'🔬',desc:'Gambaran mikroskopik jaringan'},
  {id:'Patologi Anatomi',icon:'🧬',desc:'Gambaran patologis jaringan dan organ'},
  {id:'Patologi Klinik',icon:'🧪',desc:'Pemeriksaan laboratorium dan interpretasi klinis'},
  {id:'Mikrobiologi',icon:'🦠',desc:'Bakteri, virus, jamur, dan mikroorganisme'},
  {id:'Fisiologi',icon:'⚙️',desc:'Fungsi normal tubuh dan mekanismenya'},
  {id:'Parasitologi',icon:'🪱',desc:'Parasit, siklus hidup, dan penyakit parasitik'}
];
const UPI_FLASHCARDS=[];
const UPI_CUSTOM_KEY='clined_upi_custom_cards_v1';
const UPI_CUSTOM_DB='clined-upi-custom';
const UPI_CUSTOM_STORE='cards';
const UPI_CUSTOM_DB_VERSION=1;
const UPI_BLOCK_KEY='clined_upi_selected_block_v2';
const UPI_REVIEW_PREFIX='clined_upi_flashcards_block_v2_';
let upiSelectedBlock=localStorage.getItem(UPI_BLOCK_KEY)||'SSP';
let upiCurrentCard=null;
let upiCardRevealed=false;
let upiCustomCardsCache=[];
let upiCustomCardsReady=null;
function upiOpenCustomDb(){return new Promise((resolve,reject)=>{if(!window.indexedDB)return reject(new Error('Penyimpanan perangkat tidak tersedia.'));const req=indexedDB.open(UPI_CUSTOM_DB,UPI_CUSTOM_DB_VERSION);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(UPI_CUSTOM_STORE))req.result.createObjectStore(UPI_CUSTOM_STORE,{keyPath:'id'});};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||new Error('Gagal membuka penyimpanan lokal.'));});}
async function upiLoadCustomCards(){if(upiCustomCardsReady)return upiCustomCardsReady;upiCustomCardsReady=(async()=>{try{const db=await upiOpenCustomDb();const rows=await new Promise((resolve,reject)=>{const req=db.transaction(UPI_CUSTOM_STORE,'readonly').objectStore(UPI_CUSTOM_STORE).getAll();req.onsuccess=()=>resolve(req.result||[]);req.onerror=()=>reject(req.error);});db.close();upiCustomCardsCache=rows.filter(c=>c&&c.id&&c.block&&c.prompt&&c.answer&&c.image);
      // Migrate the old all-in-one localStorage payload once, then remove it so it can no longer hit the browser quota.
      let legacy=[];try{const raw=localStorage.getItem(UPI_CUSTOM_KEY);legacy=raw?JSON.parse(raw):[];}catch{}
      if(Array.isArray(legacy)&&legacy.length){const missing=legacy.filter(c=>c&&c.id&&c.block&&c.prompt&&c.answer&&c.image&&!upiCustomCardsCache.some(x=>x.id===c.id));if(missing.length){const db2=await upiOpenCustomDb();await new Promise((resolve,reject)=>{const tx=db2.transaction(UPI_CUSTOM_STORE,'readwrite'),store=tx.objectStore(UPI_CUSTOM_STORE);missing.forEach(c=>store.put(c));tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});db2.close();upiCustomCardsCache=upiCustomCardsCache.concat(missing);}}
      try{localStorage.removeItem(UPI_CUSTOM_KEY);}catch{}
    }catch(e){console.warn('UPI custom storage load failed',e);upiCustomCardsCache=[];}return upiCustomCardsCache;})();return upiCustomCardsReady;}
function upiGetCustomCards(){return upiCustomCardsCache.slice();}
async function upiSaveCustomCards(cards){const next=Array.isArray(cards)?cards.filter(c=>c&&c.id&&c.block&&c.prompt&&c.answer&&c.image):[];const db=await upiOpenCustomDb();await new Promise((resolve,reject)=>{const tx=db.transaction(UPI_CUSTOM_STORE,'readwrite'),store=tx.objectStore(UPI_CUSTOM_STORE);store.clear();next.forEach(c=>store.put(c));tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error('Penyimpanan lokal penuh.'));});db.close();upiCustomCardsCache=next;try{localStorage.removeItem(UPI_CUSTOM_KEY);}catch{}return true;}
function upiCompressImage(file,max=1800,quality=.82){return new Promise((resolve,reject)=>{if(!file){resolve(null);return;}const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const scale=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*scale));c.height=Math.max(1,Math.round(im.naturalHeight*scale));const x=c.getContext('2d');x.drawImage(im,0,0,c.width,c.height);resolve(c.toDataURL('image/jpeg',quality));};im.onerror=reject;im.src=r.result;};r.onerror=reject;r.readAsDataURL(file);});}
function upiCustomCard(card){return !!card&&String(card.id||'').startsWith('upi-custom-');}
function upiOpenImageZoom(src,alt='Gambar flashcard'){const m=$('upiImageZoomModal'),im=$('upiZoomImage');if(!m||!im||!src)return;im.src=src;im.alt=alt;im.style.transform='translate3d(0,0,0) scale(1)';m.hidden=false;m.setAttribute('aria-hidden','false');upiZoomInit();if(typeof stageResetZoom==='function')stageResetZoom();}
function upiCloseImageZoom(){const m=$('upiImageZoomModal');if(m){m.hidden=true;m.setAttribute('aria-hidden','true');}}
let stageResetZoom=null;
function upiZoomInit(){
  const stage=$('upiZoomStage'), im=$('upiZoomImage');
  if(!stage||!im||stage._zoomBound)return;
  stage._zoomBound=true;
  let scale=1,x=0,y=0,drag=false,pinch=false,startDist=0,startScale=1,startX=0,startY=0,lastX=0,lastY=0;
  const baseSize=()=>{
    const w=im.offsetWidth||im.naturalWidth||1;
    const h=im.offsetHeight||im.naturalHeight||1;
    return {w,h};
  };
  const clamp=()=>{
    scale=Math.max(1,Math.min(4,scale));
    if(scale===1){x=0;y=0;return;}
    const b=baseSize();
    const maxX=Math.max(0,(b.w*scale-stage.clientWidth)/2-8);
    const maxY=Math.max(0,(b.h*scale-stage.clientHeight)/2-8);
    x=Math.max(-maxX,Math.min(maxX,x));
    y=Math.max(-maxY,Math.min(maxY,y));
  };
  const render=()=>{
    clamp();
    im.style.transform=`translate3d(${x}px,${y}px,0) scale(${scale})`;
  };
  stageResetZoom=()=>{scale=1;x=0;y=0;drag=false;pinch=false;render();};
  const dist=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  stage.addEventListener('wheel',e=>{e.preventDefault();scale+=e.deltaY<0?.2:-.2;render();},{passive:false});
  stage.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'||scale<=1)return;
    drag=true;startX=e.clientX;startY=e.clientY;lastX=x;lastY=y;stage.setPointerCapture?.(e.pointerId);
  });
  stage.addEventListener('pointermove',e=>{
    if(!drag||scale<=1)return;e.preventDefault();x=lastX+(e.clientX-startX);y=lastY+(e.clientY-startY);render();
  });
  ['pointerup','pointercancel','pointerleave'].forEach(t=>stage.addEventListener(t,()=>{drag=false;}));
  stage.addEventListener('dblclick',e=>{e.preventDefault();scale=scale>1?1:2.5;x=0;y=0;render();});
  stage.addEventListener('touchstart',e=>{
    if(e.touches.length===2){pinch=true;drag=false;startDist=dist(e.touches[0],e.touches[1]);startScale=scale;}
    else if(e.touches.length===1&&scale>1){drag=true;startX=e.touches[0].clientX;startY=e.touches[0].clientY;lastX=x;lastY=y;}
  },{passive:false});
  stage.addEventListener('touchmove',e=>{
    if(e.touches.length===2&&pinch){e.preventDefault();const d=dist(e.touches[0],e.touches[1]);scale=startScale*(d/(startDist||d));render();}
    else if(e.touches.length===1&&drag&&scale>1){e.preventDefault();x=lastX+(e.touches[0].clientX-startX);y=lastY+(e.touches[0].clientY-startY);render();}
  },{passive:false});
  stage.addEventListener('touchend',e=>{if(e.touches.length<2)pinch=false;if(e.touches.length===0)drag=false;},{passive:true});
  stage.addEventListener('touchcancel',()=>{pinch=false;drag=false;},{passive:true});
  window.addEventListener('resize',render,{passive:true});
  im.addEventListener('load',()=>{scale=1;x=0;y=0;render();});
  render();
}
function upiOpenEditQuestion(id){const card=upiGetCustomCards().find(c=>c.id===id);const m=$('upiEditQuestionModal');if(!card||!m)return;$('upiEditId').value=card.id;$('upiEditBlock').value=card.block;$('upiEditMaterial').value=card.material||'Histology';$('upiEditQuestion').value=card.prompt;$('upiEditAnswer').value=card.answer;$('upiEditImage').value='';const pv=$('upiEditImagePreview');pv.hidden=true;pv.innerHTML='<img alt="Preview gambar">';m.hidden=false;m.setAttribute('aria-hidden','false');}
function upiCloseEditQuestion(){const m=$('upiEditQuestionModal');if(m){m.hidden=true;m.setAttribute('aria-hidden','true');}}
async function upiSaveEditedQuestion(){await upiLoadCustomCards();const id=$('upiEditId')?.value,question=$('upiEditQuestion')?.value.trim(),answer=$('upiEditAnswer')?.value.trim(),material=$('upiEditMaterial')?.value,file=$('upiEditImage')?.files?.[0];if(!id||!question||!answer){showToast('Question dan Answer wajib diisi.');return;}const cards=upiGetCustomCards(),i=cards.findIndex(c=>c.id===id);if(i<0){upiCloseEditQuestion();return;}const previous=cards[i];cards[i]={...cards[i],prompt:question,answer,material};if(file){try{cards[i].image=await upiCompressImage(file,900,.7);}catch(e){showToast('Gambar gagal diproses.',true);return;}}let saved=false;try{saved=await upiSaveCustomCards(cards);}catch(e){showToast('Gagal menyimpan perubahan: penyimpanan perangkat tidak dapat menyimpan question ini. Coba gambar yang lebih kecil.',true);return;}if(!saved)return;const verify=upiGetCustomCards().find(c=>c.id===id);if(!verify||verify.prompt!==question){showToast('Gagal menyimpan perubahan. Coba lagi.',true);return;}upiCloseEditQuestion();upiRenderBlockSelector();upiEnsureDetailPages();UPI_BLOCKS.forEach(b=>upiBuildDetailPage(b));if(typeof upiBuildMaterialPage==='function'){const b=cards[i].block;UPI_MATERIALS.forEach(mat=>{try{upiBuildMaterialPage(b,mat.id);}catch(e){}});}showToast('Question berhasil diperbarui.');}
async function upiDeleteQuestion(id){await upiLoadCustomCards();const card=upiGetCustomCards().find(c=>c.id===id);if(!card)return;if(!(await clinedConfirm({title:'Hapus question ini?',lines:[`“${card.prompt.slice(0,70)}${card.prompt.length>70?'…':''}”`],ok:'Hapus',tone:'danger'})))return;try{await upiSaveCustomCards(upiGetCustomCards().filter(c=>c.id!==id));}catch(e){showToast('Question gagal dihapus. Coba lagi.',true);return;}Object.keys(localStorage).filter(k=>k.includes(card.id)).forEach(k=>localStorage.removeItem(k));upiCloseEditQuestion();upiRenderBlockSelector();upiEnsureDetailPages();UPI_BLOCKS.forEach(b=>upiBuildDetailPage(b));showToast('Question dihapus.');}
function upiCustomManagerHTML(block){const cards=upiGetCustomCards().filter(c=>c.block===block);if(!cards.length)return`<section class="upi-custom-manager card"><div class="section-title">Question saya</div><p class="upi-review-copy">Belum ada question custom di blok ini.</p></section>`;return`<section class="upi-custom-manager card"><div class="section-title">Question saya</div><div class="upi-custom-list">${cards.map(c=>`<div class="upi-custom-item"><button type="button" class="upi-custom-item-main" data-upi-edit-id="${esc(c.id)}"><span class="upi-custom-thumb"><img src="${esc(c.image)}" alt=""></span><span><b>${esc(c.prompt)}</b><small>${esc(c.material||'Materi')}</small></span></button><button type="button" class="upi-custom-item-delete" data-upi-del-id="${esc(c.id)}" aria-label="Hapus question" title="Hapus question">🗑</button></div>`).join('')}</div></section>`;}
function upiCardsForBlock(block){return UPI_FLASHCARDS.filter(c=>c.block===block).concat(upiGetCustomCards().filter(c=>c.block===block));}
function upiReviewKey(){return UPI_REVIEW_PREFIX+upiSelectedBlock;}
function upiGetReviews(){const raw=get(upiReviewKey(),{});return raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};}
function upiSaveReviews(v){set(upiReviewKey(),v);}
function upiEnsureReviews(){const reviews=upiGetReviews();let changed=false;upiCardsForBlock(upiSelectedBlock).forEach(card=>{if(!reviews[card.id]){reviews[card.id]={reps:0,interval:0,ease:2.5,dueAt:0,lapses:0,lastRating:null};changed=true;}});if(changed)upiSaveReviews(reviews);return reviews;}
function upiDue(card,review,now=Date.now()){return !review||!review.dueAt||review.dueAt<=now;}
function upiPickNextCard(){const cards=upiCardsForBlock(upiSelectedBlock),reviews=upiEnsureReviews(),now=Date.now();const ranked=cards.map(card=>({card,r:reviews[card.id]||{}})).sort((a,b)=>{const ad=upiDue(a.card,a.r,now),bd=upiDue(b.card,b.r,now);if(ad!==bd)return ad?-1:1;if((a.r.dueAt||0)!==(b.r.dueAt||0))return (a.r.dueAt||0)-(b.r.dueAt||0);return (a.r.reps||0)-(b.r.reps||0);});return ranked[0]?.card||cards[0]||null;}
function upiFormatDue(ts){if(!ts)return'Siap diulang';const diff=ts-Date.now();if(diff<=0)return'Siap diulang';const min=Math.ceil(diff/60000);if(min<60)return`${min} menit lagi`;const hrs=Math.ceil(min/60);if(hrs<24)return`${hrs} jam lagi`;return`${Math.ceil(hrs/24)} hari lagi`;}
function upiDetailId(block){return 'upiBlockPage_'+block;}
function upiPageEl(block){return document.getElementById(upiDetailId(block));}
function upiRenderBlockSelector(){const grid=$('upiBlockGrid');if(!grid)return;grid.innerHTML=UPI_BLOCKS.map(b=>{const count=upiCardsForBlock(b.id).length;const reviews=(()=>{const raw=get(UPI_REVIEW_PREFIX+b.id,{});return raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};})();const due=upiCardsForBlock(b.id).filter(c=>upiDue(c,reviews[c.id],Date.now())).length;return`<article class="upi-block-choice duo-upi-block" data-upi-block="${b.id}" role="listitem" tabindex="0" aria-label="Buka blok ${esc(b.name)}"><span class="upi-block-icon">${b.icon}</span><span class="upi-block-copy"><b>${esc(b.name)}</b><small>${esc(b.desc)}</small><em>${count} kartu${due?` • ${due} perlu diulang`:''}</em></span><span class="upi-block-arrow" aria-hidden="true">›</span></article>`;}).join('');grid.querySelectorAll('[data-upi-block]').forEach(card=>{const open=()=>upiOpenBlock(card.dataset.upiBlock);card.addEventListener('click',open);card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}});});}
function upiEnsureDetailPages(){if(document.querySelector('.upi-block-detail-pages'))return;const host=document.createElement('div');host.className='upi-block-detail-pages';host.setAttribute('aria-hidden','true');host.innerHTML=UPI_BLOCKS.map(b=>`<section id="${upiDetailId(b.id)}" class="view exam-page-view upi-page upi-block-detail" data-upi-detail-block="${b.id}"></section>`).join('');document.querySelector('main.app')?.appendChild(host);UPI_BLOCKS.forEach(b=>upiBuildDetailPage(b));}
function upiBuildDetailPage(b){const root=upiPageEl(b.id);if(!root)return;const cards=upiCardsForBlock(b.id),reviews=(()=>{const raw=get(UPI_REVIEW_PREFIX+b.id,{});return raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};})();const due=cards.filter(c=>upiDue(c,reviews[c.id],Date.now())).length;root.innerHTML=`<div class="exam-page-header upi-header"><button class="back-link" type="button" data-upi-back>‹ UPI</button><div><div class="eyebrow">UPI • ${esc(b.name.toUpperCase())}</div><h2>${esc(b.name)}</h2><p>Pilih jenis materi yang ingin kamu pelajari.</p></div></div><section class="upi-owned-block card"><div class="upi-owned-head"><span class="upi-block-icon">${b.icon}</span><div><b>${esc(b.name)}</b><small>${cards.length} kartu • ${due} perlu diulang</small></div></div><div class="upi-owned-content"><button class="upi-owned-create" type="button" data-upi-create-question="${esc(b.id)}">＋ Create Question</button><div class="upi-owned-questions" data-upi-owned-list="${esc(b.id)}"></div></div></section><section class="upi-material-section"><div class="section-title">Pilih materi</div><p class="upi-review-copy">Setiap materi memiliki deck flash card dan progres repetisi sendiri.</p><div class="upi-material-grid">${UPI_MATERIALS.map(m=>`<article class="upi-material-node" data-upi-material="${esc(m.id)}" data-upi-block="${esc(b.id)}" data-upi-material-start="1" role="button" tabindex="0"><span class="upi-material-icon">${m.icon}</span><span><b>${esc(m.id)}</b><small>${esc(m.desc)}</small></span></article>`).join('')}</div></section>${upiCustomManagerHTML(b.id)}`;root.querySelector('[data-upi-back]')?.addEventListener('click',()=>show('upiPage'));root.querySelector('[data-upi-create-question]')?.addEventListener('click',()=>upiOpenCreateQuestion(b.id));root.querySelectorAll('[data-upi-material]').forEach(el=>{const open=()=>upiOpenMaterial(b.id,el.dataset.upiMaterial);el.addEventListener('click',open);el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}});});}
function upiMaterialPageId(block,material){return `upiMaterialPage_${String(block)}_${String(material).replace(/[^a-zA-Z0-9_-]/g,'-')}`;}
function upiEnsureMaterialPagesHost(){let host=document.querySelector('.upi-material-pages');if(!host){host=document.createElement('div');host.className='upi-material-pages';host.setAttribute('aria-hidden','true');document.querySelector('main.app')?.appendChild(host);}return host;}
function upiOpenMaterial(block,material){if(!UPI_BLOCKS.some(b=>b.id===block)||!material)return false;try{upiSelectedBlock=block;localStorage.setItem(UPI_BLOCK_KEY,block);upiEnsureDetailPages();const host=upiEnsureMaterialPagesHost();if(!host)return false;upiBuildMaterialPage(block,material);const id=upiMaterialPageId(block,material);if(!document.getElementById(id))return false;show(id);return true;}catch(e){console.error('UPI open material failed',e);showToast('UPI gagal dibuka. Coba buka ulang UPI.');return false;}}
function upiOpenFlashCard(block,material){return upiOpenMaterial(block,material);}
function upiOpenFlashcards(block,material){return upiOpenMaterial(block,material);}
function upiBuildMaterialPage(block,material){const id=upiMaterialPageId(block,material);let root=document.getElementById(id);if(!root){root=document.createElement('section');root.id=id;root.className='view exam-page-view upi-page upi-material-page';upiEnsureMaterialPagesHost().appendChild(root);}const b=UPI_BLOCKS.find(x=>x.id===block);const all=upiCardsForBlock(block);const cards=all.filter(c=>(c.material||'Histology')===material);const reviews=(()=>{const raw=get(UPI_REVIEW_PREFIX+block+'_'+material,{});return raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};})();const due=cards.filter(c=>upiDue(c,reviews[c.id],Date.now())).length;root.innerHTML=`<div class="exam-page-header upi-header"><button class="back-link" type="button" data-upi-material-back>‹ ${esc(b.name)}</button><div><div class="eyebrow">UPI • ${esc(b.name.toUpperCase())} • ${esc(material.toUpperCase())}</div><h2>${esc(material)}</h2><p>Tebak gambar, ketuk kartu untuk buka jawaban, lalu nilai tingkat ingatanmu.</p></div></div><section class="upi-memory-overview card"><div class="upi-memory-head"><div><span class="upi-kicker">SPACED REPETITION</span><b>${esc(material)} • ${esc(b.name)}</b><small>Progres dan jadwal repetisi hanya berlaku untuk deck ini.</small></div><div class="upi-due-badge"><b data-upi-due>${due}</b><span>perlu diulang</span></div></div><div class="upi-memory-bars" data-upi-bars></div></section><section class="upi-flashcard card" aria-live="polite"><div class="upi-card-topline"><span data-upi-index>Kartu 1</span><span data-upi-topic>—</span></div><div class="upi-flip" data-upi-flip tabindex="0" role="button" aria-pressed="false"><div class="upi-flip-inner"><div class="upi-face upi-face-front"><div class="upi-image-frame"><img data-upi-image src="assets/flashcards/heart.svg" alt="Ilustrasi medis untuk ditebak"><span class="upi-image-hint">TEBAK DULU</span></div><div class="upi-prompt"><span class="eyebrow">PERTANYAAN</span><h3 data-upi-prompt>—</h3></div><div class="upi-flip-cta">Ketuk untuk buka jawaban <span>↗</span></div></div><div class="upi-face upi-face-back"><div class="upi-answer-label">JAWABAN</div><b data-upi-answer>—</b><p data-upi-explanation>—</p><div class="upi-flip-cta">Ketuk untuk kembali <span>↺</span></div></div></div></div><div class="upi-rating" data-upi-rating hidden><div class="upi-rating-title">Seberapa kuat kamu mengingatnya?</div><div class="upi-rating-grid"><div class="upi-rate again" data-rating="again" role="button" tabindex="0"><b>Salah</b><small>ulang 10 menit</small></div><div class="upi-rate hard" data-rating="hard" role="button" tabindex="0"><b>Sulit</b><small>ulang lebih cepat</small></div><div class="upi-rate good" data-rating="good" role="button" tabindex="0"><b>Ingat</b><small>jeda bertambah</small></div><div class="upi-rate easy" data-rating="easy" role="button" tabindex="0"><b>Mudah</b><small>jeda panjang</small></div></div></div></section><section class="upi-review-panel card"><div class="section-title">🧠 Prioritas repetisi</div><p class="upi-review-copy">Kartu yang sering salah atau sudah jatuh tempo akan diprioritaskan.</p><div data-upi-review-list class="upi-review-list"></div></section>`;root.querySelector('[data-upi-material-back]')?.addEventListener('click',()=>show(upiDetailId(block)));const flipEl=root.querySelector('[data-upi-flip]');flipEl?.addEventListener('click',()=>upiToggleFlipMaterial(block,material));flipEl?.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();upiToggleFlipMaterial(block,material);}});root.querySelectorAll('.upi-rate').forEach(el=>{const act=()=>upiRateMaterial(block,material,el.dataset.rating);el.addEventListener('click',act);el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act();}});});upiRenderMaterial(block,material,upiPickMaterial(block,material));}
function upiEnsureMaterialReviews(block,material){const key=UPI_REVIEW_PREFIX+block+'_'+material,raw=get(key,{}),reviews=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};return reviews;}
function upiMaterialCards(block,material){return upiCardsForBlock(block).filter(c=>(c.material||'Histology')===material);}
function upiPickMaterial(block,material){const cards=upiMaterialCards(block,material),reviews=upiEnsureMaterialReviews(block,material),now=Date.now();return cards.map(card=>({card,r:reviews[card.id]||{}})).sort((a,b)=>{const ad=upiDue(a.card,a.r,now),bd=upiDue(b.card,b.r,now);if(ad!==bd)return ad?-1:1;return(a.r.dueAt||0)-(b.r.dueAt||0);})[0]?.card||cards[0]||null;}
function upiRenderMaterial(block,material,card){const root=document.getElementById(upiMaterialPageId(block,material));if(!root)return;const cards=upiMaterialCards(block,material),reviews=upiEnsureMaterialReviews(block,material),current=card||upiPickMaterial(block,material);root._upiCurrent=current;root._upiRevealed=false;const idx=Math.max(1,cards.findIndex(c=>c.id===current?.id)+1),setText=(sel,v)=>{const el=root.querySelector(sel);if(el)el.textContent=v;};setText('[data-upi-index]',current?`Kartu ${idx} / ${cards.length}`:'Belum ada kartu');setText('[data-upi-topic]',current?.topic||material);setText('[data-upi-prompt]',current?.prompt||`Belum ada kartu ${material} untuk blok ${block}.`);setText('[data-upi-answer]',current?.answer||'—');setText('[data-upi-explanation]',current?.explanation||'Tambahkan bank flash card untuk deck ini.');const img=root.querySelector('[data-upi-image]');if(img){img.src=current?.image||'assets/flashcards/heart.svg';img.alt=current?`Ilustrasi ${current.topic}`:'Belum ada kartu';img.style.cursor=current?'zoom-in':'default';img.onclick=e=>{e.stopPropagation();if(current)upiOpenImageZoom(current.image,current.topic||'Gambar flashcard');};}const flip=root.querySelector('[data-upi-flip]');if(flip){flip.classList.remove('is-flipped');flip.setAttribute('aria-pressed','false');flip.toggleAttribute('aria-disabled',!current);flip.setAttribute('aria-label',current?'Kartu flashcard. Ketuk untuk membuka jawaban.':'Belum ada kartu di deck ini.');}root.querySelector('[data-upi-rating]')?.setAttribute('hidden','');const due=cards.filter(c=>upiDue(c,reviews[c.id],Date.now())).length;setText('[data-upi-due]',String(due));}
function upiToggleFlipMaterial(block,material){const root=document.getElementById(upiMaterialPageId(block,material));if(!root||!root._upiCurrent)return;const flip=root.querySelector('[data-upi-flip]');if(!flip)return;const flipped=flip.classList.toggle('is-flipped');flip.setAttribute('aria-pressed',String(flipped));if(flipped)upiRevealMaterial(block,material);}
function upiRevealMaterial(block,material){const root=document.getElementById(upiMaterialPageId(block,material));if(!root||!root._upiCurrent)return;root._upiRevealed=true;root.querySelector('[data-upi-rating]')?.removeAttribute('hidden');}
function upiRateMaterial(block,material,rating){const root=document.getElementById(upiMaterialPageId(block,material));if(!root||!root._upiCurrent||!root._upiRevealed)return;try{addXP(5,"Kartu UPI",{kind:"upi",ref:"upi:"+root._upiCurrent.id,block});}catch(e){}const card=root._upiCurrent,reviews=upiEnsureMaterialReviews(block,material),old=reviews[card.id]||{reps:0,interval:0,ease:2.5,lapses:0};const next={...old,lastRating:rating},day=86400000;if(rating==='again'){next.lapses=(old.lapses||0)+1;next.reps=0;next.interval=0;next.ease=Math.max(1.3,(old.ease||2.5)-0.2);next.dueAt=Date.now()+10*60000;}else if(rating==='hard'){next.reps=(old.reps||0)+1;next.ease=Math.max(1.5,(old.ease||2.5)-0.15);next.interval=Math.max(1,old.interval?Math.round(old.interval*1.2):1);next.dueAt=Date.now()+next.interval*day;}else if(rating==='good'){next.reps=(old.reps||0)+1;next.ease=Math.min(3.3,(old.ease||2.5)+0.05);next.interval=old.interval?Math.max(2,Math.round(old.interval*next.ease)):3;next.dueAt=Date.now()+next.interval*day;}else{next.reps=(old.reps||0)+1;next.ease=Math.min(3.5,(old.ease||2.5)+0.15);next.interval=old.interval?Math.max(4,Math.round(old.interval*next.ease*1.3)):7;next.dueAt=Date.now()+next.interval*day;}reviews[card.id]=next;set(UPI_REVIEW_PREFIX+block+'_'+material,reviews);showToast(rating==='again'?'Kartu akan diulang 10 menit lagi':`Kartu dijadwalkan ${next.interval} hari lagi`);upiRenderMaterial(block,material,upiPickMaterial(block,material));}
function upiPickNextCardForBlock(block){const cards=upiCardsForBlock(block),raw=get(UPI_REVIEW_PREFIX+block,{}),reviews=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{},now=Date.now();return cards.map(card=>({card,r:reviews[card.id]||{}})).sort((a,b)=>{const ad=upiDue(a.card,a.r,now),bd=upiDue(b.card,b.r,now);if(ad!==bd)return ad?-1:1;if((a.r.dueAt||0)!==(b.r.dueAt||0))return(a.r.dueAt||0)-(b.r.dueAt||0);return(a.r.reps||0)-(b.r.reps||0);})[0]?.card||cards[0]||null;}
function upiRenderScoped(block,card){const root=upiPageEl(block);if(!root)return;upiEnsureReviewsForBlock(block);const cards=upiCardsForBlock(block),reviews=(()=>{const raw=get(UPI_REVIEW_PREFIX+block,{});return raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};})();const current=card||upiPickNextCardForBlock(block);root._upiCurrent=current;root._upiRevealed=false;const idx=Math.max(1,cards.findIndex(c=>c.id===current?.id)+1);const setText=(sel,v)=>{const el=root.querySelector(sel);if(el)el.textContent=v;};setText('[data-upi-index]',current?`Kartu ${idx} / ${cards.length}`:'Belum ada kartu');setText('[data-upi-topic]',current?.topic||'Belum tersedia');setText('[data-upi-prompt]',current?.prompt||'Belum ada kartu untuk blok ini.');setText('[data-upi-answer]',current?.answer||'—');setText('[data-upi-explanation]',current?.explanation||'Tambahkan bank flash card untuk blok ini.');const img=root.querySelector('[data-upi-image]');if(img){img.src=current?.image||'assets/flashcards/heart.svg';img.alt=current?`Ilustrasi ${current.topic}`:'Belum ada kartu';img.style.cursor=current?'zoom-in':'default';img.onclick=()=>current&&upiOpenImageZoom(current.image,current.topic||'Gambar flashcard');}root.querySelector('[data-upi-answer-wrap]')?.setAttribute('hidden','');root.querySelector('[data-upi-rating]')?.setAttribute('hidden','');const reveal=root.querySelector('[data-upi-reveal]');if(reveal){reveal.hidden=!current;reveal.textContent='';reveal.innerHTML='Buka jawaban <span>↗</span>';}setText('[data-upi-hint]',current?'TEBAK DULU':'BELUM ADA KARTU');upiRenderScopedMemory(block);}
function upiEnsureReviewsForBlock(block){const raw=get(UPI_REVIEW_PREFIX+block,{}),reviews=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};let changed=false;upiCardsForBlock(block).forEach(card=>{if(!reviews[card.id]){reviews[card.id]={reps:0,interval:0,ease:2.5,dueAt:0,lapses:0,lastRating:null};changed=true;}});if(changed)set(UPI_REVIEW_PREFIX+block,reviews);return reviews;}
function upiRenderScopedMemory(block){const root=upiPageEl(block),cards=upiCardsForBlock(block),reviews=upiEnsureReviewsForBlock(block),now=Date.now();const counts={again:0,hard:0,good:0,easy:0};cards.forEach(c=>{const r=reviews[c.id];if(r?.lastRating&&counts[r.lastRating]!==undefined)counts[r.lastRating]++;});const due=cards.filter(c=>upiDue(c,reviews[c.id],now)).length;const dueEl=root?.querySelector('[data-upi-due]');if(dueEl)dueEl.textContent=due;const bars=root?.querySelector('[data-upi-bars]');if(bars)bars.innerHTML=[['again',counts.again,'Salah'],['hard',counts.hard,'Sulit'],['good',counts.good,'Ingat'],['easy',counts.easy,'Mudah']].map(x=>`<div class="upi-memory-bar"><b>${x[1]}</b><small>${x[2]}</small></div>`).join('');const list=root?.querySelector('[data-upi-review-list]');if(!list)return;const ranked=cards.map(card=>({card,r:reviews[card.id]})).sort((a,b)=>{const ad=upiDue(a.card,a.r,now),bd=upiDue(b.card,b.r,now);if(ad!==bd)return ad?-1:1;return(a.r.dueAt||0)-(b.r.dueAt||0);});list.innerHTML=ranked.map(({card,r})=>`<div class="upi-review-item"><div class="mini-thumb"><img src="${card.image}" alt=""></div><div><b>${esc(card.answer)}</b><small>${esc(card.topic)} • ${r.reps||0}× direview</small></div><span class="upi-review-due">${upiDue(card,r,now)?'ULANG SEKARANG':upiFormatDue(r.dueAt)}</span></div>`).join('');}
function upiRevealScoped(block){const root=upiPageEl(block);if(!root||!root._upiCurrent||root._upiRevealed)return;root._upiRevealed=true;root.querySelector('[data-upi-answer-wrap]')?.removeAttribute('hidden');root.querySelector('[data-upi-rating]')?.removeAttribute('hidden');const reveal=root.querySelector('[data-upi-reveal]');if(reveal)reveal.hidden=true;const hint=root.querySelector('[data-upi-hint]');if(hint)hint.textContent='JAWABAN TERBUKA';}
function upiRateScoped(block,rating){const root=upiPageEl(block);if(!root||!root._upiCurrent||!root._upiRevealed)return;try{addXP(5,"Kartu UPI",{kind:"upi",ref:"upi:"+root._upiCurrent.id,block});}catch(e){}const card=root._upiCurrent,reviews=upiEnsureReviewsForBlock(block),old=reviews[card.id]||{reps:0,interval:0,ease:2.5,lapses:0};const next={...old,lastRating:rating},day=86400000;if(rating==='again'){next.lapses=(old.lapses||0)+1;next.reps=0;next.interval=0;next.ease=Math.max(1.3,(old.ease||2.5)-0.2);next.dueAt=Date.now()+10*60000;}else if(rating==='hard'){next.reps=(old.reps||0)+1;next.ease=Math.max(1.5,(old.ease||2.5)-0.15);next.interval=Math.max(1,old.interval?Math.round(old.interval*1.2):1);next.dueAt=Date.now()+next.interval*day;}else if(rating==='good'){next.reps=(old.reps||0)+1;next.ease=Math.min(3.3,(old.ease||2.5)+0.05);next.interval=old.interval?Math.max(2,Math.round(old.interval*next.ease)):3;next.dueAt=Date.now()+next.interval*day;}else{next.reps=(old.reps||0)+1;next.ease=Math.min(3.5,(old.ease||2.5)+0.15);next.interval=old.interval?Math.max(4,Math.round(old.interval*next.ease*1.3)):7;next.dueAt=Date.now()+next.interval*day;}reviews[card.id]=next;set(UPI_REVIEW_PREFIX+block,reviews);showToast(rating==='again'?'Kartu akan diulang 10 menit lagi':`Kartu dijadwalkan ${next.interval} hari lagi`);upiRenderScoped(block,upiPickNextCardForBlock(block));}
function upiOpenBlock(block){if(!UPI_BLOCKS.some(b=>b.id===block))return;upiSelectedBlock=block;localStorage.setItem(UPI_BLOCK_KEY,block);upiEnsureDetailPages();show(upiDetailId(block));}

function upiRenderMemory(){const cards=upiCardsForBlock(upiSelectedBlock),reviews=upiEnsureReviews(),now=Date.now();const counts={again:0,hard:0,good:0,easy:0},due=cards.filter(c=>upiDue(c,reviews[c.id],now)).length;Object.values(reviews).forEach(r=>{if(r.lastRating&&counts[r.lastRating]!==undefined)counts[r.lastRating]++;});const dueEl=$('upiDueCount');if(dueEl)dueEl.textContent=due;const bars=$('upiMemoryBars');if(bars)bars.innerHTML=[['again',counts.again,'Salah'],['hard',counts.hard,'Sulit'],['good',counts.good,'Ingat'],['easy',counts.easy,'Mudah']].map(x=>`<div class="upi-memory-bar"><b>${x[1]}</b><small>${x[2]}</small></div>`).join('');const list=$('upiReviewList');if(!list)return;const ranked=cards.map(card=>({card,r:reviews[card.id]})).sort((a,b)=>{const ad=upiDue(a.card,a.r,now),bd=upiDue(b.card,b.r,now);if(ad!==bd)return ad?-1:1;return(a.r.dueAt||0)-(b.r.dueAt||0);});list.innerHTML=ranked.map(({card,r})=>`<div class="upi-review-item"><div class="mini-thumb"><img src="${card.image}" alt=""></div><div><b>${esc(card.answer)}</b><small>${esc(card.topic)} • ${r.reps||0}× direview</small></div><span class="upi-review-due">${upiDue(card,r,now)?'ULANG SEKARANG':upiFormatDue(r.dueAt)}</span></div>`).join('');}
function upiRenderCard(card){upiCurrentCard=card||upiPickNextCard();upiCardRevealed=false;const cards=upiCardsForBlock(upiSelectedBlock);const idx=Math.max(1,cards.findIndex(c=>c.id===upiCurrentCard?.id)+1);if($('upiCardIndex'))$('upiCardIndex').textContent=upiCurrentCard?`Kartu ${idx} / ${cards.length}`:'Belum ada kartu';if($('upiCardTopic'))$('upiCardTopic').textContent=upiCurrentCard?upiCurrentCard.topic:'Belum tersedia';if($('upiFlashImage')){$('upiFlashImage').src=upiCurrentCard?.image||'assets/flashcards/heart.svg';$('upiFlashImage').alt=upiCurrentCard?`Ilustrasi ${upiCurrentCard.topic}`:'Belum ada kartu';}if($('upiFlashPrompt'))$('upiFlashPrompt').textContent=upiCurrentCard?.prompt||'Belum ada kartu untuk blok ini.';if($('upiFlashAnswer'))$('upiFlashAnswer').textContent=upiCurrentCard?.answer||'—';if($('upiFlashExplanation'))$('upiFlashExplanation').textContent=upiCurrentCard?.explanation||'Tambahkan bank flash card untuk blok ini.';if($('upiAnswerWrap'))$('upiAnswerWrap').hidden=true;if($('upiRating'))$('upiRating').hidden=!upiCurrentCard;const reveal=$('upiRevealBtn');if(reveal){reveal.hidden=!upiCurrentCard;reveal.disabled=!upiCurrentCard;reveal.textContent='Buka jawaban';}const hint=document.querySelector('.upi-image-hint');if(hint)hint.textContent=upiCurrentCard?'TEBAK DULU':'BELUM ADA KARTU';upiRenderMemory();}
function upiReveal(){if(!upiCurrentCard||upiCardRevealed)return;upiCardRevealed=true;if($('upiAnswerWrap'))$('upiAnswerWrap').hidden=false;if($('upiRating'))$('upiRating').hidden=false;const reveal=$('upiRevealBtn');if(reveal)reveal.hidden=true;const hint=document.querySelector('.upi-image-hint');if(hint)hint.textContent='JAWABAN TERBUKA';}
function upiRate(rating){if(!upiCurrentCard||!upiCardRevealed)return;try{addXP(5,"Kartu UPI",{kind:"upi",ref:"upi:"+upiCurrentCard.id,block:upiSelectedBlock});}catch(e){}const reviews=upiEnsureReviews(),old=reviews[upiCurrentCard.id]||{reps:0,interval:0,ease:2.5,lapses:0};const next={...old,lastRating:rating};const day=86400000;if(rating==='again'){next.lapses=(old.lapses||0)+1;next.reps=0;next.interval=0;next.ease=Math.max(1.3,(old.ease||2.5)-0.2);next.dueAt=Date.now()+10*60000;}else if(rating==='hard'){next.reps=(old.reps||0)+1;next.ease=Math.max(1.5,(old.ease||2.5)-0.15);next.interval=Math.max(1,old.interval?Math.round(old.interval*1.2):1);next.dueAt=Date.now()+next.interval*day;}else if(rating==='good'){next.reps=(old.reps||0)+1;next.ease=Math.min(3.3,(old.ease||2.5)+0.05);next.interval=old.interval?Math.max(2,Math.round(old.interval*next.ease)):3;next.dueAt=Date.now()+next.interval*day;}else{next.reps=(old.reps||0)+1;next.ease=Math.min(3.5,(old.ease||2.5)+0.15);next.interval=old.interval?Math.max(4,Math.round(old.interval*next.ease*1.3)):7;next.dueAt=Date.now()+next.interval*day;}reviews[upiCurrentCard.id]=next;upiSaveReviews(reviews);showToast(rating==='again'?'Kartu akan diulang 10 menit lagi':`Kartu dijadwalkan ${next.interval} hari lagi`);upiRenderCard(upiPickNextCard());}

const CLINED_UAB_BLOCKS=[
  ['BM1','🦴'],['BM2','🧬'],['HNC','👂'],['MP1','🩺'],['MP2','💊'],['MPT','🧪'],
  ['MUSKULOSKELETAL','<img src="./assets/MUSKULOSKELETAL.png" alt="MUSKULOSKELETAL">'],['RESPIRATORY','<img src="./assets/RESPIRASI.png" alt="RESPIRATORY">'],['KARDIOLOGI','<img src="./assets/CARDIOLOGY.png" alt="KARDIOLOGI">'],['HEMATOLOGI','<img src="./assets/HEMATOLOGI.png" alt="HEMATOLOGI">'],['GIT','<img src="./assets/GASTRO.png" alt="GIT">'],['FORENSIK','🔎'],
  ['GINJAL','<img src="./assets/GINJAL.png" alt="GINJAL">'],['ENDOKRINE','🧪'],['REPRODUKSI','<img src="./assets/REPRODUKSI.png" alt="REPRODUKSI">'],['SSP','🧠'],['PANCA INDRA','👁️'],['KEDKOM','🩺'],['KEDKEL','👨‍👩‍👧‍👦'],['MULSIS','🧬']
];
const CLINED_MATERIAL_URLS={
  'GINJAL':'https://drive.google.com/drive/folders/1kLKbjFQ4Gxk3GT64FTH-CXFmuK8MrWD2?usp=drive_link',
  'KEDKOM':'https://drive.google.com/drive/folders/19natRdSWTwk3ms0FbGlQA8Tmnv2YgwJE?usp=drive_link',
  'KEDKEL':'https://drive.google.com/drive/folders/178ZCkcMlcOAf0IqChOeEdiE3ci41HsV9',
  'PANCA INDRA':'https://app.notion.com/p/PANCA-INDRA-3846dad3e946802d8f4ad7f4c6dc042f?source=copy_link',
  'MUSKULOSKELETAL':'https://app.notion.com/p/MUSKULOSKELETAL-20e6dad3e9468010acd0e9083337e13e?pvs=39',
  'RESPIRATORY':'https://app.notion.com/p/RESPIRATORY-2a16dad3e94680e6824fd1aa0e6b4ee2?pvs=39',
  'KARDIOLOGI':'https://app.notion.com/p/KARDIOVASKULAR-2706dad3e94680719f45cf8c6c32dec9?pvs=39',
  'HEMATOLOGI':'https://app.notion.com/p/HEMATOLOGI-3046dad3e946807f9eabf61028a13e0c?pvs=39',
  'GIT':'https://app.notion.com/p/GIT-1d96dad3e946806084f0d01b78e2d2ab?pvs=39',
  'SSP':'https://app.notion.com/p/NEUROPSIKIATRI-3846dad3e94680bba27bdfa0450088d4?pvs=39'
};
function renderMaterialsPage(){
  const grid=document.getElementById('materialsBlockGrid'); if(!grid)return;
  grid.innerHTML='<p style="padding:16px;opacity:.5;font-size:13px">Memuat materi…</p>';
  fetch('/api/materials',{credentials:'same-origin'}).then(r=>r.ok?r.json():Promise.reject()).then(data=>{
    const liveUrls=Object.fromEntries((data.materials||[]).map(x=>[String(x.block).toUpperCase(),x.url]));
    const mergedUrls=Object.assign({},CLINED_MATERIAL_URLS,liveUrls);
    const semesterGroups=[[1,0,3],[2,3,6],[3,6,9],[4,9,12],[5,12,15],[6,15,17],[7,17,20]];
    grid.innerHTML=semesterGroups.map(([semester,start,end])=>{
      const cards=CLINED_UAB_BLOCKS.slice(start,end).map(([name,icon],offset)=>{
        const i=start+offset,url=mergedUrls[name];
        return `<button type="button" class="material-block-card${url?' has-material':''}" data-material-block="${esc(name)}" ${url?'':'aria-disabled="true"'}>
          <span class="material-block-number">${String(i+1).padStart(2,'0')}</span><span class="material-block-icon">${icon}</span>
          <span class="material-block-copy"><b>${esc(name)}</b><small>${url?'Materi tersedia':'Materi belum tersedia'}</small></span>
        </button>`;
      }).join('');
      return `<section class="materials-semester" aria-labelledby="materialsSemester${semester}"><div class="materials-semester-divider" id="materialsSemester${semester}"><span>SEMESTER ${semester}</span></div><div class="materials-semester-track">${cards}</div></section>`;
    }).join('');
    document.getElementById('materialsBlockCount')?.replaceChildren(document.createTextNode(`${CLINED_UAB_BLOCKS.length} Blok`));
    grid.querySelectorAll('[data-material-block]').forEach(btn=>btn.addEventListener('click',()=>{
      const name=btn.dataset.materialBlock,url=mergedUrls[name];
      if(url){window.open(url,'_blank','noopener,noreferrer');return;}
      showToast(`Materi ${name} belum tersedia.`);
    }));
  }).catch(()=>{
    const semesterGroups=[[1,0,3],[2,3,6],[3,6,9],[4,9,12],[5,12,15],[6,15,17],[7,17,20]];
    grid.innerHTML=semesterGroups.map(([semester,start,end])=>{
      const cards=CLINED_UAB_BLOCKS.slice(start,end).map(([name,icon],offset)=>{
        const i=start+offset,url=CLINED_MATERIAL_URLS[name];
        return `<button type="button" class="material-block-card${url?' has-material':''}" data-material-block="${esc(name)}" ${url?'':'aria-disabled="true"'}>
          <span class="material-block-number">${String(i+1).padStart(2,'0')}</span><span class="material-block-icon">${icon}</span>
          <span class="material-block-copy"><b>${esc(name)}</b><small>${url?'Materi tersedia':'Materi belum tersedia'}</small></span>
        </button>`;
      }).join('');
      return `<section class="materials-semester" aria-labelledby="materialsSemester${semester}"><div class="materials-semester-divider" id="materialsSemester${semester}"><span>SEMESTER ${semester}</span></div><div class="materials-semester-track">${cards}</div></section>`;
    }).join('');
    document.getElementById('materialsBlockCount')?.replaceChildren(document.createTextNode(`${CLINED_UAB_BLOCKS.length} Blok`));
    grid.querySelectorAll('[data-material-block]').forEach(btn=>btn.addEventListener('click',()=>{
      const name=btn.dataset.materialBlock,url=CLINED_MATERIAL_URLS[name];
      if(url){window.open(url,'_blank','noopener,noreferrer');return;}
      showToast(`Materi ${name} belum tersedia.`);
    }));
  });
}

function upiOpenCreateQuestion(defaultBlock){
  const modal=$('upiCreateQuestionModal'),form=$('upiCreateQuestionForm'); if(!modal||!form)return;
  const blockSelect=$('upiCreateBlock');
  if(blockSelect){blockSelect.value=UPI_BLOCKS.some(b=>b.id===defaultBlock)?defaultBlock:(upiSelectedBlock||'SSP');}
  form.reset();
  if(blockSelect)blockSelect.value=UPI_BLOCKS.some(b=>b.id===defaultBlock)?defaultBlock:(upiSelectedBlock||'SSP');
  const preview=$('upiCreateImagePreview');if(preview){preview.hidden=true;preview.innerHTML='<img alt="Preview gambar soal">';}
  modal.hidden=false;modal.setAttribute('aria-hidden','false');
}
function upiCloseCreateQuestion(){const modal=$('upiCreateQuestionModal');if(modal){modal.hidden=true;modal.setAttribute('aria-hidden','true');}}
function upiReadImageAsDataUrl(file){return new Promise((resolve,reject)=>{if(!file)return reject(new Error('Pilih gambar terlebih dahulu.'));if(!file.type.startsWith('image/'))return reject(new Error('File harus berupa gambar.'));if(file.size>8*1024*1024)return reject(new Error('Ukuran gambar maksimal 8 MB.'));const reader=new FileReader();reader.onerror=()=>reject(new Error('Gagal membaca gambar.'));reader.onload=()=>{const img=new Image();img.onload=()=>{const max=900,scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));const w=Math.max(1,Math.round(img.naturalWidth*scale)),h=Math.max(1,Math.round(img.naturalHeight*scale));const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,w,h);resolve(canvas.toDataURL('image/jpeg',.7));};img.onerror=()=>reject(new Error('Gambar tidak valid.'));img.src=reader.result;};reader.readAsDataURL(file);});}
function upiSaveCreatedQuestion(){
  const block=$('upiCreateBlock')?.value,material=$('upiCreateMaterial')?.value,imageFile=$('upiCreateImage')?.files?.[0],prompt=$('upiCreateQuestion')?.value.trim(),answer=$('upiCreateAnswer')?.value.trim();
  if(!block||!material||!imageFile||!prompt||!answer){showToast('Lengkapi gambar, question, dan answer.');return;}
  upiReadImageAsDataUrl(imageFile).then(async image=>{
    const card={id:`upi-custom-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,block,material,topic:'Custom Question',image,prompt,answer,explanation:'Pertanyaan buatan pengguna.'};
    await upiLoadCustomCards();
    const cards=upiGetCustomCards();cards.push(card);
    try{await upiSaveCustomCards(cards);}catch(e){showToast('Gagal menyimpan question: ruang penyimpanan browser tidak cukup. Coba gambar yang lebih kecil atau hapus data situs lama.',true);return;}
    const verify=upiGetCustomCards().some(c=>c.id===card.id);
    if(!verify){showToast('Gagal menyimpan question. Coba lagi atau hapus question lama.',true);return;}
    upiCloseCreateQuestion();upiRenderBlockSelector();upiEnsureDetailPages();UPI_BLOCKS.forEach(b=>{const root=upiPageEl(b.id);if(root)upiBuildDetailPage(b);});if(upiSelectedBlock===block){const m=material;upiEnsureMaterialPagesHost();upiBuildMaterialPage(block,m);showToast('Question berhasil disimpan dan masuk ke deck '+m+'.');}else showToast('Question berhasil disimpan.');
  }).catch(err=>showToast(err?.message||'Gagal menyimpan gambar.'));
}
async function initUpiFlashcards(){if(!$('upiPage'))return;await upiLoadCustomCards();upiRenderBlockSelector();upiEnsureDetailPages();}

if($("openUabPage"))$("openUabPage").onclick=()=>{syncUabStats();show("uabPage");if(typeof window.setFloatingNavActive==="function")window.setFloatingNavActive("uab");};
if($("openMaterialsPage"))$("openMaterialsPage").onclick=()=>{renderMaterialsPage();show("materialsPage");};
if($("backFromMaterials"))$("backFromMaterials").onclick=()=>show("home");
if($("openUpiPage"))$("openUpiPage").onclick=async()=>{await initUpiFlashcards();show("upiPage");};
if($("closeUpiCreateQuestion"))$("closeUpiCreateQuestion").onclick=upiCloseCreateQuestion;
if($("closeUpiZoom"))$("closeUpiZoom").onclick=upiCloseImageZoom;document.querySelector('[data-close-upi-zoom]')?.addEventListener('click',upiCloseImageZoom);
if($("closeUpiEditQuestion"))$("closeUpiEditQuestion").onclick=upiCloseEditQuestion;document.querySelector('[data-close-upi-edit]')?.addEventListener('click',upiCloseEditQuestion);
if($("upiEditQuestionForm"))$("upiEditQuestionForm").addEventListener('submit',e=>{e.preventDefault();upiSaveEditedQuestion();});
if($("deleteUpiQuestion"))$("deleteUpiQuestion").onclick=()=>upiDeleteQuestion($("upiEditId")?.value);
if($("upiEditImage"))$("upiEditImage").addEventListener('change',()=>{const f=$("upiEditImage").files?.[0],pv=$("upiEditImagePreview");if(!f){pv.hidden=true;return;}pv.innerHTML=`<img alt="Preview gambar" src="${URL.createObjectURL(f)}">`;pv.hidden=false;});
document.querySelector('[data-close-upi-question-modal]')?.addEventListener('click',upiCloseCreateQuestion);
if($("upiCreateQuestionForm"))$("upiCreateQuestionForm").addEventListener('submit',e=>{e.preventDefault();upiSaveCreatedQuestion();});
if($("upiCreateImage"))$("upiCreateImage").addEventListener('change',()=>{const file=$("upiCreateImage").files?.[0],preview=$("upiCreateImagePreview");if(!preview)return;if(!file){preview.hidden=true;return;}const url=URL.createObjectURL(file);preview.innerHTML=`<img src="${url}" alt="Preview gambar soal">`;preview.hidden=false;});
if($("backFromUab"))$("backFromUab").onclick=()=>show("home");
if($("backFromUpi"))$("backFromUpi").onclick=()=>show("home");
if($("openBlokBm1"))$("openBlokBm1").onclick=()=>{setCurrentBlockId("BM1");show("blokBm1Page");};
if($("openBlokBm2"))$("openBlokBm2").onclick=()=>{setCurrentBlockId("BM2");show("blokBm2Page");};
if($("openBlokHnc"))$("openBlokHnc").onclick=()=>{setCurrentBlockId("HNC");show("blokHncPage");};
if($("openBlokMp1"))$("openBlokMp1").onclick=()=>{setCurrentBlockId("MP1");show("blokMp1Page");};
if($("openBlokMp2"))$("openBlokMp2").onclick=()=>{setCurrentBlockId("MP2");show("blokMp2Page");};
if($("openBlokMpt"))$("openBlokMpt").onclick=()=>{setCurrentBlockId("MPT");show("blokMptPage");};
if($("openBlokMuskuloskeletal"))$("openBlokMuskuloskeletal").onclick=()=>{setCurrentBlockId("MUSKULOSKELETAL");show("blokMuskuloskeletalPage");};
if($("backFromBm1"))$("backFromBm1").onclick=()=>show("uabPage");
if($("backFromBm2"))$("backFromBm2").onclick=()=>show("uabPage");
if($("backFromHnc"))$("backFromHnc").onclick=()=>show("uabPage");
if($("backFromMp1"))$("backFromMp1").onclick=()=>show("uabPage");
if($("backFromMp2"))$("backFromMp2").onclick=()=>show("uabPage");
if($("backFromMpt"))$("backFromMpt").onclick=()=>show("uabPage");
if($("backFromMuskuloskeletal"))$("backFromMuskuloskeletal").onclick=()=>show("uabPage");
if($("openBlokRespiratory"))$("openBlokRespiratory").onclick=()=>{setCurrentBlockId("RESPIRATORY");show("blokRespiratoryPage");};
if($("backFromRespiratory"))$("backFromRespiratory").onclick=()=>show("uabPage");
if($("openBlokKardiologi"))$("openBlokKardiologi").onclick=()=>{setCurrentBlockId("KARDIOLOGI");show("blokKardiologiPage");};
if($("backFromKardiologi"))$("backFromKardiologi").onclick=()=>show("uabPage");
if($("openBlokHematologi"))$("openBlokHematologi").onclick=()=>{setCurrentBlockId("HEMATOLOGI");show("blokHematologiPage");};
if($("backFromHematologi"))$("backFromHematologi").onclick=()=>show("uabPage");
if($("openBlokGit"))$("openBlokGit").onclick=()=>{setCurrentBlockId("GIT");show("blokGitPage");};
if($("openBlokGinjal"))$("openBlokGinjal").onclick=()=>{setCurrentBlockId("GINJAL");show("blokGinjalPage");};
if($("backFromGit"))$("backFromGit").onclick=()=>show("uabPage");
if($("backFromGinjal"))$("backFromGinjal").onclick=()=>show("uabPage");
if($("openBlokSsp"))$("openBlokSsp").onclick=()=>{setCurrentBlockId("SSP");show("blokSspPage");};
if($("backFromSsp"))$("backFromSsp").onclick=()=>show("uabPage");
if($("openBlokPancaIndra"))$("openBlokPancaIndra").onclick=()=>{setCurrentBlockId("PANCA INDRA");show("blokPancaIndraPage");};
if($("backFromPancaIndra"))$("backFromPancaIndra").onclick=()=>show("uabPage");
if($("openBlokEndokrine"))$("openBlokEndokrine").onclick=()=>{setCurrentBlockId("ENDOKRINE");show("blokEndokrinePage");};
if($("backFromEndokrine"))$("backFromEndokrine").onclick=()=>show("uabPage");
if($("openBlokReproduksi"))$("openBlokReproduksi").onclick=()=>{setCurrentBlockId("REPRODUKSI");show("blokReproduksiPage");};
if($("backFromReproduksi"))$("backFromReproduksi").onclick=()=>show("uabPage");
if($("openBlokForensik"))$("openBlokForensik").onclick=()=>{setCurrentBlockId("FORENSIK");show("blokForensikPage");};
if($("backFromForensik"))$("backFromForensik").onclick=()=>show("uabPage");
if($("openBlokKedkom"))$("openBlokKedkom").onclick=()=>{setCurrentBlockId("KEDKOM");show("blokKedkomPage");};
if($("backFromKedkom"))$("backFromKedkom").onclick=()=>show("uabPage");
if($("openBlokKedkel"))$("openBlokKedkel").onclick=()=>{setCurrentBlockId("KEDKEL");show("blokKedkelPage");};
if($("backFromKedkel"))$("backFromKedkel").onclick=()=>show("uabPage");
if($("openBlokMulsis"))$("openBlokMulsis").onclick=()=>{setCurrentBlockId("MULSIS");show("blokMulsisPage");};
document.querySelectorAll(".uab-node.locked-node").forEach(node=>node.addEventListener("click",()=>{if(!node.classList.contains("active-node"))showToast(`${node.querySelector("b")?.textContent||"Blok"} belum tersedia. Import bank soal untuk mengaktifkan blok ini.`);}));
if($("backFromMulsis"))$("backFromMulsis").onclick=()=>show("uabPage");
if($("studyToolsBtn"))$("studyToolsBtn").onclick=()=>{renderDailyMission();show("studyTools")};
if($("smartReviewBtn"))$("smartReviewBtn").onclick=()=>{renderSmartReview();show("smartReview")};
if($("smartReviewToolBtn"))$("smartReviewToolBtn").onclick=()=>{renderSmartReview();show("smartReview")};
if($("smartReviewStartBtn"))$("smartReviewStartBtn").onclick=startSmartReview;
if($("dashboardStatScope"))$("dashboardStatScope").addEventListener("change",()=>{
  setDashboardBlock($("dashboardStatScope").value);
  renderDashboardBlockOptions();
  renderHomeClinicalDashboard();renderClinicalDashboard();
});
if($("dashboardDetailStatScope"))$("dashboardDetailStatScope").addEventListener("change",()=>{
  setDashboardBlock($("dashboardDetailStatScope").value);
  renderDashboardBlockOptions();
  renderHomeClinicalDashboard();renderClinicalDashboard();
});
async function confirmResetBlock(){
  const block=currentBlockStatsScope();
  if(await clinedConfirm({title:"Reset statistik blok ini?",lines:[`Statistik grafik untuk **${blockLabel(block)}** akan direset. Statistik blok lain tidak berubah.`],ok:"Reset",tone:"danger"})) resetCurrentBlockStatistics();
}
if($("resetBlockStatsBtn"))$("resetBlockStatsBtn").onclick=confirmResetBlock;
if($("resetDetailBlockStatsBtn"))$("resetDetailBlockStatsBtn").onclick=confirmResetBlock;
if($("clinicalDashboardBtn"))$("clinicalDashboardBtn").onclick=()=>{
  if($("homeClinicalDashboard"))$("homeClinicalDashboard").hidden=false;
  setDashboardBlock(getLastWorkedBlock());
  renderHomeClinicalDashboard();
  renderClinicalDashboard();
  show("clinicalDashboard");
};
if($("openClinicalDashboard"))$("openClinicalDashboard").onclick=()=>{renderClinicalDashboard();show("clinicalDashboard")};
if($("minimizeClinicalDashboard"))$("minimizeClinicalDashboard").onclick=()=>{
  const body=$("homeClinicalDashboardBody"),btn=$("minimizeClinicalDashboard");
  if(!body)return;
  const collapsed=!body.hidden;
  body.hidden=collapsed;
  btn.textContent=collapsed?"+":"−";
  btn.title=collapsed?"Besarkan dashboard":"Kecilkan dashboard";
  btn.setAttribute("aria-label",btn.title);
};
if($("closeClinicalDashboard"))$("closeClinicalDashboard").onclick=()=>{
  const card=$("homeClinicalDashboard");
  if(card)card.hidden=true;
};
if($("flashcardsBtn"))$("flashcardsBtn").onclick=initFlashcards;
if($("bookmarkDrillBtn"))$("bookmarkDrillBtn").onclick=startBookmarkDrill;
if($("smart10Btn"))$("smart10Btn").onclick=startSmart10;
function openGiveDiamondAllDialog(amount, initialNote=''){
  return new Promise(resolve=>{
    const layer=document.createElement('div');
    layer.className='cdlg-layer';
    const amtText=amount.toLocaleString('id-ID');
    layer.innerHTML=`<div class="cdlg-card" role="dialog" aria-modal="true" aria-labelledby="dgbDlgT" data-tone="info">
      <div class="cdlg-head"><span class="cdlg-ico" aria-hidden="true">💎</span><h3 class="cdlg-title" id="dgbDlgT">Berikan +${amtText} 💎 ke semua member online?</h3></div>
      <div class="cdlg-body">
        <p>Hanya member yang terdeteksi sedang <b>online</b> saat ini yang akan menerima tambahan diamond dan notifikasi dari atas.</p>
        <div class="dgb-dialog-field">
          <div class="dgb-dialog-label"><label for="dgbDialogNote">Kata-kata / Pesan (opsional)</label><span id="dgbDialogCount">0/240</span></div>
          <textarea id="dgbDialogNote" class="dgb-dialog-input" rows="3" maxlength="240" placeholder="Tulis kata-kata buat member online… (contoh: Semangat belajar UAB ya!)"></textarea>
        </div>
      </div>
      <div class="cdlg-actions">
        <button type="button" class="secondary cdlg-cancel">Batal</button>
        <button type="button" class="primary cdlg-ok" data-tone="info">💎 Kirim ke yang online</button>
      </div>
    </div>`;
    const ta=layer.querySelector('#dgbDialogNote');
    const cnt=layer.querySelector('#dgbDialogCount');
    const syncCnt=()=>{ if(cnt&&ta) cnt.textContent=`${ta.value.length}/240`; };
    if(ta){ ta.value=String(initialNote||'').slice(0,240); syncCnt(); ta.addEventListener('input',syncCnt); }
    const prevFocus=document.activeElement;
    let done=false;
    const finish=res=>{
      if(done)return; done=true;
      document.removeEventListener('keydown',onKey,true);
      layer.classList.remove('show');
      setTimeout(()=>{layer.remove();try{prevFocus?.focus?.();}catch{}},240);
      resolve(res);
    };
    const onKey=e=>{
      if(e.key==='Escape'){e.preventDefault();finish(null);}
      else if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();finish({note:(ta?.value||'').trim()});}
    };
    layer.addEventListener('click',e=>{
      if(e.target.closest('.cdlg-ok')) return finish({note:(ta?.value||'').trim()});
      if(e.target.closest('.cdlg-cancel')||e.target===layer) return finish(null);
    });
    document.addEventListener('keydown',onKey,true);
    document.body.appendChild(layer);
    requestAnimationFrame(()=>{layer.classList.add('show');ta?.focus({preventScroll:true});if(ta)ta.setSelectionRange(ta.value.length,ta.value.length);});
  });
}
async function runAdminGiveDiamondAllCommand(rawQuery){
  const me=typeof authCurrentUser==='function'?authCurrentUser():null;
  if(!me||me.role!=='admin')return false;
  const restRaw=rawQuery.replace(/^\/givediamondtoall\b/i,'').trim();
  const match=restRaw.match(/^([^\s]+)(?:\s+([\s\S]+))?$/);
  const amtClean=match?match[1].replace(/[.,_]+/g,''):'';
  if(!/^\d+$/.test(amtClean)){
    showToast('Format: /givediamondtoall <nominal> [pesan opsional] (contoh: /givediamondtoall 500 Semangat!)');
    return true;
  }
  const amount=Number(amtClean);
  if(!Number.isSafeInteger(amount)||amount<1||amount>1000000){
    showToast('Nominal diamond harus 1 – 1.000.000.');
    return true;
  }
  const inlineNote=match&&match[2]?match[2].trim():'';
  const confirmed=await openGiveDiamondAllDialog(amount, inlineNote);
  if(!confirmed)return true;
  const note=String(confirmed.note||'').trim().slice(0,240);
  const input=$('homeQuestionSearch');
  if(input)input.value='';
  try{
    const res=await fetch('/api/admin/diamonds/give-all',{
      method:'POST',credentials:'same-origin',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({amount, note})
    });
    const data=await res.json().catch(()=>({}));
    if(!res.ok)throw Error(data.error||'Gagal membagikan diamond.');
    const meUser = typeof authCurrentUser === 'function' ? authCurrentUser()?.username || '' : '';
    window.CLINED_CARDS?.onAdminGrant?.({id:data.id,scope:'all',amount:data.amount||amount,recipients:data.recipients,note:data.note??note,byUsername:data.byUsername||meUser});
  }catch(err){
    showToast(err?.message||'Gagal membagikan diamond.');
  }
  return true;
}
function openHomeQuestionSearch(){
  const input = $("homeQuestionSearch");
  const rawQuery = String(input?.value || "").trim();
  const me = typeof authCurrentUser === "function" ? authCurrentUser() : null;
  if (me?.role === "admin" && /^\/givediamondtoall(?:\s|$)/i.test(rawQuery)) {
    runAdminGiveDiamondAllCommand(rawQuery);
    return;
  }
  const target = $("librarySearch");
  if (target) target.value = rawQuery;
  if ($("libraryBank")) $("libraryBank").value = "all";
  window.__clinedReviewBankId = null;
  show("library");
  window.scrollTo({ top: 0, behavior: "instant" });
  renderLibrary();
}

if ($("homeQuestionSearchBtn"))
  $("homeQuestionSearchBtn").addEventListener("click", openHomeQuestionSearch);
if ($("homeQuestionSearch"))
  $("homeQuestionSearch").addEventListener("keydown", e => {
    if (e.key === "Enter") {
      e.preventDefault();
      openHomeQuestionSearch();
    }
  });

let librarySearchDebounce = null;
if($("libraryBtn"))$("libraryBtn").onclick=()=>{renderLibrary();show("library");setTimeout(()=>$("librarySearch")?.focus(),120)};
if($("reviewLibraryBtn"))$("reviewLibraryBtn").onclick=()=>{if($("librarySearch"))$("librarySearch").value="";if($("libraryBank"))$("libraryBank").value="all";renderLibrary();show("library")};
if($("librarySearch"))$("librarySearch").addEventListener("input",()=>{clearTimeout(librarySearchDebounce);librarySearchDebounce=setTimeout(renderLibrary,180);});
if($("libraryBank"))$("libraryBank").addEventListener("change",renderLibrary);
if($("flashRevealBtn"))$("flashRevealBtn").onclick=()=>{ENH.flashShown=!ENH.flashShown;renderFlashcard()};
if($("flashNextBtn"))$("flashNextBtn").onclick=()=>{if(!ENH.flash.length)return;ENH.flashPos=(ENH.flashPos+1)%ENH.flash.length;ENH.flashShown=false;renderFlashcard()};
if($("flashPrevBtn"))$("flashPrevBtn").onclick=()=>{if(!ENH.flash.length)return;ENH.flashPos=(ENH.flashPos-1+ENH.flash.length)%ENH.flash.length;ENH.flashShown=false;renderFlashcard()};
document.querySelectorAll("[data-study-home]").forEach(b=>b.onclick=()=>show("studyTools"));
syncAbilityCatalog();
renderDailyStreak();
renderDailyMission();
renderHomeClinicalDashboard();

if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(r=>r&&r.update()).catch(()=>{}));

syncNavVisibility();


function componentProgress(component){
  const qstats=get(KEY.qstats,{}), totals=abilityQuestionTotals('all');
  let answered=0, correct=0;
  for(const st of Object.values(qstats||{})){
    if(st?.primary!==component) continue;
    answered+=Number(st.attempts||0);
    correct+=Number(st.correct||0);
  }
  return {answered,correct,total:Number(totals[component]||0),accuracy:answered?Math.round(correct/answered*100):0};
}


/* Server-backed account security. Legacy device-only auth keys are retained only for safe migration/export filtering. */
const CLINED_AUTH_CONFIG={mode:'online',apiBaseUrl:'',endpoints:{}};
const AUTH_USERS_KEY='clined_auth_users_v1';
const AUTH_SESSION_KEY='clined_auth_session_v1';
let authBusy=false;

const ACCOUNT_KEY='clined_account_profile';
const ACCOUNT_AVATARS=['R','C','🧑‍⚕️','🩺','🧠','✚','A','M'];
function getAccount(){
  const name=get(KEY.characterName,'')||'';
  const saved=get(ACCOUNT_KEY,null);
  if(saved && typeof saved==='object') return {...saved,name:saved.name||name};
  const username=name?name.replace(/\s+/g,'').slice(0,24):'';
  return {name,username,avatar:name?name.trim().charAt(0).toUpperCase():'R'};
}
function renderLegacyAccountFields(){
  const a=getAccount();
  const nameEl=$('accountName'),userEl=$('accountUsername'),avatar=$('accountAvatar');
  if(nameEl)nameEl.value=a.name||''; if(userEl)userEl.value=a.username||''; if(avatar)avatar.textContent=a.avatar||'R';
}
async function saveAccount(){
  const name=String($('accountName')?.value||'').trim().slice(0,40);
  const username=String($('accountUsername')?.value||'').trim().slice(0,24);
  if(name.length<2){showToast('Nama minimal 2 karakter');return;}
  try{
    const data=await authApi('/profile',{method:'PATCH',body:JSON.stringify({name,username})});
    authServerUser=data.user;authSyncProfile(authServerUser);renderAccount();
    if(typeof beep==='function')beep('correct');showToast('Profil berhasil disimpan.');
  }catch(error){showToast(error?.message||'Profil tidak dapat disimpan.');}
}
const avatarCropState={mode:'avatar',img:null,w:0,h:0,stageW:260,stageH:260,zoom:1,x:0,y:0,dragging:false,sx:0,sy:0,ox:0,oy:0,busy:false};
function clampAvatarCrop(){
  const s=avatarCropState;
  if(!s.img)return;
  const base=Math.max(s.stageW/s.w,s.stageH/s.h);
  const scale=base*s.zoom;
  const dw=s.w*scale,dh=s.h*scale;
  const maxX=Math.max(0,(dw-s.stageW)/2),maxY=Math.max(0,(dh-s.stageH)/2);
  s.x=Math.max(-maxX,Math.min(maxX,s.x));
  s.y=Math.max(-maxY,Math.min(maxY,s.y));
}
function paintAvatarCrop(){
  const s=avatarCropState,imgEl=$('avatarCropImg'),zVal=$('avatarCropZoomVal');
  if(!imgEl||!s.img)return;
  clampAvatarCrop();
  const base=Math.max(s.stageW/s.w,s.stageH/s.h),scale=base*s.zoom;
  const dw=s.w*scale,dh=s.h*scale;
  imgEl.style.width=`${dw}px`;
  imgEl.style.height=`${dh}px`;
  imgEl.style.transform=`translate(${s.x}px, ${s.y}px)`;
  if(zVal)zVal.textContent=`${Number(s.zoom).toFixed(1)}×`;
}
function closeAvatarCropModal(){
  const modal=$('avatarCropModal');
  if(modal){modal.hidden=true;modal.setAttribute('aria-hidden','true');}
  avatarCropState.img=null;avatarCropState.dragging=false;
}
function openAvatarCropModal(file,mode='avatar'){
  if(!file||!file.type||!/^image\/(jpeg|png|webp)$/i.test(file.type)){showToast('Pilih gambar JPG, PNG, atau WebP.');return;}
  if(file.size>12*1024*1024){showToast('Ukuran file maksimal 12 MB.');return;}
  const reader=new FileReader();
  reader.onerror=()=>showToast('Gagal membaca file gambar.');
  reader.onload=()=>{
    const img=new Image();
    img.onerror=()=>showToast('File gambar tidak valid.');
    img.onload=()=>{
      const modal=$('avatarCropModal'),stageEl=$('avatarCropStage'),imgEl=$('avatarCropImg'),zoomEl=$('avatarCropZoom'),titleEl=$('avatarCropTitle');
      if(!modal||!stageEl||!imgEl)return;
      const isBanner=mode==='banner';
      stageEl.classList.toggle('is-banner',isBanner);
      if(titleEl)titleEl.textContent=isBanner?'Atur background chat':'Atur posisi foto';
      const descEl=titleEl?.nextElementSibling;
      if(descEl)descEl.textContent=isBanner?'Geser dan atur zoom untuk background profil chat ala Discord.':'Geser foto dan atur zoom agar pas di dalam lingkaran.';
      modal.hidden=false;modal.setAttribute('aria-hidden','false');
      const rect=stageEl.getBoundingClientRect();
      avatarCropState.mode=mode;
      avatarCropState.stageW=Math.max(200,Math.round(rect.width||(isBanner?300:260)));
      avatarCropState.stageH=Math.max(70,Math.round(rect.height||(isBanner?84:260)));
      avatarCropState.img=img;
      avatarCropState.w=img.naturalWidth||img.width;
      avatarCropState.h=img.naturalHeight||img.height;
      avatarCropState.zoom=1;avatarCropState.x=0;avatarCropState.y=0;avatarCropState.dragging=false;
      if(zoomEl)zoomEl.value='1';
      imgEl.src=reader.result;
      paintAvatarCrop();
    };
    img.src=reader.result;
  };
  reader.readAsDataURL(file);
}
function triggerAccountAvatarPicker(){
  if(!authCurrentUser()){showToast('Masuk dulu untuk mengganti foto profil.');return;}
  $('accountAvatarFile')?.click();
}
function uploadAccountAvatar(event){
  const input=event?.target,file=input?.files?.[0];
  if(input)input.value='';
  if(!file)return;
  if(!authCurrentUser()){showToast('Masuk dulu untuk mengganti foto profil.');return;}
  openAvatarCropModal(file,'avatar');
}
async function saveCroppedAvatar(){
  const s=avatarCropState;
  if(!s.img||s.busy||!authCurrentUser())return;
  s.busy=true;
  const saveBtn=$('saveAvatarCropBtn');if(saveBtn){saveBtn.disabled=true;saveBtn.textContent='Menyimpan...';}
  try{
    const outW=256,outH=256;
    const canvas=document.createElement('canvas');
    canvas.width=outW;canvas.height=outH;
    const ctx=canvas.getContext('2d');
    const base=Math.max(s.stageW/s.w,s.stageH/s.h),scale=base*s.zoom;
    const dw=s.w*scale,dh=s.h*scale;
    const rx=outW/s.stageW,ry=outH/s.stageH;
    const dx=((s.stageW-dw)/2+s.x)*rx;
    const dy=((s.stageH-dh)/2+s.y)*ry;
    ctx.drawImage(s.img,dx,dy,dw*rx,dh*ry);
    const maxLen=150000;
    let dataUrl=canvas.toDataURL('image/jpeg',0.82);
    if(dataUrl.length>maxLen)dataUrl=canvas.toDataURL('image/jpeg',0.68);
    const data=await authApi('/avatar',{method:'POST',body:JSON.stringify({dataUrl})});
    authServerUser=data.user;authSyncProfile(authServerUser);renderAccount();
    window.dispatchEvent(new Event('clined:profile-style'));
    closeAvatarCropModal();
    if(typeof beep==='function')beep('correct');showToast('Foto profil berhasil diperbarui.');
  }catch(error){showToast(error?.message||'Gagal mengunggah gambar.');}
  finally{s.busy=false;if(saveBtn){saveBtn.disabled=false;saveBtn.textContent='Simpan Foto';}}
}
async function removeAccountAvatar(){
  if(!authCurrentUser())return;
  const btn=$('removeAvatarBtn');if(btn)btn.disabled=true;
  try{
    const data=await authApi('/avatar',{method:'DELETE',body:'{}'});
    authServerUser=data.user;authSyncProfile(authServerUser);renderAccount();
    window.dispatchEvent(new Event('clined:profile-style'));
    showToast('Foto profil dihapus.');
  }catch(error){showToast(error?.message||'Gagal menghapus foto profil.');}
  finally{if(btn)btn.disabled=false;}
}
function exportAccountData(){
  const safeStorage={}; Object.keys(localStorage).filter(k=>k!==AUTH_USERS_KEY && k!==AUTH_SESSION_KEY).forEach(k=>safeStorage[k]=localStorage.getItem(k));
  const payload={exportedAt:new Date().toISOString(),profile:getAccount(),localStorage:safeStorage,formatVersion:2};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob), a=document.createElement('a'); a.href=url; a.download='clined-my-data.json'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}
function restoreAccountData(file){
  if(!file)return;
  const reader=new FileReader();
  reader.onload=async()=>{
    try{
      const payload=JSON.parse(String(reader.result||''));
      const safe=payload?.localStorage;
      if(!safe || typeof safe!=='object' || Array.isArray(safe)) throw Error('File backup tidak valid.');
      const blocked=new Set([AUTH_USERS_KEY,AUTH_SESSION_KEY]);
      const owned=/^(gaster_|clined_|medicalRpg|medical_rpg|current_block|last_worked|dashboard_block|alpha5_|clined_menu)/;
      const keys=Object.keys(safe).filter(k=>!blocked.has(k) && owned.test(k) && typeof safe[k]==='string');
      if(!keys.length) throw Error('Tidak ada data aplikasi yang bisa dipulihkan.');
      if(!(await clinedConfirm({title:'Pulihkan data dari backup?',icon:'♻️',tone:'info',lines:[`**${keys.length} data** akan dipulihkan. Data di perangkat ini yang sama akan ditimpa.`],ok:'Pulihkan'}))) return;
      keys.forEach(k=>localStorage.setItem(k,safe[k]));
      const profile=payload.profile;
      if(profile && typeof profile==='object'){
        const current=getAccount();
        set(ACCOUNT_KEY,{...current,name:String(profile.name||current.name||'').slice(0,40),username:String(profile.username||current.username||'').slice(0,24),avatar:profile.avatar||current.avatar});
      }
      renderAccount();
      if(typeof renderHomeClinicalDashboard==='function')renderHomeClinicalDashboard();
      if(typeof renderXP==='function')renderXP();
      showToast('Backup berhasil dipulihkan.');
    }catch(err){showToast(err?.message||'Backup tidak dapat dipulihkan.');}
    finally{const input=$('importAccountFile');if(input)input.value='';}
  };
  reader.onerror=()=>showToast('Gagal membaca file backup.');
  reader.readAsText(file);
}

async function deleteAccount(){
  const user=authCurrentUser();
  if(!user){showToast('Masuk dulu untuk menghapus akun');return;}
  if(!(await clinedConfirm({title:'Hapus akun CLINED?',lines:['Akun **tidak bisa dipulihkan** setelah dihapus.','Data belajar yang tersimpan di browser ini tidak ikut terhapus.'],ok:'Hapus akun',tone:'danger'})))return;
  try{await authApi('/account',{method:'DELETE',body:'{}'});authServerUser=null;try{window.CLINED_ONLINE_SYNC?.switchUser?.('');}catch{} renderAccount();showToast('Akun berhasil dihapus.');}
  catch(error){showToast(error?.message||'Akun tidak dapat dihapus.');}
}
if($('saveAccountBtn'))$('saveAccountBtn').onclick=saveAccount;
if($('changeAvatarBtn'))$('changeAvatarBtn').onclick=triggerAccountAvatarPicker;
if($('accountAvatar'))$('accountAvatar').onclick=triggerAccountAvatarPicker;
if($('removeAvatarBtn'))$('removeAvatarBtn').onclick=removeAccountAvatar;
if($('accountAvatarFile'))$('accountAvatarFile').onchange=uploadAccountAvatar;
if($('saveAvatarCropBtn'))$('saveAvatarCropBtn').onclick=saveCroppedAvatar;
if($('cancelAvatarCropBtn'))$('cancelAvatarCropBtn').onclick=closeAvatarCropModal;
if($('closeAvatarCropModal'))$('closeAvatarCropModal').onclick=closeAvatarCropModal;
document.querySelector('[data-close-avatar-crop]')?.addEventListener('click',closeAvatarCropModal);
if($('avatarCropZoom'))$('avatarCropZoom').oninput=e=>{avatarCropState.zoom=Math.max(1,Math.min(3,Number(e.target.value)||1));paintAvatarCrop();};
if($('avatarCropStage')){
  const st=$('avatarCropStage');
  st.addEventListener('pointerdown',e=>{if(!avatarCropState.img)return;avatarCropState.dragging=true;avatarCropState.sx=e.clientX;avatarCropState.sy=e.clientY;avatarCropState.ox=avatarCropState.x;avatarCropState.oy=avatarCropState.y;try{st.setPointerCapture(e.pointerId);}catch{}});
  st.addEventListener('pointermove',e=>{if(!avatarCropState.dragging)return;avatarCropState.x=avatarCropState.ox+(e.clientX-avatarCropState.sx);avatarCropState.y=avatarCropState.oy+(e.clientY-avatarCropState.sy);paintAvatarCrop();});
  const endDrag=()=>{avatarCropState.dragging=false;};
  st.addEventListener('pointerup',endDrag);
  st.addEventListener('pointercancel',endDrag);
}
if($('exportAccountBtn'))$('exportAccountBtn').onclick=exportAccountData;
if($('backFromAccount'))$('backFromAccount').onclick=()=>show('home');

/* Server-backed account layer. Passwords remain on the server; the browser only
   receives an HttpOnly signed session cookie. */
let authServerUser=null;
async function authApi(path,options={}){
  const response=await fetch(`/api/auth${path}`,{
    credentials:'same-origin',headers:{'Content-Type':'application/json',...(options.headers||{})},...options
  });
  const payload=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(payload.error||'Permintaan akun gagal. Coba lagi.');
  return payload;
}
function authCurrentUser(){return authServerUser;}
function authSyncProfile(user){
  if(!user)return;
  const existing=getAccount();
  set(ACCOUNT_KEY,{...existing,name:user.name,username:user.username,avatar:existing.avatar||user.name.charAt(0).toUpperCase()||'C',authUserId:user.id});
}
async function authRestoreMissingLearningState(){
  try{
    if(!authServerUser)return;
    if(typeof window.CLINED_ONLINE_SYNC?.sync==='function'){
      const p=Promise.resolve(window.CLINED_ONLINE_SYNC.sync({force:true,full:true,bypassFullThrottle:true})).catch(()=>{});
      await Promise.race([p,new Promise(res=>setTimeout(res,3000))]);
      try{renderXP();}catch{}
      try{if(typeof checkNewAchievements==='function')checkNewAchievements({silent:true});}catch{}
      return;
    }

    const r=await fetch('/api/sync',{
      method:'GET',
      credentials:'same-origin',
      headers:{'Content-Type':'application/json'}
    });
    if(!r.ok)return;

    const d=await r.json().catch(()=>null);
    const state=d?.state;
    if(!state||typeof state!=='object')return;

    const quietWrite=window.CLINED_ONLINE_SYNC?.nativeWriteQuiet;
    const fallbackSet=Object.getOwnPropertyDescriptor(Storage.prototype,'setItem')?.value;
    if(typeof quietWrite!=='function'&&typeof fallbackSet!=='function')return;
    const writeQuiet=(k,v)=>{
      if(typeof quietWrite==='function')quietWrite(k,v);
      else fallbackSet.call(localStorage,k,v);
    };

    let restored=0;
    for(const [key,item] of Object.entries(state)){
      if(!item||item.deleted||typeof item.value!=='string')continue;
      if(window.CLINED_ONLINE_SYNC?.isSafeKey&&!window.CLINED_ONLINE_SYNC.isSafeKey(key))continue;
      if(localStorage.getItem(key)!==null)continue;
      writeQuiet(key,item.value);
      restored++;
    }

    if(restored){
      try{window.CLINED_ONLINE_SYNC?.reconcileLocal?.(false);}catch{}
      try{renderXP();}catch{}
      try{if(typeof checkNewAchievements==='function')checkNewAchievements({silent:true});}catch{}
      console.log('[CLINED] restored missing learning state:',restored);
    }
  }catch(e){
    console.warn('CLINED learning-state recovery skipped',e);
  }
}
function authScopeUser(user){
  if(!user)return;
  // Setiap akun punya ruang data belajar sendiri. Saat user berbeda, data lokal
  // akun sebelumnya dibuang sebelum /api/sync mengambil state milik akun baru.
  try{window.CLINED_ONLINE_SYNC?.switchUser?.(user.id);}catch(error){console.warn('CLINED account scope skipped',error);}
}
function restoreLastView(){
  const hashId=(location.hash||'').replace(/^#/,'');
  let savedId='';
  try{savedId=sessionStorage.getItem('clined_last_view_v1')||'';}catch{}
  const wanted=hashId&&document.getElementById(hashId)?hashId:(savedId&&document.getElementById(savedId)?savedId:'home');
  if(wanted==='quiz'){
    const s=get(KEY.session,null);
    const total=(s&&!s.deleted)?(s.compact?Number(s.total||0):(s.quiz?.length||0)):0;
    if(s&&!s.deleted&&total&&$('resumeBtn')){$('resumeBtn').click();return;}
  }
  if((wanted==='result'||wanted==='review')&&!quiz.length){show('home',{force:true,fromHistory:true});return;}
  show(wanted,{force:true,fromHistory:true});
}
window.addEventListener('clined:before-reload',()=>{try{saveSession();}catch{}});
let xp100kBannerTimer=null;
function showXp100kNotification(info){
  const diamondBonus=Math.max(0,Math.floor(Number(info?.diamondBonus??50)));
  const xpTotal=Number(info?.xpTotal)||100000;
  const old=document.getElementById('clinedXp100kBanner');
  if(old)old.remove();
  clearTimeout(xp100kBannerTimer);
  const el=document.createElement('div');
  el.id='clinedXp100kBanner';
  el.className='xp100k-unlock-banner';
  el.setAttribute('role','status');
  el.setAttribute('aria-live','polite');
  const diaPill=diamondBonus>0?`<span class="x100b-pill dia">💎 +${diamondBonus.toLocaleString('id-ID')} Bonus Diamond</span>`:'';
  el.innerHTML=`<div class="x100b-ico" aria-hidden="true">⚜️</div><div class="x100b-body"><div class="x100b-kicker">Pencapaian Eksklusif • ${xpTotal.toLocaleString('id-ID')} All-Time XP</div><div class="x100b-title">Selamat! Kamu mencapai 100.000 All-Time XP!</div><div class="x100b-sub">Hadiah otomatis aktif di akun dan bannerplate kamu:</div><div class="x100b-rewards"><span class="x100b-pill">⚜️ Badge "100K Legend"</span>${diaPill}</div></div><button type="button" class="x100b-x" aria-label="Tutup">✕</button>`;
  const dismiss=()=>{
    clearTimeout(xp100kBannerTimer);
    el.classList.remove('show');
    setTimeout(()=>el.remove(),380);
  };
  el.querySelector('.x100b-x')?.addEventListener('click',dismiss);
  document.body.appendChild(el);
  requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('show')));
  xp100kBannerTimer=setTimeout(dismiss,9000);
}
function handleXp100kUnlock(info){
  if(!info)return;
  if(authServerUser){
    authServerUser.xp100kToggleable=true;
    authServerUser.xp100kUnlocked=true;
    if(info.unlocked===true||typeof authServerUser.xp100k!=='boolean'){
      authServerUser.xp100k=true;
    }
  }
  if(Number.isFinite(Number(info.diamonds))){
    if(window.CLINED_CARDS?.onXp100kReward){
      window.CLINED_CARDS.onXp100kReward(Number(info.diamonds));
    }else{
      try{localStorage.setItem('clined_diamonds_v1',String(Math.max(0,Math.floor(Number(info.diamonds)))));}catch{}
    }
  }
  try{renderHomeProfileShowcase();}catch{}
  try{window.dispatchEvent(new CustomEvent('clined:profile-style'));}catch{}
  const uid=authServerUser?.id||'anon';
  const uname=String(authServerUser?.username||'').trim().toLowerCase();
  const seenKey='clined_xp100k_notif_seen_v1';
  let seenMap={};
  try{seenMap=JSON.parse(localStorage.getItem(seenKey)||'{}')||{};}catch{seenMap={};}
  const replayKey=uname==='paisolhebat'?'paisolhebat:replay_v1':'';
  if(!seenMap[uid]||(replayKey&&!seenMap[replayKey])){
    seenMap[uid]=new Date().toISOString();
    if(replayKey)seenMap[replayKey]=new Date().toISOString();
    try{localStorage.setItem(seenKey,JSON.stringify(seenMap));}catch{}
    showXp100kNotification(info);
  }
}
window.CLINED_XP_100K={onUnlock:handleXp100kUnlock,show:showXp100kNotification};

let sessionKickHandled=false,sessionVerifyInFlight=null,lastSessionVerifyAt=0;
function handleSessionKicked(info={}){
  if(sessionKickHandled||!authServerUser)return;
  sessionKickHandled=true;
  const prevUsername=authServerUser?.username||'';
  const msg=String(info?.message||'Akun kamu baru saja masuk di perangkat lain. Sesi di perangkat ini otomatis keluar.');
  authServerUser=null;
  try{window.dispatchEvent(new Event('clined:auth-logout'));}catch{}
  try{
    document.querySelectorAll('.tb-reader-layer,.tb-modal-layer,.aff-modal-layer,.cdlg-layer,.ms-pop-layer').forEach(el=>el.remove());
    document.body.style.overflow='';
  }catch{}
  try{renderAccount();renderAccountAuthState();}catch{}
  window.CLINED_AUTH_GATE?.lock?.();
  authOpenModal('login',{keepUser:prevUsername});
  authSetError('accountFormError',msg);
  try{showToast(msg,true);}catch{}
}
async function verifyActiveSession({force=false}={}){
  if(!authServerUser||sessionKickHandled||navigator.onLine===false)return true;
  const now=Date.now();
  if(!force&&now-lastSessionVerifyAt<4000)return true;
  if(sessionVerifyInFlight)return sessionVerifyInFlight;
  lastSessionVerifyAt=now;
  sessionVerifyInFlight=(async()=>{
    try{
      const r=await fetch('/api/auth/me',{credentials:'same-origin',cache:'no-store'});
      if(!r.ok)return true;
      const d=await r.json().catch(()=>null);
      if(d&&d.user===null&&authServerUser){
        handleSessionKicked({reason:'new_device_login',message:'Sesi kamu berakhir karena akun masuk di perangkat lain. Silakan masuk kembali.'});
        return false;
      }
      return true;
    }catch{
      return true;
    }finally{
      sessionVerifyInFlight=null;
    }
  })();
  return sessionVerifyInFlight;
}
window.CLINED_AUTH_SESSION={onKicked:handleSessionKicked,verify:verifyActiveSession};
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible'&&authServerUser&&Date.now()-lastSessionVerifyAt>=15000){
    verifyActiveSession();
  }
});
window.addEventListener('focus',()=>{
  if(authServerUser&&Date.now()-lastSessionVerifyAt>=15000){
    verifyActiveSession();
  }
});

async function authRestoreSession(){
  let unlocked100k=null;
  try{const data=await authApi('/me',{method:'GET',headers:{}});authServerUser=data.user||null;unlocked100k=data.unlocked100k||null;authScopeUser(authServerUser);authSyncProfile(authServerUser);if(authServerUser){sessionKickHandled=false;await authRestoreMissingLearningState();}}
  catch{authServerUser=null;}
  renderAccount();renderAccountAuthState();
  try{if(typeof checkNewAchievements==='function')checkNewAchievements({silent:true});}catch{}
  if(authServerUser){
    authCloseModal();
    window.CLINED_AUTH_GATE?.unlock?.();
    window.dispatchEvent(new Event('clined:auth-ready'));
    restoreLastView();
    if(unlocked100k?.unlocked||authServerUser.xp100kUnlocked){
      setTimeout(()=>handleXp100kUnlock(unlocked100k||{xpTotal:Math.max(100000,Number(get(KEY.xp,0))||0),diamondBonus:50}),700);
    }
  }
  else{window.CLINED_AUTH_GATE?.lock?.();authOpenModal('login');}
}
window.addEventListener('clined:sync-applied',()=>{
  try{initTheme();}catch{}
  try{renderXP();}catch{}
  try{if(typeof renderCounts==='function')renderCounts();}catch{}
  try{if(typeof renderResume==='function')renderResume();}catch{}
  try{if(typeof renderDailyStreak==='function')renderDailyStreak({silent:true});}catch{}
  try{if(typeof renderDailyMission==='function')renderDailyMission();}catch{}
  try{if(typeof syncUabStats==='function')syncUabStats();}catch{}
  try{if(typeof renderAllVisibleBankUI==='function')renderAllVisibleBankUI();}catch{}
  try{if(typeof renderHomeProfileCard==='function')renderHomeProfileCard();}catch{}
  try{if(typeof renderHomeClinicalDashboard==='function'&&$('home')?.classList.contains('active'))renderHomeClinicalDashboard();}catch{}
  try{if(typeof renderClinicalDashboard==='function'&&$('clinicalDashboard')?.classList.contains('active'))renderClinicalDashboard({preserveScope:true});}catch{}
  try{if(typeof renderSmartReview==='function'&&($('smartReview')?.classList.contains('active')||$('smartReviewPage')?.classList.contains('active')))renderSmartReview();}catch{}
  try{if(typeof renderBookmarks==='function'&&$('bookmarks')?.classList.contains('active'))renderBookmarks();}catch{}
  try{if(typeof renderHistory==='function'&&$('history')?.classList.contains('active'))renderHistory();}catch{}
  try{if(typeof renderAnalytics==='function'&&$('analytics')?.classList.contains('active'))renderAnalytics();}catch{}
  try{if(typeof renderAchievements==='function'&&$('achievementsPage')?.classList.contains('active'))renderAchievements();}catch{}
  try{if(typeof renderWrong==='function'&&$('wrong')?.classList.contains('active'))renderWrong();}catch{}
  try{if(typeof window.renderClinicalQuest==='function'&&$('clinicalQuestPage')?.classList.contains('active'))window.renderClinicalQuest();}catch{}
  try{
    if($('quiz')?.classList.contains('active')&&quiz.length&&quiz[pos]){
      const bk=get(KEY.book,[]);
      if($('bookmarkBtn'))$('bookmarkBtn').textContent=Array.isArray(bk)&&bk.includes(quiz[pos].id)?'★Tersimpan':'☆Simpan';
      if(!window.__clinedCustomQuiz&&!window.__clinedFinishing&&selectedBank){
        const rs=getBankSession(selectedBank);
        if(rs&&!rs.legacyOnly&&Array.isArray(rs.items)&&rs.items.length===quiz.length&&(!rs.sessionId||!quizSessionId||String(rs.sessionId)===String(quizSessionId))){
          let mergedQuizChange=false;
          for(let i=0;i<quiz.length;i++){
            const ra=rs.items[i]?.a;
            if(quiz[i].selectedAnswer==null&&ra!=null){quiz[i].selectedAnswer=Number(ra);mergedQuizChange=true;}
          }
          if(Array.isArray(rs.flagged)){
            for(const fid of rs.flagged){if(!flagged.has(fid)){flagged.add(fid);mergedQuizChange=true;}}
          }
          if(mergedQuizChange){
            score=Math.max(score,Number(rs.score)||0);
            selectedAnswer=quiz[pos].selectedAnswer??null;
            answered=selectedAnswer!==null;
            renderQuestion(true);
          }
        }
      }
    }
  }catch{}
  try{scheduleAchievementCheck(true);}catch{}
});
function authSetError(id,message){const el=$(id);if(!el)return;el.textContent=message;el.hidden=!message;}
function authOpenModal(mode='signup',opts={}){
  const modal=$('accountAuthModal');if(!modal)return;
  const signup=mode==='signup',reset=mode==='reset';
  $('accountAuthForm').reset();$('accountAuthForm').dataset.mode=mode;
  if(opts.keepUser&&$('authLoginIdentifier'))$('authLoginIdentifier').value=opts.keepUser;
  $('accountModalTitle').textContent=signup?'Buat akun':reset?'Reset password':'Masuk';
  $('accountModalSubtitle').textContent=signup?'Cukup username dan password, tanpa perlu email.':reset?'Masukkan kode reset dari Admin @clined.id dan buat password baru.':'Masuk dengan username dan password kamu.';
  $('signupFields').hidden=!signup;
  $('authLoginIdentifier').hidden=signup;$('authLoginIdentifierLabel').hidden=signup;
  if($('authResetInfo'))$('authResetInfo').hidden=!reset;
  if($('authResetCode'))$('authResetCode').hidden=!reset;
  if($('authResetCodeLabel'))$('authResetCodeLabel').hidden=!reset;
  if($('authForgotRow'))$('authForgotRow').hidden=signup||reset;
  if($('authPasswordLabel'))$('authPasswordLabel').textContent=reset?'Password baru':'Password';
  if($('authPasswordConfirmLabel'))$('authPasswordConfirmLabel').textContent=reset?'Konfirmasi password baru':'Konfirmasi password';
  $('authPasswordConfirmField').hidden=!(signup||reset);$('authPasswordConfirmLabel').hidden=!(signup||reset);
  $('authPasswordConfirm').required=signup||reset;
  $('authPassword').autocomplete=(signup||reset)?'new-password':'current-password';
  $('submitAccountAuth').textContent=signup?'BUAT AKUN':reset?'SIMPAN PASSWORD BARU':'MASUK';
  $('switchAccountAuth').textContent=signup?'Sudah punya akun? Masuk':reset?'Kembali ke halaman Masuk':'Belum punya akun? Buat akun';
  authSetError('accountFormError','');authSetError('accountFormSuccess',opts.successMsg||'');
  modal.hidden=false;modal.setAttribute('aria-hidden','false');
  setTimeout(()=>$(signup?'authName':(reset&&opts.keepUser)?'authResetCode':'authLoginIdentifier')?.focus(),30);
}
function authCloseModal(){const modal=$('accountAuthModal');if(modal){modal.hidden=true;modal.setAttribute('aria-hidden','true');}}
async function authCreateAccount(){
  const name=String($('authName').value||'').trim();
  const username=String($('authUsername').value||'').trim().toLowerCase();
  const password=String($('authPassword').value||''),confirm=String($('authPasswordConfirm').value||'');
  if(password!==confirm)throw Error('Konfirmasi password tidak sama.');
  const data=await authApi('/register',{method:'POST',body:JSON.stringify({name,username,password})});
  sessionKickHandled=false;authServerUser=data.user;authScopeUser(authServerUser);authSyncProfile(authServerUser);await authRestoreMissingLearningState();window.dispatchEvent(new Event('clined:auth-ready'));loadServerBanks({force:true}).catch(()=>{});
}
async function authLogin(){
  const identifier=String($('authLoginIdentifier').value||'').trim();
  const password=String($('authPassword').value||'');
  const data=await authApi('/login',{method:'POST',body:JSON.stringify({identifier,password})});
  sessionKickHandled=false;authServerUser=data.user;authScopeUser(authServerUser);authSyncProfile(authServerUser);await authRestoreMissingLearningState();window.dispatchEvent(new Event('clined:auth-ready'));loadServerBanks({force:true}).catch(()=>{});
  if(data.user?.xp100kUnlocked){setTimeout(()=>handleXp100kUnlock({xpTotal:Math.max(100000,Number(get(KEY.xp,0))||0),diamondBonus:50}),700);}
}
async function authResetPassword(){
  const username=String($('authLoginIdentifier').value||'').trim().toLowerCase();
  const code=String($('authResetCode')?.value||'').trim();
  const newPassword=String($('authPassword').value||''),confirm=String($('authPasswordConfirm').value||'');
  if(!username)throw Error('Isi username kamu terlebih dahulu.');
  if(!code)throw Error('Isi kode reset dari Admin @clined.id.');
  if(newPassword.length<8)throw Error('Password baru minimal 8 karakter.');
  if(newPassword!==confirm)throw Error('Konfirmasi password baru tidak sama.');
  const data=await authApi('/reset-password',{method:'POST',body:JSON.stringify({username,code,newPassword})});
  return { username, message: data.message||'Password berhasil direset! Silakan masuk dengan password baru.' };
}
async function authSubmit(event){
  event.preventDefault();if(authBusy)return;authBusy=true;authSetError('accountFormError','');authSetError('accountFormSuccess','');
  try{
    const mode=event.currentTarget.dataset.mode;
    if(mode==='reset'){
      const res=await authResetPassword();
      authOpenModal('login',{keepUser:res.username,successMsg:res.message});
      $('authPassword')?.focus();
      showToast('Password berhasil direset.');
      return;
    }
    if(mode==='signup')await authCreateAccount();else await authLogin();
    authCloseModal();window.CLINED_AUTH_GATE?.unlock?.();renderAccount();renderAccountAuthState();show('home',{force:true});showToast('Akun siap digunakan.');
  }
  catch(error){authSetError('accountFormError',error?.message||'Akun tidak dapat diproses.');}
  finally{authBusy=false;}
}
async function authLogout(opts){
  const isSilent=Boolean(opts&&typeof opts==='object'&&opts.silent===true);
  const logoutButton=$('logoutAccountBtn');
  const origLabel=logoutButton?logoutButton.textContent:'';
  if(logoutButton){
    logoutButton.disabled=true;
    logoutButton.textContent='Menyinkronkan…';
  }
  let redirecting=false;
  try{
    const sync=window.CLINED_ONLINE_SYNC;
    let prep={ok:true,pendingCount:0};
    if(sync?.prepareForLogout){
      prep=await sync.prepareForLogout({timeoutMs:10000});
    }else{
      try{localStorage.removeItem('clined_online_sync_queue_v2');}catch{}
      if(!navigator.onLine){
        prep={ok:false,offline:true,pendingCount:1,error:'Kamu sedang offline. Sambungkan internet agar progres tersinkron sebelum keluar.'};
      }else if(sync?.sync){
        await sync.sync({force:true});
      }
    }

    if(!prep.ok){
      if(isSilent)return;
      const pendingLabel=prep.pendingCount>0
        ?`Ada **${prep.pendingCount} perubahan lokal** yang belum terkirim. Progres tetap tersimpan di perangkat ini — kamu tetap bisa keluar sekarang untuk ganti akun.`
        :'Progres tetap tersimpan di perangkat ini — kamu tetap bisa keluar sekarang untuk ganti akun.';
      const forceLeave=typeof window.clinedConfirm==='function'
        ?await window.clinedConfirm({
          title:'Sinkronisasi belum selesai',
          lines:[prep.error||'Sebagian progres belum sempat dikirim ke server.',pendingLabel],
          ok:'Tetap Keluar',
          cancel:'Batal',
          tone:'warn'
        })
        :true;
      if(!forceLeave){
        showToast('Logout dibatalkan. Sambungkan internet lalu klik Sinkronkan atau Keluar lagi.');
        return;
      }
      try{sync?.flushBeacon?.();}catch{}
    }

    if(logoutButton)logoutButton.textContent='Keluar…';
    try{
      await Promise.race([
        authApi('/logout',{method:'POST',body:'{}'}),
        new Promise(resolve=>setTimeout(resolve,6000))
      ]);
    }catch(logoutErr){
      console.warn('CLINED /api/logout warning:',logoutErr);
    }
    authServerUser=null;
    window.dispatchEvent(new Event('clined:auth-logout'));
    // Pertahankan data belajar lokal setelah logout.
    // Jangan panggil switchUser('') karena fungsi tersebut menghapus
    // data belajar, cursor, dan antrean sinkronisasi.
    // Logout manual harus kembali ke landing page (index.html).
    redirecting=true;
    location.href='./index.html';
  }catch(error){
    console.error('CLINED logout ditunda:',error);
    showToast(error?.message||'Logout gagal. Progres belajar tetap disimpan di perangkat ini.');
  }finally{
    if(logoutButton&&!redirecting){
      logoutButton.disabled=false;
      if(origLabel)logoutButton.textContent=origLabel;
    }
  }
}
function renderAccountAuthState(){
  const user=authCurrentUser(),title=$('accountAuthTitle'),sub=$('accountAuthSubtitle'),badge=$('accountSecurityBadge'),actions=$('accountAuthActions'),secure=$('accountSecurityActions');
  if(!title)return;
  if(user){title.textContent=`Akun aktif • ${user.name}`;sub.textContent=`@${user.username}${user.role==='admin'?' • ADMIN':user.role==='helper'?' • HELPER':''}`;badge.textContent='AMAN';badge.classList.add('secure');actions.hidden=true;secure.hidden=false;}
  else{title.textContent='Masuk ke akun CLINED';sub.textContent='Buat akun atau masuk untuk memakai profil yang terlindungi di website ini.';badge.textContent='LOGIN';badge.classList.remove('secure');actions.hidden=false;secure.hidden=true;}
}
function renderAccount(){
  const user=authCurrentUser(),account=getAccount(),nameEl=$('accountName'),usernameEl=$('accountUsername'),avatar=$('accountAvatar'),removeBtn=$('removeAvatarBtn'),profileFields=$('accountProfileFields');
  if(nameEl)nameEl.value=user?.name||account.name||'';if(usernameEl)usernameEl.value=user?.username||account.username||'';
  if(avatar){
    const decoHtml=user?.avatarDeco?`<img class="avatar-deco-img" src="${esc(user.avatarDeco)}" alt="" aria-hidden="true">`:'';
    if(user?.avatarUrl){avatar.innerHTML=`<img class="account-avatar-img" src="${esc(user.avatarUrl)}" alt="Foto profil">${decoHtml}`;avatar.classList.add('has-photo');}
    else{avatar.innerHTML=`<span>${esc(user?.name?.charAt(0).toUpperCase()||account.avatar||'C')}</span>${decoHtml}`;avatar.classList.remove('has-photo');}
    avatar.classList.toggle('has-deco',!!user?.avatarDeco);
  }
  if(removeBtn){removeBtn.hidden=!(user&&user.avatarUrl);removeBtn.disabled=!(user&&user.avatarUrl);}
  [nameEl,usernameEl].forEach(el=>{if(el)el.disabled=!user;});
  if(profileFields)profileFields.hidden=!user;
  ['saveAccountBtn','exportAccountBtn','changeAvatarBtn','accountAvatar'].forEach(id=>{const el=$(id);if(el)el.disabled=!user;});
  renderAccountAuthState();
  renderHomeProfileShowcase();
}
function renderHomeProfileShowcase(){
  const el=$('homeProfileShowcase');
  if(!el)return;
  const user=typeof authCurrentUser==='function'?authCurrentUser():null;
  if(!user){el.hidden=true;if(el.dataset.lastHtml){el.dataset.lastHtml='';el.innerHTML='';}return;}
  el.hidden=false;
  el.classList.toggle('has-banner',!!user.bannerUrl);
  const bg=user.bannerUrl?`<span class="chat-row-bg" style="background-image:url('${esc(user.bannerUrl)}')" aria-hidden="true"></span>`:'';
  const ini=esc(String(user.name||'C').trim().slice(0,2).toUpperCase()||'C');
  const avInner=user.avatarUrl?`<img class="soc-av-img" src="${esc(user.avatarUrl)}" alt="">`:ini;
  const deco=user.avatarDeco?`<img class="avatar-deco-img" src="${esc(user.avatarDeco)}" alt="" aria-hidden="true">`:'';
  const nc=user.nameColor?` data-name-color="${esc(user.nameColor)}"`:'';
  const roleBadge=user.role==='admin'?'<em class="chat-badge b-admin">👑 Admin</em>':user.role==='helper'?'<em class="chat-badge b-helper">🛠️ Helper</em>':user.role==='donator'?'<em class="chat-badge b-donator">💖 Donator</em>':'';
  const show100k=typeof user.xp100k==='boolean'?user.xp100k:(Number(get(KEY.xp,0))||0)>=100000;
  const xp100Badge=show100k?'<em class="chat-badge b-xp100k" title="Pencapaian 100.000 All-Time XP">⚜️ 100K Legend</em>':'';
  const champBadges=window.CLINED_CHAMPIONS?.renderBadges?.(user.championBlocks,{compact:true})||'';
  const nextHtml=`${bg}<span class="soc-av on${user.avatarDeco?' has-deco':''} home-profile-av-btn" id="homeProfileAvatarBtn" role="button" tabindex="0" title="Buka halaman hias & ganti foto profil">${avInner}${deco}</span>
    <div class="home-profile-info">
      <div class="home-profile-name-row"><b${nc}>${esc(user.name)}</b>${xp100Badge}${champBadges}${roleBadge}</div>
      <small>@${esc(user.username)}</small>
    </div>
    <button type="button" class="home-profile-edit" id="homeProfileEditBtn">✨ Hias</button>`;
  if(el.dataset.lastHtml===nextHtml)return;
  el.dataset.lastHtml=nextHtml;
  el.innerHTML=nextHtml;
  const openHias=()=>window.CLINED_CARD_SHOP?.show?.('decos');
  const avBtn=$('homeProfileAvatarBtn');
  if(avBtn){avBtn.onclick=openHias;avBtn.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openHias();}};}
  const editBtn=$('homeProfileEditBtn');
  if(editBtn)editBtn.onclick=openHias;
}
window.addEventListener('clined:profile-style',renderHomeProfileShowcase);
async function authChangePassword(event){
  event.preventDefault();authSetError('changePasswordError','');
  try{
    const currentPassword=String($('currentPassword').value||''),newPassword=String($('newPassword').value||''),confirmPassword=String($('newPasswordConfirm').value||'');
    if(newPassword!==confirmPassword)throw Error('Konfirmasi password tidak sama.');
    await authApi('/password',{method:'POST',body:JSON.stringify({currentPassword,newPassword})});
    event.currentTarget.reset();closeChangePassword();showToast('Password berhasil diperbarui.');
  }catch(error){authSetError('changePasswordError',error?.message||'Password tidak dapat diperbarui.');}
}
function openChangePassword(){if(!authCurrentUser())return;const modal=$('changePasswordModal');if(modal){modal.hidden=false;modal.setAttribute('aria-hidden','false');$('currentPassword').focus();}}
function closeChangePassword(){const modal=$('changePasswordModal');if(modal){modal.hidden=true;modal.setAttribute('aria-hidden','true');}}
function setupAuthSecurity(){
  $('createAccountBtn')?.addEventListener('click',()=>authOpenModal('signup'));
  $('loginAccountBtn')?.addEventListener('click',()=>authOpenModal('login'));
  $('accountAuthForm')?.addEventListener('submit',authSubmit);
  $('switchAccountAuth')?.addEventListener('click',()=>authOpenModal($('accountAuthForm').dataset.mode==='login'?'signup':'login'));
  $('forgotPasswordBtn')?.addEventListener('click',()=>authOpenModal('reset',{keepUser:String($('authLoginIdentifier')?.value||'').trim()}));
  $('closeAccountModal')?.addEventListener('click',authCloseModal);document.querySelectorAll('[data-close-account-modal]').forEach(el=>el.addEventListener('click',authCloseModal));
  $('changePasswordBtn')?.addEventListener('click',openChangePassword);$('closePasswordModal')?.addEventListener('click',closeChangePassword);document.querySelectorAll('[data-close-password-modal]').forEach(el=>el.addEventListener('click',closeChangePassword));
  $('changePasswordForm')?.addEventListener('submit',authChangePassword);$('logoutAccountBtn')?.addEventListener('click',authLogout);$('deleteAccountBtn')?.addEventListener('click',deleteAccount);
  $('importAccountBtn')?.addEventListener('click',()=>$('importAccountFile')?.click());$('importAccountFile')?.addEventListener('change',event=>restoreAccountData(event.target.files?.[0]));
  document.querySelectorAll('[data-password-toggle]').forEach(button=>button.addEventListener('click',()=>{const input=$(button.dataset.passwordToggle);if(!input)return;const visible=input.type==='text';input.type=visible?'password':'text';button.textContent=visible?'Lihat':'Sembunyikan';}));
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){authCloseModal();closeChangePassword();}});
}
// Legacy local developer-account bootstrap removed: authentication is server-backed.
setupAuthSecurity();
renderAccount();
authRestoreSession();

const ACHIEVEMENT_KEY='clined_unlocked_achievements_v1';
let achActiveFilter='all';
const achUnlockQueue=[];
let achBannerActive=false;

function longestDailyStreak(counts){
  const activeDays=Object.entries(counts||{}).filter(([,v])=>Number(v||0)>=5).map(([k])=>k).sort();
  if(!activeDays.length)return 0;
  let best=1, run=1;
  for(let i=1;i<activeDays.length;i++){
    const prev=new Date(`${activeDays[i-1]}T12:00:00`).getTime();
    const cur=new Date(`${activeDays[i]}T12:00:00`).getTime();
    if(Math.round((cur-prev)/86400000)===1){run++;if(run>best)best=run;}
    else run=1;
  }
  return best;
}

function achievementCatalog(){
  const hist=get(KEY.hist,[]);
  const xp=Number(get(KEY.xp,0))||0;
  const level=xpLevel(xp);
  const qstats=get(KEY.qstats,{})||{};
  const qAtt=Object.values(qstats).reduce((a,s)=>a+Number(s?.attempts||0),0);
  const histAtt=hist.reduce((a,h)=>a+Number((h.validTotal??h.total)||0),0);
  const answered=Math.max(histAtt,qAtt);
  const best=hist.length?Math.max(...hist.map(h=>Number(h.pct||0))):0;
  const stRaw=streakData();
  const bestStreak=Math.max(Number(stRaw.streak||0),calculateDailyStreak(stRaw.counts),longestDailyStreak(stRaw.counts));
  const bookCount=(get(KEY.book,[])||[]).length;
  const wrongList=get(KEY.wrong,[])||[];
  const masteredWrong=Array.isArray(wrongList)?wrongList.filter(w=>w&&w.mastered).length:0;
  const blocks=new Set();
  hist.forEach(h=>{const b=blockForBank(h?.bank);if(b&&b!=='OTHER')blocks.add(b);});
  Object.values(qstats).forEach(s=>{const b=blockForBank(s?.bank);if(b&&b!=='OTHER')blocks.add(b);});
  const cardRaw=get('clined_collection_v1',[]);
  const uniqueCards=new Set((Array.isArray(cardRaw)?cardRaw:[]).map(c=>c?.id).filter(Boolean)).size;
  const questDone=Object.keys((get('clined_clinical_quest_v1',{})||{}).completed||{}).length;
  const resepDone=Object.keys(get('clined_resep_best_v1',{})||{}).length;
  const abCounts={};
  for(const st of Object.values(qstats)){
    if(st?.primary) abCounts[st.primary]=(abCounts[st.primary]||0)+Number(st.attempts||0);
  }
  const ab=(name)=>abCounts[name]||0;

  return [
    {id:'first_step',icon:'🎓',title:'First Step',desc:'Menyelesaikan sesi kuis pertama',cat:'kuis',current:Math.min(1,hist.length),target:1,unlocked:hist.length>=1},
    {id:'q_50',icon:'📖',title:'Pemanasan Klinis',desc:'Menjawab 50 soal latihan',cat:'kuis',current:Math.min(50,answered),target:50,unlocked:answered>=50},
    {id:'q_100',icon:'📚',title:'100 Questions',desc:'Menjawab 100 soal latihan',cat:'kuis',current:Math.min(100,answered),target:100,unlocked:answered>=100},
    {id:'q_500',icon:'🩺',title:'Bank Hunter',desc:'Menjawab 500 soal latihan',cat:'kuis',current:Math.min(500,answered),target:500,unlocked:answered>=500},
    {id:'q_1000',icon:'🏛️',title:'Seribu Kasus',desc:'Menjawab 1.000 soal latihan',cat:'kuis',current:Math.min(1000,answered),target:1000,unlocked:answered>=1000},
    {id:'q_2500',icon:'👑',title:'Ensiklopedia Klinis',desc:'Menjawab 2.500 soal latihan',cat:'kuis',current:Math.min(2500,answered),target:2500,unlocked:answered>=2500},
    {id:'sess_10',icon:'🗂️',title:'Rajin Latihan',desc:'Menyelesaikan 10 sesi kuis',cat:'kuis',current:Math.min(10,hist.length),target:10,unlocked:hist.length>=10},
    {id:'sess_30',icon:'🎖️',title:'Veteran Ujian',desc:'Menyelesaikan 30 sesi kuis',cat:'kuis',current:Math.min(30,hist.length),target:30,unlocked:hist.length>=30},
    {id:'score_80',icon:'✨',title:'High Scorer',desc:'Meraih nilai ≥ 80% dalam satu sesi',cat:'kuis',current:Math.min(80,best),target:80,unlocked:best>=80},
    {id:'perfect_100',icon:'🎯',title:'Perfect Session',desc:'Meraih akurasi 100% dalam satu sesi',cat:'kuis',current:Math.min(100,best),target:100,unlocked:best>=100},

    {id:'streak_3',icon:'🕯️',title:'Tiga Hari Konsisten',desc:'Mencapai 3 hari streak berturut-turut',cat:'konsistensi',current:Math.min(3,bestStreak),target:3,unlocked:bestStreak>=3},
    {id:'streak_7',icon:'🔥',title:'Hot Streak',desc:'Mencapai 7 hari streak berturut-turut',cat:'konsistensi',current:Math.min(7,bestStreak),target:7,unlocked:bestStreak>=7},
    {id:'streak_14',icon:'🌟',title:'Dua Pekan Tangguh',desc:'Mencapai 14 hari streak berturut-turut',cat:'konsistensi',current:Math.min(14,bestStreak),target:14,unlocked:bestStreak>=14},
    {id:'streak_30',icon:'💎',title:'Disiplin Baja',desc:'Mencapai 30 hari streak berturut-turut',cat:'konsistensi',current:Math.min(30,bestStreak),target:30,unlocked:bestStreak>=30},
    {id:'xp_1k',icon:'⚡',title:'Clinical XP',desc:'Mengumpulkan 1.000 XP',cat:'konsistensi',current:Math.min(1000,xp),target:1000,unlocked:xp>=1000},
    {id:'xp_10k',icon:'🌩️',title:'Ten Thousand Club',desc:'Mengumpulkan 10.000 XP',cat:'konsistensi',current:Math.min(10000,xp),target:10000,unlocked:xp>=10000},
    {id:'xp_50k',icon:'🚀',title:'XP Legend',desc:'Mengumpulkan 50.000 XP',cat:'konsistensi',current:Math.min(50000,xp),target:50000,unlocked:xp>=50000},
    {id:'lvl_5',icon:'🩻',title:'Mahasiswa Klinik',desc:'Mencapai Level 5 Clinical Progress',cat:'konsistensi',current:Math.min(5,level),target:5,unlocked:level>=5},
    {id:'lvl_10',icon:'🥼',title:'Resmi Koas',desc:'Mencapai Level 10 Clinical Progress',cat:'konsistensi',current:Math.min(10,level),target:10,unlocked:level>=10},
    {id:'lvl_25',icon:'🏆',title:'Dokter Muda Elit',desc:'Mencapai Level 25 Clinical Progress',cat:'konsistensi',current:Math.min(25,level),target:25,unlocked:level>=25},

    {id:'ab_histo',icon:'🔬',title:'Histology Starter',desc:'Menjawab 10 soal Histology',cat:'kompetensi',current:Math.min(10,ab('Histology')),target:10,unlocked:ab('Histology')>=10},
    {id:'ab_phys',icon:'🧠',title:'Physiology Core',desc:'Menjawab 25 soal Physiology',cat:'kompetensi',current:Math.min(25,ab('Physiology')),target:25,unlocked:ab('Physiology')>=25},
    {id:'ab_pharm',icon:'💊',title:'Pharm Ready',desc:'Menjawab 25 soal Pharmacology',cat:'kompetensi',current:Math.min(25,ab('Pharmacology')),target:25,unlocked:ab('Pharmacology')>=25},
    {id:'ab_anat',icon:'🫀',title:'Anatomy Explorer',desc:'Menjawab 25 soal Anatomy',cat:'kompetensi',current:Math.min(25,ab('Anatomy')),target:25,unlocked:ab('Anatomy')>=25},
    {id:'ab_diag',icon:'🩻',title:'Diagnostics Pro',desc:'Menjawab 25 soal Diagnostics',cat:'kompetensi',current:Math.min(25,ab('Diagnostics')),target:25,unlocked:ab('Diagnostics')>=25},

    {id:'blocks_5',icon:'🗺️',title:'Penjelajah Blok',desc:'Berlatih di minimal 5 blok UAB berbeda',cat:'eksplorasi',current:Math.min(5,blocks.size),target:5,unlocked:blocks.size>=5},
    {id:'blocks_10',icon:'🧭',title:'Penakluk Kurikulum',desc:'Berlatih di minimal 10 blok UAB berbeda',cat:'eksplorasi',current:Math.min(10,blocks.size),target:10,unlocked:blocks.size>=10},
    {id:'cards_5',icon:'🃏',title:'Kolektor Kartu',desc:'Mengoleksi 5 kartu karakter klinik',cat:'eksplorasi',current:Math.min(5,uniqueCards),target:5,unlocked:uniqueCards>=5},
    {id:'quest_1',icon:'🧩',title:'Case Solver',desc:'Menyelesaikan 1 kasus Clinical Quest',cat:'eksplorasi',current:Math.min(1,questDone),target:1,unlocked:questDone>=1},
    {id:'resep_1',icon:'📋',title:'Penulis Resep',desc:'Menyelesaikan 1 kasus Latihan Resep',cat:'eksplorasi',current:Math.min(1,resepDone),target:1,unlocked:resepDone>=1},
    {id:'book_10',icon:'🔖',title:'Arsip Penting',desc:'Menyimpan 10 soal di Bookmark',cat:'eksplorasi',current:Math.min(10,bookCount),target:10,unlocked:bookCount>=10},
    {id:'recall_10',icon:'📌',title:'Active Recall',desc:'Menguasai 10 soal dari daftar Sering Salah',cat:'eksplorasi',current:Math.min(10,masteredWrong),target:10,unlocked:masteredWrong>=10}
  ];
}
function achievementData(){
  return achievementCatalog().map(a=>[a.icon,a.title,a.desc,a.unlocked,a]);
}

function flushAchievementQueue(){
  if(achBannerActive || !achUnlockQueue.length)return;
  const item=achUnlockQueue.shift();
  achBannerActive=true;
  const el=document.createElement('button');
  el.type='button';
  el.className='ach-notify-banner';
  el.setAttribute('aria-live','polite');
  el.innerHTML=`<span class="ach-notify-ico">${item.icon}</span><span class="ach-notify-body"><small>🏆 ACHIEVEMENT TERBUKA!</small><b>${esc(item.title)}</b><span>${esc(item.desc)}</span></span><span class="ach-notify-go">Lihat ›</span>`;
  let timer=0;
  const dismiss=()=>{
    clearTimeout(timer);
    el.classList.remove('show');
    setTimeout(()=>{el.remove();achBannerActive=false;flushAchievementQueue();},260);
  };
  el.onclick=()=>{dismiss();renderAchievements();show('achievementsPage');};
  document.body.appendChild(el);
  requestAnimationFrame(()=>el.classList.add('show'));
  try{vibrate([25,40,35]);beep('level');}catch{}
  timer=setTimeout(dismiss,4600);
}

function checkNewAchievements(opts={}){
  try{
    const list=achievementCatalog();
    const raw=localStorage.getItem(ACHIEVEMENT_KEY);
    const initialized=raw!==null;
    let map={};
    try{
      const parsed=JSON.parse(raw||'{}');
      if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))map=parsed;
      else if(Array.isArray(parsed))parsed.forEach(id=>{if(id)map[id]=Date.now();});
    }catch{}
    const newlyUnlocked=[];
    let changed=false;
    for(const a of list){
      if(a.unlocked && !map[a.id]){
        map[a.id]=Date.now();
        changed=true;
        if(initialized && !opts.silent) newlyUnlocked.push(a);
      }
    }
    if(!initialized || changed) set(ACHIEVEMENT_KEY,map);
    if(newlyUnlocked.length && !opts.silent){
      achUnlockQueue.push(...newlyUnlocked);
      flushAchievementQueue();
      if($('achievementsPage')?.classList.contains('active')) renderAchievements();
    }
    return newlyUnlocked;
  }catch{return [];}
}
window.clinedCheckAchievements=checkNewAchievements;

function renderAchievements(){
  const root=$('achievementList'); if(!root)return;
  const all=achievementCatalog();
  const unlockedN=all.filter(a=>a.unlocked).length;
  const pct=all.length?Math.round(unlockedN/all.length*100):0;
  const tabs=[
    ['all',`Semua (${all.length})`],
    ['unlocked',`Terbuka (${unlockedN})`],
    ['kuis','Kuis'],
    ['konsistensi','Konsistensi'],
    ['kompetensi','Kompetensi'],
    ['eksplorasi','Eksplorasi']
  ];
  const filtered=all.filter(a=>{
    if(achActiveFilter==='unlocked')return a.unlocked;
    if(achActiveFilter==='all')return true;
    return a.cat===achActiveFilter;
  }).sort((a,b)=>Number(b.unlocked)-Number(a.unlocked));

  root.innerHTML=`
    <div class="ach-summary">
      <div class="ach-summary-top">
        <div><b>${unlockedN} / ${all.length} Pencapaian Terbuka</b><small>${pct}% koleksi selesai</small></div>
        <span class="ach-summary-pct">${pct}%</span>
      </div>
      <div class="ach-summary-bar"><i style="width:${pct}%"></i></div>
    </div>
    <div class="ach-tabs" role="tablist" aria-label="Filter pencapaian">
      ${tabs.map(([id,lbl])=>`<button type="button" class="ach-tab${achActiveFilter===id?' on':''}" data-ach-filter="${id}">${lbl}</button>`).join('')}
    </div>
    <div class="ach-grid">
      ${filtered.length?filtered.map(a=>{
        const p=a.target?Math.min(100,Math.round(a.current/a.target*100)):(a.unlocked?100:0);
        return `<div class="achievement-item ${a.unlocked?'unlocked':'locked'}">
          <span class="achievement-icon">${a.icon}</span>
          <div>
            <b>${esc(a.title)}</b>
            <small>${esc(a.desc)}</small>
            ${!a.unlocked && a.target>1?`<div class="ach-item-prog"><div class="ach-item-track"><i style="width:${p}%"></i></div><span>${a.current.toLocaleString('id-ID')}/${a.target.toLocaleString('id-ID')}</span></div>`:''}
          </div>
          <strong>${a.unlocked?'✓':'🔒'}</strong>
        </div>`;
      }).join(''):`<p class="muted" style="text-align:center;padding:18px 0">Belum ada pencapaian terbuka di kategori ini.</p>`}
    </div>`;
  root.querySelectorAll('[data-ach-filter]').forEach(btn=>btn.onclick=()=>{achActiveFilter=btn.dataset.achFilter;renderAchievements();});
}
if($('achievementBtn'))$('achievementBtn').onclick=()=>{renderAchievements();show('achievementsPage');};
if($('backFromAchievements'))$('backFromAchievements').onclick=()=>show('home');

initSPAHistory();initTheme();renderBanks();renderCounts();renderModes();updateTimerUI();renderResume();renderXP();
checkNewAchievements({silent:true});
// Load the static bank manifest immediately so block pages get an enabled
// "Mulai Kuis" button even before authentication state finishes resolving.
loadServerBanks().catch(()=>{});

document.addEventListener('click', function(e){
  const el = e.target.closest('[data-answer], .answer, .answer-btn, .option, .choice, .answer-option');
  if(!el) return;
  setTimeout(function(){
    try{
      const explicit = el.dataset && (el.dataset.correct === 'true' || el.dataset.correct === 'false');
      if(explicit){
        recordBlockQuestion(getCurrentBlockId(), el.dataset.correct === 'true');
      }
    }catch(_){}
  }, 0);
});

/* Navigation ownership is handled by each button's single onclick handler.
   A previous delegated handler caused double navigation/taps. */
/* Normal Values quick reference — image reference */
function openNormalValues(){
  const m=$("normalValuesModal");
  if(!m)return;
  m.hidden=false;
  try{window.CLINED_EXAM_TOOLKIT?.onNormalValuesOpen?.();}catch{}
}
window.openNormalValues=openNormalValues;
function closeNormalValues(){
  const m=$("normalValuesModal");
  if(m)m.hidden=true;
}
if($("normalValuesHeaderBtn"))$("normalValuesHeaderBtn").onclick=openNormalValues;
if($("normalValuesBtn"))$("normalValuesBtn").onclick=openNormalValues;
if($("closeNormalValues"))$("closeNormalValues").onclick=closeNormalValues;
if($("normalValuesModal"))$("normalValuesModal").addEventListener('click',e=>{if(e.target.id==='normalValuesModal')closeNormalValues()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$("normalValuesModal")?.hidden)closeNormalValues()});


/* A13 — Pause decorative home motion during scroll to prevent iOS visual jitter. */
(function initScrollMotionGuard(){
  let timer=0;
  const onScroll=()=>{
    document.body.classList.add('is-scrolling');
    clearTimeout(timer);
    timer=setTimeout(()=>document.body.classList.remove('is-scrolling'),120);
  };
  window.addEventListener('scroll',onScroll,{passive:true});
})();

/* Collapsible Menu Section */
(function initMenuSectionCollapse(){
  const section=document.getElementById('menuSection');
  const toggle=document.getElementById('menuSectionToggle');
  if(!section||!toggle)return;
  const KEY_MENU='clined_menu_section_collapsed_v1';
  let collapsed=false;
  try{collapsed=localStorage.getItem(KEY_MENU)==='1';}catch(e){}
  const apply=()=>{
    section.classList.toggle('is-collapsed',collapsed);
    toggle.setAttribute('aria-expanded',String(!collapsed));
    const arrow=toggle.querySelector('.menu-section-arrow .ui-arrow-caret') || toggle.querySelector('.menu-section-arrow');
    if(arrow)arrow.textContent=collapsed?'⌄':'⌃';
  };
  toggle.addEventListener('click',()=>{
    const y=window.scrollY || window.pageYOffset || 0;
    collapsed=!collapsed;
    try{localStorage.setItem(KEY_MENU,collapsed?'1':'0');}catch(e){}
    apply();
    // Preserve the user's scroll position when the section height changes.
    requestAnimationFrame(()=>window.scrollTo({top:y,left:0,behavior:'auto'}));
    setTimeout(()=>window.scrollTo({top:y,left:0,behavior:'auto'}),40);
  });
  apply();
})();



/* Floating dashboard navigation is owned by the final inline router in index.html. */

/* FINAL V2 — robust UPI flash-card navigation fallback */
(function(){
  function openFlashcard(el){
    try{
      const block =
        el?.closest('[data-upi-block]')?.dataset?.upiBlock ||
        el?.dataset?.upiBlock ||
        el?.getAttribute?.('data-block');

      const material =
        el?.closest('[data-upi-material]')?.dataset?.upiMaterial ||
        el?.dataset?.upiMaterial ||
        'Flash Card';

      if (!block) return false;

      if (typeof upiOpenFlashcards === 'function') {
        upiOpenFlashcards(block, material);
        return true;
      }
      if (typeof upiOpenFlashCard === 'function') {
        upiOpenFlashCard(block, material);
        return true;
      }
      if (typeof upiOpenMaterial === 'function') {
        upiOpenMaterial(block, material);
        return true;
      }
    } catch (err) {
      console.warn('UPI flash-card navigation:', err);
    }
    return false;
  }

  document.addEventListener('click', function(e){
    const target = e.target.closest?.(
      '[data-upi-flashcard], [data-flashcard], .upi-flashcard-btn, .flashcard-start'
    );
    if (!target) return;
    if (openFlashcard(target)) e.preventDefault();
  }, true);
})();


/* FINAL V3 — UPI Histology / Patologi Anatomi flashcard launch */
(function(){
  function launch(el){
    const block = el.closest('[data-upi-material]')?.dataset?.upiBlock ||
                  el.dataset?.upiBlock ||
                  document.querySelector('.upi-page [data-upi-current-block]')?.dataset?.upiCurrentBlock;
    const material = el.closest('[data-upi-material]')?.dataset?.upiMaterial || el.dataset?.upiMaterial;
    if(!block || !material) return false;

    try {
      if(typeof upiOpenFlashcards === 'function'){ upiOpenFlashcards(block, material); return true; }
      if(typeof upiOpenFlashCard === 'function'){ upiOpenFlashCard(block, material); return true; }
      if(typeof upiOpenMaterial === 'function'){ upiOpenMaterial(block, material); return true; }
      if(typeof show === 'function'){
        const pageId = `upi-${block}-${material}`.replace(/[^a-zA-Z0-9_-]/g,'-');
        const page = document.getElementById(pageId);
        if(page){ show(pageId); return true; }
      }
    } catch(err){ console.warn('Flash Card launch:',err); }
    return false;
  }

  document.addEventListener('click', function(e){
    const el=e.target.closest?.(
      '[data-upi-material-start], [data-upi-material] .flashcard-start, [data-upi-material] [data-flashcard-start], .upi-material-node'
    );
    if(!el) return;
    const material=el.dataset?.upiMaterial || el.closest('[data-upi-material]')?.dataset?.upiMaterial;
    if(!material) return;
    if(launch(el)) e.preventDefault();
  }, true);
})();


/* FINAL V4 — UPI interaction stability */
(function(){
  function fn(names,args){
    for(const n of names){
      if(typeof window[n]==='function'){
        try{ window[n](...args); return true; }catch(e){ console.warn(n,e); }
      }
    }
    return false;
  }
  function blockFrom(el){
    return el?.dataset?.upiBlock ||
      el?.closest?.('[data-upi-block]')?.dataset?.upiBlock ||
      document.querySelector('[data-upi-current-block]')?.dataset?.upiCurrentBlock ||
      window.currentUPIBlock || null;
  }
  document.addEventListener('click',function(e){
    let el=e.target.closest?.('[data-upi-material]');
    if(el){
      const block=blockFrom(el), material=el.dataset.upiMaterial;
      if(block && material){
        e.preventDefault(); e.stopPropagation();
        fn(['upiOpenMaterial','upiOpenFlashcards','upiOpenFlashCard'],[block,material]);
      }
      return;
    }
    el=e.target.closest?.('[data-upi-create-question],.upi-owned-create');
    if(el){
      const block=blockFrom(el);
      if(block){e.preventDefault();e.stopPropagation();fn(['upiOpenCreateQuestion'],[block]);}
      return;
    }
    el=e.target.closest?.('[data-upi-edit-id],[data-upi-edit]');
    if(el){
      const id=el.dataset.upiEditId||el.dataset.upiEdit;
      if(id){e.preventDefault();e.stopPropagation();fn(['upiOpenEditQuestion','upiEditQuestion'],[id]);}
      return;
    }
    el=e.target.closest?.('[data-upi-del-id],[data-upi-delete]');
    if(el){
      const id=el.dataset.upiDelId||el.dataset.upiDelete;
      if(id){e.preventDefault();e.stopPropagation();fn(['upiDeleteQuestion','upiRemoveQuestion'],[id]);}
    }
  },true);
})();

/* =========================================================
   CLINED A3 — UX safety layer
   ========================================================= */
(function initA3UX(){
  const $=id=>document.getElementById(id);
  function closeModal(id){const m=$(id);if(!m)return;m.hidden=true;m.setAttribute('aria-hidden','true');document.body.classList.remove('modal-open');}
  function openModal(id){const m=$(id);if(!m)return;m.hidden=false;m.setAttribute('aria-hidden','false');document.body.classList.add('modal-open');}
  
function initHomeMaterials(){}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',initHomeMaterials,{once:true}); else initHomeMaterials();

document.addEventListener('click',e=>{
    if(e.target.closest('[data-close-upi-zoom]')) closeModal('upiImageZoomModal');
    if(e.target.closest('[data-close-upi-edit]')) closeModal('upiEditQuestionModal');
  });
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return;
    ['upiImageZoomModal','upiEditQuestionModal','changePasswordModal','normalValuesModal'].forEach(id=>{
      const m=$(id); if(m && !m.hidden) closeModal(id);
    });
  });
  const stage=$('upiZoomStage');
  if(stage){
    stage.addEventListener('dblclick',e=>{e.preventDefault();if(typeof stageResetZoom==='function')stageResetZoom();});
  }
  // Keep the floating nav from covering focused inputs when the iOS keyboard opens.
  if(window.visualViewport){
    const adjust=()=>{document.documentElement.style.setProperty('--clined-vv-height',window.visualViewport.height+'px');};
    window.visualViewport.addEventListener('resize',adjust,{passive:true});
    window.visualViewport.addEventListener('scroll',adjust,{passive:true});
    adjust();
  }
  // Remove accidental empty/invalid header spacer nodes created by older revisions.
  document.querySelectorAll('.header>br').forEach(el=>el.remove());
})();


/* CLINED stability refresh: preserve UI, refresh persisted streak/stat widgets after resume. */
(function(){
  let day=typeof localDayKey==='function'?localDayKey():'';
  const refresh=()=>{try{if(typeof renderDailyStreak==='function')renderDailyStreak({silent:true});if(typeof renderDailyMission==='function')renderDailyMission();if(typeof renderHomeClinicalDashboard==='function')renderHomeClinicalDashboard();}catch(e){console.warn('CLINED refresh',e)}};
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){const now=typeof localDayKey==='function'?localDayKey():'';if(now!==day)day=now;refresh();}});
  window.addEventListener('pageshow',refresh);
  window.addEventListener('storage',e=>{if(e.key==='gaster_daily_streak_v1')refresh();});
})();


/* ===== SECURITY: automatic logout after 30 minutes of inactivity ===== */
(function initInactivityLogout(){
  const LIMIT=30*60*1000;
  const KEY_LAST='clined_last_activity_v1';
  let last=Date.now(), timer=0, loggingOut=false;
  try{last=Number(sessionStorage.getItem(KEY_LAST))||Date.now();}catch{}
  const save=()=>{try{sessionStorage.setItem(KEY_LAST,String(last));}catch{}};
  const active=()=>{try{return typeof authCurrentUser==='function'&&!!authCurrentUser();}catch{return false;}};
  const touch=()=>{if(document.visibilityState!=='visible')return;last=Date.now();save();};
  const check=()=>{
    if(!active()||loggingOut)return;
    if(Date.now()-last<LIMIT)return;
    loggingOut=true;
    Promise.resolve(typeof authLogout==='function'?authLogout({silent:true}):null).finally(()=>{loggingOut=false;last=Date.now();save();});
  };
  ['pointerdown','keydown','touchstart','wheel','scroll','click'].forEach(type=>window.addEventListener(type,touch,{passive:true,capture:true}));
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible')check();
    else save();
  });
  window.addEventListener('pageshow',check,{passive:true});
  timer=setInterval(check,30*1000);
  window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});
})();

/* v96: edit soal dari layar kuis (admin/helper) */
window.clinedEditCurrentQuiz=function(){
  const q=quiz[pos]; if(!q||!q.rid||!q.bank)return showToast("Soal ini belum bisa diedit.",true);
  const t={qid:q.rid,onSaved:raw=>{
    const b=BANKS[q.bank];const i=b?.data?.findIndex(x=>String(x.id)===String(q.rid));if(i>=0)b.data[i]={...b.data[i],...raw};
    const ord=q._order||raw.opsi.map((_,k)=>k);
    q.soal=raw.soal;q.opsi=ord.map(k=>raw.opsi[k]);q.jawabanBenar=ord.indexOf(raw.jawabanBenar);
    q.pembahasan=coreExplanation(raw);q.pembahasanPilihan=ord.map(k=>optionExplanation(raw,k)||"Belum ada pembahasan khusus untuk opsi ini.");q.catatanKlinis=raw.catatanKlinis||"";
    try{renderQuestion(true);}catch(e){console.warn(e);}
  }};
  if(String(q.bank).startsWith("server-uab-"))t.packageId=String(q.bank).slice("server-uab-".length);else t.bankId=q.bank;
  window.clinedEditQuestion(t);
};
