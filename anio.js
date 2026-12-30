// «Tu año»: resumen de 12 meses con gráficas propias (SVG), sin librerías.
// filas: [{k:"AAAA-MM", ing, sale, ahorro, horm, int, cats:{categoria: valor}}] ordenadas por mes
const MES3=["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
const m3 = k => MES3[+k.slice(5,7)-1];
const suma = (a,f) => a.reduce((s,x)=>s+(+f(x)||0),0);

export function resumenAnio(filas){
  const n=filas.length;
  if(!n) return null;
  const ing=suma(filas,x=>x.ing), sale=suma(filas,x=>x.sale), ahorro=ing-sale;
  const tasa = ing>0 ? ahorro/ing : 0;
  const conDatos=filas.filter(x=>x.ing>0||x.sale>0);
  const orden=[...conDatos].sort((a,b)=>(b.ing-b.sale)-(a.ing-a.sale));
  const mejor=orden[0]||null, peor=orden.length>1?orden[orden.length-1]:null;
  // categorías: total del año y cómo cambió (últimos 3 meses contra los 3 anteriores)
  const cats={}; filas.forEach(f=>Object.entries(f.cats||{}).forEach(([c,v])=>{ cats[c]=(cats[c]||0)+(+v||0); }));
  const top=Object.entries(cats).filter(([,v])=>v>0.5).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([c,v])=>({cat:c,total:v,alMes:v/Math.max(1,conDatos.length)}));
  const ult=filas.slice(-3), ant=filas.slice(-6,-3);
  const cambios=[];
  if(ant.length===3){
    const nombres=new Set([...ult,...ant].flatMap(f=>Object.keys(f.cats||{})));
    nombres.forEach(c=>{ const a=suma(ant,f=>(f.cats||{})[c])/3, b=suma(ult,f=>(f.cats||{})[c])/3; const d=b-a;
      if(Math.max(a,b)>=20000 && Math.abs(d)>=Math.max(15000,a*0.15)) cambios.push({cat:c,antes:a,ahora:b,dif:d,pct:a>0?d/a:1}); });
    cambios.sort((x,y)=>Math.abs(y.dif)-Math.abs(x.dif));
  }
  let acum=0; const acumulado=filas.map(f=>{ acum+=f.ing-f.sale; return {k:f.k, v:acum}; });
  return { meses:n, mesesConDatos:conDatos.length, ing, sale, ahorro, tasa, horm:suma(filas,x=>x.horm), int:suma(filas,x=>x.int),
    mejor, peor, top, sube:cambios.filter(x=>x.dif>0).slice(0,3), baja:cambios.filter(x=>x.dif<0).slice(0,3), acumulado };
}

// Barras: lo que entra contra lo que sale, mes a mes
export function graficaMeses(filas, fmt){
  const W=Math.max(320, filas.length*56), H=200, pb=26, pt=12, gw=W/filas.length, bw=Math.min(14,(gw-14)/2);
  const max=Math.max(1,...filas.flatMap(f=>[f.ing,f.sale]));
  let s="";
  [0.5,1].forEach(t=>{ const y=(H-pb-(H-pb-pt)*t).toFixed(1); s+=`<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="var(--line)" stroke-dasharray="3 4"/>`; });
  filas.forEach((f,i)=>{
    const x0=i*gw+gw/2-bw-1;
    [[f.ing,"var(--ingreso)","Entró"],[f.sale,"var(--gasto)","Salió"]].forEach(([v,col,l],j)=>{ const h=Math.max(0,(H-pb-pt)*v/max);
      s+=`<rect class="an-bar" style="--d:${i*40}ms" x="${(x0+j*(bw+2)).toFixed(1)}" y="${(H-pb-h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${col}"><title>${l} en ${m3(f.k)}: ${fmt(v)}</title></rect>`; });
    s+=`<text x="${(i*gw+gw/2).toFixed(1)}" y="${H-7}" text-anchor="middle" font-size="12" fill="var(--muted)">${m3(f.k)}</text>`;
  });
  return `<svg class="an-svg" viewBox="0 0 ${W} ${H}" style="min-width:${filas.length*44}px" role="img" aria-label="Lo que entró y salió cada mes">${s}</svg>`;
}

// Línea: cuánto llevas ahorrado en el año (sube cuando sobra, baja cuando falta)
export function graficaAcumulado(acum, fmt){
  const W=Math.max(320, acum.length*56), H=150, p=14;
  const vs=acum.map(a=>a.v), min=Math.min(0,...vs), max=Math.max(1,...vs), rango=max-min||1;
  const X=i=>acum.length===1?W/2:p+i*(W-2*p)/(acum.length-1), Y=v=>p+(H-2*p)*(1-(v-min)/rango);
  const pts=acum.map((a,i)=>`${X(i).toFixed(1)},${Y(a.v).toFixed(1)}`).join(" ");
  const area=`${X(0).toFixed(1)},${Y(0).toFixed(1)} ${pts} ${X(acum.length-1).toFixed(1)},${Y(0).toFixed(1)}`;
  const fin=acum[acum.length-1];
  return `<svg class="an-svg" viewBox="0 0 ${W} ${H}" style="min-width:${acum.length*44}px" role="img" aria-label="Ahorro acumulado del año: ${fmt(fin.v)}">
    <line x1="0" x2="${W}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" stroke="var(--line-strong)" stroke-dasharray="2 4"/>
    <polygon points="${area}" fill="color-mix(in srgb,${fin.v>=0?"var(--ingreso)":"var(--gasto)"} 16%,transparent)"/>
    <polyline class="an-linea" points="${pts}" fill="none" stroke="${fin.v>=0?"var(--ingreso)":"var(--gasto)"}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" pathLength="1"/>
    ${acum.map((a,i)=>`<circle cx="${X(i).toFixed(1)}" cy="${Y(a.v).toFixed(1)}" r="${i===acum.length-1?4.5:3}" fill="var(--surface)" stroke="${a.v>=0?"var(--ingreso)":"var(--gasto)"}" stroke-width="2"><title>${m3(a.k)}: ${fmt(a.v)}</title></circle>`).join("")}
  </svg>`;
}
