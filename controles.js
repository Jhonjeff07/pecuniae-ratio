// Controles propios: listas, fechas y meses con el diseño de la app, sin los selectores del sistema.
// El valor sigue en el <select>/<input> original (oculto), así la lógica de la app no cambia.
const MESES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
const MES3 = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
const DIAS = ["L","M","M","J","V","S","D"];
const pad = n => String(n).padStart(2,"0");
const iso = (y,m,d) => `${y}-${pad(m+1)}-${pad(d)}`;
const hoyISO = () => { const t=new Date(); return iso(t.getFullYear(),t.getMonth(),t.getDate()); };
const escH = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const FLECHA = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const CAL = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3.5 9.5h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`;
const IZQ = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const DER = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const OK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export function textoFecha(v){
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||""); if(!m) return "";
  const y=+m[1], mo=+m[2]-1, d=+m[3], t=new Date();
  return `${d} ${MES3[mo]}${y!==t.getFullYear()?" "+y:""}`;
}
export function textoMes(v){ const m=/^(\d{4})-(\d{2})$/.exec(v||""); return m ? `${MESES[+m[2]-1]} ${m[1]}` : ""; }

let abierto=null;   // {pop, el, btn}
export function hayControlAbierto(){ return !!abierto; }
export function cerrarControl(){ if(!abierto) return false; const {pop,btn}=abierto; abierto=null; pop.classList.add("sale"); setTimeout(()=>pop.remove(),140); if(btn&&btn.isConnected){ btn.setAttribute("aria-expanded","false"); btn.focus({preventScroll:true}); } return true; }

function emitir(el){ el.dispatchEvent(new Event("input",{bubbles:true})); el.dispatchEvent(new Event("change",{bubbles:true})); }

function abrir(btn, el, html, onClick, onKey){
  cerrarControl();
  const pop=document.createElement("div");
  pop.className="pr-pop"; pop.setAttribute("role","dialog");
  pop.innerHTML=`<div class="pr-pop-b">${html}</div>`;
  document.body.appendChild(pop);
  colocar(pop, btn);
  btn.setAttribute("aria-expanded","true");
  abierto={pop,el,btn};
  pop.addEventListener("click", e=>{ e.stopPropagation(); onClick(e, pop); });
  pop.addEventListener("keydown", e=>{ if(e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); cerrarControl(); return; } onKey && onKey(e,pop); });
  requestAnimationFrame(()=>{ pop.classList.add("entra"); const f=pop.querySelector("[aria-selected='true'],[aria-current='date'],[data-hoy],button"); if(f) f.focus({preventScroll:true}); if(f&&f.scrollIntoView) f.scrollIntoView({block:"nearest"}); });
  return pop;
}
function colocar(pop, btn){
  const celular = innerWidth < 700;
  pop.classList.toggle("hoja", celular);
  if(celular) return;
  const r=btn.getBoundingClientRect(), w=Math.max(r.width, 328), h=Math.min(pop.offsetHeight||380, 460);
  let left=Math.min(Math.max(8, r.left), innerWidth-w-8), top=r.bottom+6;
  if(top+h>innerHeight-8) top=Math.max(8, r.top-h-6);
  Object.assign(pop.style,{left:left+"px",top:top+"px",width:w+"px"});
}
document.addEventListener("click", e=>{ if(abierto && !abierto.pop.contains(e.target) && e.target!==abierto.btn && !abierto.btn.contains(e.target)) cerrarControl(); }, true);
addEventListener("resize", ()=>{ if(abierto) cerrarControl(); });

// ---------- Lista ----------
function etiquetaSel(sel){ const o=sel.options[sel.selectedIndex]; return o ? o.textContent.trim() : ""; }
function mejorarSelect(sel){
  sel.dataset.pr="1"; sel.classList.add("pr-oculto"); sel.tabIndex=-1; sel.setAttribute("aria-hidden","true");
  const b=document.createElement("button"); b.type="button"; b.className="pr-campo pr-sel"; b.setAttribute("aria-haspopup","listbox"); b.setAttribute("aria-expanded","false");
  const lab = sel.getAttribute("aria-label"); if(lab) b.setAttribute("aria-label", lab);
  if(sel.disabled) b.disabled=true;
  const pinta=()=>{ b.innerHTML=`<span>${escH(etiquetaSel(sel))}</span>${FLECHA}`; };
  pinta(); sel.addEventListener("change", pinta);
  sel.after(b);
  b.addEventListener("click", e=>{ e.preventDefault(); e.stopPropagation(); if(abierto&&abierto.btn===b){ cerrarControl(); return; } abrirLista(b, sel, pinta); });
  b.addEventListener("keydown", e=>{ if(e.key==="ArrowDown"||e.key==="ArrowUp"){ e.preventDefault(); abrirLista(b, sel, pinta); } });
}
function abrirLista(b, sel, pinta){
  const ops=[...sel.options].map((o,i)=>`<button type="button" class="pr-op" role="option" data-i="${i}" aria-selected="${i===sel.selectedIndex}" ${o.disabled?"disabled":""}><span>${escH(o.textContent.trim())}</span>${i===sel.selectedIndex?OK:""}</button>`).join("");
  const titulo = (b.closest("label")&&b.closest("label").firstChild&&b.closest("label").firstChild.nodeType===3) ? b.closest("label").firstChild.textContent.trim() : (sel.getAttribute("aria-label")||"Elige una opción");
  abrir(b, sel, `<div class="pr-tit">${escH(titulo)}</div><div class="pr-lista" role="listbox">${ops}</div>`,
    (e)=>{ const op=e.target.closest(".pr-op"); if(!op||op.disabled) return; const i=+op.dataset.i; if(i!==sel.selectedIndex){ sel.selectedIndex=i; emitir(sel); } pinta(); cerrarControl(); },
    (e,pop)=>{ const ops=[...pop.querySelectorAll(".pr-op:not([disabled])")]; const k=ops.indexOf(document.activeElement);
      if(e.key==="ArrowDown"){ e.preventDefault(); (ops[k+1]||ops[0]).focus(); }
      else if(e.key==="ArrowUp"){ e.preventDefault(); (ops[k-1]||ops[ops.length-1]).focus(); }
      else if(e.key.length===1){ const q=e.key.toLowerCase(); const o=ops.find((x,j)=>j>k&&x.textContent.trim().toLowerCase().startsWith(q))||ops.find(x=>x.textContent.trim().toLowerCase().startsWith(q)); if(o) o.focus(); } });
}

// ---------- Fecha ----------
function mejorarFecha(inp){
  inp.dataset.pr="1"; inp.classList.add("pr-oculto"); inp.tabIndex=-1; inp.setAttribute("aria-hidden","true");
  const b=document.createElement("button"); b.type="button"; b.className="pr-campo pr-fecha"; b.setAttribute("aria-haspopup","dialog"); b.setAttribute("aria-expanded","false");
  const pinta=()=>{ const t=textoFecha(inp.value); b.innerHTML=`${CAL}<span class="${t?"":"pr-vacio"}">${t||"Elegir fecha"}</span>`; b.setAttribute("aria-label",(t?"Fecha: "+t:"Elegir fecha")); };
  pinta(); inp.addEventListener("change", pinta); inp.addEventListener("input", pinta);
  inp.after(b);
  b.addEventListener("click", e=>{ e.preventDefault(); e.stopPropagation(); if(abierto&&abierto.btn===b){ cerrarControl(); return; } pinta(); abrirCal(b, inp, pinta); });
}
function abrirCal(b, inp, pinta){
  const v=/^(\d{4})-(\d{2})-(\d{2})$/.exec(inp.value||"")||/^(\d{4})-(\d{2})-(\d{2})$/.exec(hoyISO());
  let y=+v[1], m=+v[2]-1;
  const min=inp.min||"", max=inp.max||"";
  const html=()=>{
    const pri=(new Date(y,m,1).getDay()+6)%7, n=new Date(y,m+1,0).getDate(), hoy=hoyISO();
    let celdas=""; for(let i=0;i<pri;i++) celdas+=`<span></span>`;
    for(let d=1; d<=n; d++){ const f=iso(y,m,d); const fuera=(min&&f<min)||(max&&f>max);
      celdas+=`<button type="button" class="pr-dia${f===hoy?" hoy":""}" data-f="${f}" ${f===inp.value?'aria-current="date"':""} ${f===hoy?"data-hoy":""} ${fuera?"disabled":""} aria-label="${d} de ${MESES[m]} de ${y}">${d}</button>`; }
    const puedeAtras=!min||iso(y,m,1)>min, puedeAdel=!max||iso(y,m,n)<max;
    return `<div class="pr-cal-h"><button type="button" class="pr-nav" data-nav="-1" aria-label="Mes anterior" ${puedeAtras?"":"disabled"}>${IZQ}</button><b>${MESES[m]} ${y}</b><button type="button" class="pr-nav" data-nav="1" aria-label="Mes siguiente" ${puedeAdel?"":"disabled"}>${DER}</button></div>
      <div class="pr-sem">${DIAS.map(d=>`<span>${d}</span>`).join("")}</div><div class="pr-dias">${celdas}</div>
      <div class="pr-pie">${(!min||hoyISO()>=min)&&(!max||hoyISO()<=max)?`<button type="button" class="pr-txt" data-f="${hoyISO()}">Hoy</button>`:"<span></span>"}${inp.required?"":`<button type="button" class="pr-txt" data-f="">Sin fecha</button>`}</div>`;
  };
  const pop=abrir(b, inp, html(),
    (e,pop)=>{ const nav=e.target.closest("[data-nav]"); if(nav&&!nav.disabled){ m+=+nav.dataset.nav; if(m<0){m=11;y--;} if(m>11){m=0;y++;} pop.firstChild.innerHTML=html(); const f=pop.querySelector(`[data-nav="${nav.dataset.nav}"]`); if(f) f.focus(); return; }
      const d=e.target.closest("[data-f]"); if(!d||d.disabled) return; if(inp.value!==d.dataset.f){ inp.value=d.dataset.f; emitir(inp); } pinta(); cerrarControl(); },
    (e,pop)=>{ const a=document.activeElement; if(!a||!a.classList.contains("pr-dia")) return; const paso={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key]; if(!paso) return; e.preventDefault();
      const dias=[...pop.querySelectorAll(".pr-dia")]; const k=dias.indexOf(a)+paso; if(dias[k]) dias[k].focus(); });
  pop.classList.add("pr-cal");
}

// ---------- Mes ----------
function mejorarMes(inp){
  inp.dataset.pr="1"; inp.classList.add("pr-oculto"); inp.tabIndex=-1; inp.setAttribute("aria-hidden","true");
  const b=document.createElement("button"); b.type="button"; b.className="pr-campo pr-fecha"; b.setAttribute("aria-haspopup","dialog"); b.setAttribute("aria-expanded","false");
  const pinta=()=>{ const t=textoMes(inp.value); b.innerHTML=`${CAL}<span class="${t?"":"pr-vacio"}">${t||"Elegir mes"}</span>`; b.setAttribute("aria-label",t?"Mes: "+t:"Elegir mes"); };
  pinta(); inp.addEventListener("change", pinta);
  inp.after(b);
  b.addEventListener("click", e=>{ e.preventDefault(); e.stopPropagation(); if(abierto&&abierto.btn===b){ cerrarControl(); return; } pinta(); abrirMes(b, inp, pinta); });
}
function abrirMes(b, inp, pinta){
  const v=/^(\d{4})-(\d{2})$/.exec(inp.value||""); let y=v?+v[1]:new Date().getFullYear();
  const min=inp.min||"", max=inp.max||"";
  const html=()=>`<div class="pr-cal-h"><button type="button" class="pr-nav" data-nav="-1" aria-label="Año anterior">${IZQ}</button><b>${y}</b><button type="button" class="pr-nav" data-nav="1" aria-label="Año siguiente">${DER}</button></div>
    <div class="pr-meses">${MES3.map((t,i)=>{ const k=`${y}-${pad(i+1)}`; const fuera=(min&&k<min)||(max&&k>max); return `<button type="button" class="pr-mes" data-k="${k}" ${k===inp.value?'aria-current="date"':""} ${fuera?"disabled":""} aria-label="${MESES[i]} ${y}">${t}</button>`; }).join("")}</div>
    ${inp.required?"":`<div class="pr-pie"><span></span><button type="button" class="pr-txt" data-k="">Sin mes</button></div>`}`;
  const pop=abrir(b, inp, html(), (e,pop)=>{ const nav=e.target.closest("[data-nav]"); if(nav){ y+=+nav.dataset.nav; pop.firstChild.innerHTML=html(); return; }
    const k=e.target.closest("[data-k]"); if(!k||k.disabled) return; if(inp.value!==k.dataset.k){ inp.value=k.dataset.k; emitir(inp); } pinta(); cerrarControl(); });
  pop.classList.add("pr-cal");
}

// ---------- Ventana propia en lugar de prompt()/confirm() ----------
export function preguntar({titulo, texto="", valor="", aceptar="Aceptar", cancelar="Cancelar", campo=true}){
  return new Promise(res=>{
    const v=document.createElement("div"); v.className="pr-dlg"; v.setAttribute("role","dialog"); v.setAttribute("aria-modal","true");
    v.innerHTML=`<div class="pr-dlg-c"><h3>${escH(titulo)}</h3>${texto?`<p>${escH(texto)}</p>`:""}${campo?`<input class="pr-dlg-i" value="${escH(valor)}">`:""}<div class="pr-dlg-b"><button type="button" class="btn" data-r="0">${escH(cancelar)}</button><button type="button" class="btn primary" data-r="1">${escH(aceptar)}</button></div></div>`;
    document.body.appendChild(v); requestAnimationFrame(()=>v.classList.add("entra"));
    const i=v.querySelector("input"); (i||v.querySelector('[data-r="1"]')).focus();
    const fin=r=>{ v.remove(); res(r ? (campo ? i.value : true) : null); };
    v.addEventListener("click", e=>{ const b=e.target.closest("[data-r]"); if(b) fin(b.dataset.r==="1"); else if(e.target===v) fin(false); });
    v.addEventListener("keydown", e=>{ if(e.key==="Escape") fin(false); if(e.key==="Enter"&&campo) fin(true); });
  });
}

export function mejorarControles(raiz=document){
  raiz.querySelectorAll('select:not([data-pr])').forEach(mejorarSelect);
  raiz.querySelectorAll('input[type="date"]:not([data-pr])').forEach(mejorarFecha);
  raiz.querySelectorAll('input[type="month"]:not([data-pr])').forEach(mejorarMes);
}
let programado=false;
export function vigilarControles(){
  mejorarControles();
  new MutationObserver(()=>{ if(programado) return; programado=true; queueMicrotask(()=>{ programado=false; mejorarControles(); if(abierto&&!abierto.btn.isConnected) cerrarControl(); }); })
    .observe(document.body,{childList:true,subtree:true});
}
