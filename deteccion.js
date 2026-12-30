// Detecta suscripciones y cobros que se repiten cada mes a partir de los movimientos.
const SERVICIOS = [
  ["Netflix",/netflix/],["Spotify",/spotify/],["Disney+",/disney/],["Max",/\bhbo\b|\bmax\b/],["Prime Video",/prime video|amazon prime|primevideo/],
  ["YouTube Premium",/youtube/],["iCloud",/icloud|apple\.com|apple one|itunes/],["Google One",/google one|google storage|google play/],["ChatGPT",/chatgpt|openai/],
  ["Rappi Prime",/rappi ?prime|rappi pro/],["Gimnasio",/gimnasio|\bgym\b|smart ?fit|bodytech|spinning center|stark/],["Claro",/\bclaro\b/],["Movistar",/movistar/],
  ["Tigo",/\btigo\b|une\b/],["ETB",/\betb\b/],["WOM",/\bwom\b/],["DirecTV",/directv|dgo\b/],["Crunchyroll",/crunchyroll/],["Deezer",/deezer/],
  ["Xbox Game Pass",/xbox|game ?pass/],["PlayStation Plus",/playstation|ps ?plus|psn/],["Canva",/canva/],["Microsoft 365",/microsoft|office 365|m365/],
  ["Adobe",/adobe/],["Duolingo",/duolingo/],["Paramount+",/paramount/],["Mubi",/\bmubi\b/],["Apple Music",/apple music/],["Uber One",/uber one/],["Didi",/\bdidi\b/]
];
const VACIAS = new Set(["pago","pague","compra","de","del","la","el","en","a","por","mes","mensual","cuota","suscripcion","plan","cobro","tarjeta","con","y","mi","al"]);
export function claveTexto(t){
  return String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9+. ]/g," ")
    .split(/\s+/).filter(w=>w && !VACIAS.has(w) && !/^\d+([.,]\d+)?$/.test(w)).slice(0,3).join(" ");
}
export function servicioDe(t){
  const s=String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  for(const [n,re] of SERVICIOS) if(re.test(s)) return n;
  return null;
}
const mediana = a => { const b=[...a].sort((x,y)=>x-y); const k=b.length>>1; return b.length%2?b[k]:(b[k-1]+b[k])/2; };
const mesIdx = k => { const [y,m]=k.split("-").map(Number); return y*12+m-1; };

// months: {AAAA-MM: {movs, gastos}}; hoyMes: AAAA-MM; ignorar: lista de claves descartadas
export function detectarRecurrentes(months, hoyMes, ignorar=[]){
  const fin=mesIdx(hoyMes), ini=fin-6;
  const grupos=new Map();
  for(const [k,m] of Object.entries(months||{})){
    if(!/^\d{4}-\d{2}$/.test(k)) continue; const i=mesIdx(k); if(i<ini||i>fin) continue;
    for(const x of (m.movs||[])){
      if(x.tipo==="ingreso" || x.repId || !(+x.monto>0) || !x.desc) continue;
      const serv=servicioDe(x.desc), clave=serv ? "s:"+serv : "t:"+claveTexto(x.desc);
      if(clave==="t:") continue;
      if(!grupos.has(clave)) grupos.set(clave,{clave, nombre:serv||x.desc.trim(), serv, items:[]});
      grupos.get(clave).items.push({mes:k, i, dia:+String(x.fecha||"").slice(8,10)||1, monto:+x.monto, cat:x.cat, medio:x.medio});
    }
  }
  // lo que ya es fijo este mes o en los repetidos no se sugiere
  const act=months[hoyMes]||{gastos:[]};
  const fijos=new Set((act.gastos||[]).flatMap(g=>[ "t:"+claveTexto(g.nombre), servicioDe(g.nombre)?"s:"+servicioDe(g.nombre):"" ]).filter(Boolean));
  const fuera=new Set(ignorar);
  const res=[];
  for(const g of grupos.values()){
    if(fijos.has(g.clave) || fuera.has(g.clave)) continue;
    // un cobro por mes: si hay varios en un mes, el más parecido a la mediana
    const porMes=new Map(); g.items.forEach(it=>{ (porMes.get(it.mes)||porMes.set(it.mes,[]).get(it.mes)).push(it); });
    const med0=mediana(g.items.map(x=>x.monto));
    const uno=[...porMes.values()].map(l=>l.sort((a,b)=>Math.abs(a.monto-med0)-Math.abs(b.monto-med0))[0]).sort((a,b)=>a.i-b.i);
    // si en un mes hay muchos con el mismo nombre (mercado, almuerzo), es gasto del día a día, no un cobro mensual
    const variosPorMes=[...porMes.values()].filter(l=>l.length>2).length;
    if(variosPorMes>=2) continue;
    const meses=uno.length; if(meses<2) continue;
    const montos=uno.map(x=>x.monto), med=mediana(montos);
    const parecidos=montos.filter(v=>Math.abs(v-med)<=Math.max(med*0.15,1500)).length;
    const dias=uno.map(x=>x.dia), dmed=mediana(dias), dispersion=Math.max(...dias.map(d=>Math.abs(d-dmed)));
    // meses seguidos al final del periodo
    let seguidos=1; for(let j=uno.length-1;j>0;j--){ if(uno[j].i-uno[j-1].i===1) seguidos++; else break; }
    const reciente = fin-uno[uno.length-1].i <= 1;
    const ok = reciente && parecidos>=Math.max(2,meses-1) && (
      (g.serv && seguidos>=2) ||
      (meses>=3 && seguidos>=3 && dispersion<=6)
    );
    if(!ok) continue;
    const ult=uno[uno.length-1];
    const cats=g.items.map(x=>x.cat).filter(Boolean); const cat=g.serv && !["Gimnasio","Claro","Movistar","Tigo","ETB","WOM","Didi"].includes(g.serv) ? "Suscripciones" : (cats.sort((a,b)=>cats.filter(c=>c===b).length-cats.filter(c=>c===a).length)[0]||"Otros");
    res.push({clave:g.clave, nombre:g.nombre.charAt(0).toUpperCase()+g.nombre.slice(1), monto:Math.round(ult.monto), dia:Math.round(dmed), meses, seguidos, cat, medio:ult.medio||"efectivo", conocido:!!g.serv});
  }
  return res.sort((a,b)=>(b.conocido-a.conocido)||(b.meses-a.meses)||(b.monto-a.monto));
}
export function claveDe(desc){ const s=servicioDe(desc); return s ? "s:"+s : "t:"+claveTexto(desc); }
