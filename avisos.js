// Avisos de pagos en el celular (app nativa): uno el día anterior y otro el mismo día, por cada pago pendiente.
// Se vuelven a programar cada vez que cambian tus datos. En la web no hay avisos con la app cerrada: se usa el calendario.
const P = () => (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications) || null;
const LLAVE = "pr:avisos";
export const AVISOS_DEF = { activos:false, antes:19, dia:8 };
export function leerAjusteAvisos(){ try{ return Object.assign({}, AVISOS_DEF, JSON.parse(localStorage.getItem(LLAVE)||"{}")); }catch(_){ return {...AVISOS_DEF}; } }
export function guardarAjusteAvisos(a){ try{ localStorage.setItem(LLAVE, JSON.stringify(a)); }catch(_){} }
export const hayAvisos = () => !!P();

// id numérico estable para cada aviso (el sistema pide enteros de 32 bits)
export function idAviso(txt){ let h=2166136261; for(let i=0;i<txt.length;i++){ h^=txt.charCodeAt(i); h=Math.imul(h,16777619); } return (h>>>1) % 2000000000 + 1; }
const sumarMeses=(f,n)=>{ const [y,m,d]=f.split("-").map(Number); const t=new Date(y,m-1+n,1); const dim=new Date(t.getFullYear(),t.getMonth()+1,0).getDate(); return `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,"0")}-${String(Math.min(d,dim)).padStart(2,"0")}`; };
const enFecha=(f,h)=>{ const [y,m,d]=f.split("-").map(Number); return new Date(y,m-1,d,h,0,0,0); };

// eventos: [{id, titulo, fecha:"AAAA-MM-DD", repite, intervalo, monto}] → lista de avisos para los próximos 45 días
export function planearAvisos(eventos, ajuste, ahora=new Date(), dinero=v=>String(v)){
  const out=[], lim=new Date(ahora.getTime()+45*86400000);
  for(const e of eventos){
    const fechas=[e.fecha]; if(e.repite){ let f=e.fecha; for(let k=0;k<2;k++){ f=sumarMeses(f, e.intervalo||1); fechas.push(f); } }
    for(const f of fechas){
      const valor = +e.monto>0 ? ` · ${dinero(e.monto)}` : "";
      const vispera=new Date(enFecha(f,ajuste.antes).getTime()-86400000), mismo=enFecha(f,ajuste.dia);
      if(vispera>ahora && vispera<lim) out.push({id:idAviso(e.id+"|"+f+"|v"), title:`Mañana: ${e.titulo}`, body:`Toca para verlo en tu presupuesto${valor}.`, schedule:{at:vispera, allowWhileIdle:true}, extra:{ev:e.id,fecha:f}});
      if(mismo>ahora && mismo<lim) out.push({id:idAviso(e.id+"|"+f+"|d"), title:`Hoy: ${e.titulo}`, body:`Recuerda marcarlo como pagado${valor}.`, schedule:{at:mismo, allowWhileIdle:true}, extra:{ev:e.id,fecha:f}});
    }
  }
  out.sort((a,b)=>a.schedule.at-b.schedule.at);
  return out.slice(0,60);   // Android limita la cantidad de alarmas por app
}

let ultima="";
export async function programarAvisos(eventos, dinero){
  const ln=P(); if(!ln) return {ok:false, motivo:"sin-app"};
  const a=leerAjusteAvisos();
  const lista = a.activos ? planearAvisos(eventos, a, new Date(), dinero) : [];
  const firma=JSON.stringify(lista.map(x=>[x.id,+x.schedule.at,x.body]));
  if(firma===ultima) return {ok:true, n:lista.length, igual:true};
  try{
    const pend=await ln.getPending(); const ids=((pend&&pend.notifications)||[]).map(n=>({id:n.id}));
    if(ids.length) await ln.cancel({notifications:ids});
    if(lista.length){
      await ln.createChannel?.({id:"pagos", name:"Pagos", description:"Avisos de pagos del mes", importance:4, visibility:1}).catch(()=>{});
      await ln.schedule({notifications:lista.map(x=>({...x, channelId:"pagos", smallIcon:"ic_stat_libra", isExactNotification:false}))});   // sin alarmas exactas: no pide permisos especiales
    }
    ultima=firma; return {ok:true, n:lista.length};
  }catch(e){ console.error(e); return {ok:false, motivo:String(e&&e.message||e)}; }
}
export async function pedirPermisoAvisos(){
  const ln=P(); if(!ln) return false;
  try{ let s=await ln.checkPermissions(); if(s.display!=="granted") s=await ln.requestPermissions(); return s.display==="granted"; }catch(_){ return false; }
}
