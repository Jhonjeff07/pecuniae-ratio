import { firebaseConfig } from "./firebase-config.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithCredential, reauthenticateWithPopup, reauthenticateWithCredential, signOut, deleteUser, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { initializeFirestore, getFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, getDocs, getDoc, setDoc, deleteDoc, updateDoc, writeBatch, onSnapshot, waitForPendingWrites, terminate, clearIndexedDbPersistence } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { ahorroEn, proyectarAhorro, metaEstado, TIPOS_AHORRO, TIPOS_META, toDate, addMonths } from "./ahorros.js";
import { abrirTeclado, cerrarTeclado, crearPin, pinCorrecto, tecladoAbierto, limpiarFallos, mensajeTeclado } from "./clave.js";
import { interpretar, aprenderDe } from "./frase.js";
import { NAVEGADORES, navegadorActual, puedeUnToque, instalarUnToque, estaInstalada, yaLaInstalo, esCelular, NATIVA } from "./instalar.js";
import { prestamoEstado, venceEnMes, iso2t, addMonthsISO } from "./prestamos.js";
import { mIdx, idxKey, daysIn, FREQ, factor, tasaMes, cardState, creditState, consejos, ordenPago, CLASES_ROTATIVAS, TIPOS_CUOTAS, cuotaNeta, tasaDesdeCuota } from "./engine.js";
import { ic, icCat, IC_CAT, ponerSprite } from "./iconos.js";
import { vacio } from "./ilustraciones.js";
import { leerArchivo, reconocer, escribirXLSX, norm } from "./importar.js";
import { simularPlan } from "./plan.js";
import { cuotaFija, mvDeEa, meAlcanza, dividir, planAhorro, calcular } from "./pita.js";
import { vigilarControles, cerrarControl } from "./controles.js";
import { detectarRecurrentes, claveDe } from "./deteccion.js";
import { resumenAnio, graficaMeses, graficaAcumulado } from "./anio.js";
import { leerAjusteAvisos, guardarAjusteAvisos, programarAvisos, pedirPermisoAvisos, hayAvisos } from "./avisos.js";
import { MONEDAS, monedaPor, extraerMoneda, tasaGuardada, guardarTasaManual, actualizarTasas, fechaTasas } from "./monedas.js";
import { libra, libraEquilibra, pita } from "./libra.js";

// ---------- Utilidades ----------
const $ = s => document.querySelector(s);
// La marca que se dibuja mientras carga (viene en index.html)
const LOADER = (document.querySelector("#root")||{}).innerHTML || "";
const fmt = new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0});
const fmtN = new Intl.NumberFormat("es-CO",{maximumFractionDigits:0});
const money = v => fmt.format(Math.round(v||0)).replace(/\u00a0/g," ");
const numTxt = v => (v||v===0) ? fmtN.format(Math.round(v)) : "";
const parseMoney = s => { const d = String(s==null?"":s).replace(/[^\d-]/g,""); const n = parseInt(d,10); return isNaN(n)?0:n; };
const parseTasa = s => { const t=String(s==null?"":s).replace(/[\s$]/g,""); const n=parseFloat(/,\d{1,2}$/.test(t)?t.replace(/\./g,"").replace(",","."):t.replace(/\.(?=\d{3}(\D|$))/g,"").replace(",",".")); return isNaN(n)?0:n; };
const parseNum = s => { const n = parseFloat(String(s==null?"":s).replace(/\s/g,"").replace(",",".")); return isNaN(n)?0:n; };
const esc = s => String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid = () => Math.random().toString(36).slice(2,9);
const pad = n => String(n).padStart(2,"0");
const todayISO = () => { const d=new Date(); return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()); };
const thisMonth = () => todayISO().slice(0,7);
const MESES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
const mesCorto = k => { const [y,m]=k.split("-").map(Number); const t=MESES[m-1]; return t.charAt(0).toUpperCase()+t.slice(1,3)+" "+String(y).slice(2); };
const monthName = k => { const [y,m]=k.split("-").map(Number); return MESES[m-1]+" "+y; };
const monthShort = k => { const [y,m]=k.split("-").map(Number); return MESES[m-1].slice(0,3)+" "+String(y).slice(2); };
const nextMonth = k => { let [y,m]=k.split("-").map(Number); m++; if(m>12){m=1;y++;} return y+"-"+pad(m); };
const LOGO = "icons/logo.svg";
const VERSION_APP = "v40";
// Une datos cortos con comas (sin puntos medios)
const junto = (...xs) => xs.filter(Boolean).join(", ");
const MIN_FUERA = 5;   // minutos en segundo plano antes de volver a pedir la clave
const sum = (a,f) => a.reduce((s,x)=>s+(f?f(x):x),0);

const CAT_GASTO = ["Vivienda","Servicios","Mercado","Transporte","Educación","Salud","Personal","Ocio","Suscripciones","Hogar","Familia","Otros"];
const CAT_MOV = ["Comida","Mercado","Transporte","Ocio","Personal","Salud","Hogar","Otros"];
const CAT_HORMIGA = ["Tinto o café","Gaseosa o jugo","Snack o dulce","Domicilio","Apps y suscripciones","Transporte corto","Cigarrillos","Antojo","Otro"];
const GOOGLE_SVG = `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`;

// ---------- Firebase ----------
const configured = firebaseConfig && firebaseConfig.apiKey && !String(firebaseConfig.apiKey).includes("PEGA_AQUI");
let app, auth, db;
if(configured){
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  try{ db = initializeFirestore(app,{ localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
  catch(e){ db = getFirestore(app); }
}

// ---------- Estado ----------
const S = { pleg:{}, user:null, months:{}, perfil:null, cur:null, open:new Set(), guia:null, help:null, dlg:null, tab:"hoy", movTipo:"gasto", undo:null, menu:false, confirmDel:false, confirmAll:false, installEvt:null };

function blankMonth(k){
  return { v:3, mes:k, metaAhorroPct:0, ingresos:[], gastos:[], ahorros:[], movs:[] };
}
// Defensa: datos con forma rara (una copia manipulada, un error de red) no deben tumbar la app.
const PELIGROSAS = new Set(["__proto__","constructor","prototype"]);
function limpio(o, prof=0){
  if(Array.isArray(o)) return o.filter(x=>x!==undefined).map(x=>limpio(x,prof+1));
  if(o && typeof o==="object"){ if(prof>12) return {}; const r={}; for(const k of Object.keys(o)) if(!PELIGROSAS.has(k)) r[k]=limpio(o[k],prof+1); return r; }
  if(typeof o==="string" && o.length>5000) return o.slice(0,5000);
  return o;
}
const lista = v => Array.isArray(v) ? v.filter(x=>x && typeof x==="object" && !Array.isArray(x)) : [];
const objeto = v => v && typeof v==="object" && !Array.isArray(v) ? v : {};
function normalize(m){
  m = limpio(objeto(m));
  const b = blankMonth(m.mes);
  for(const k of Object.keys(b)) if(m[k]==null) m[k]=b[k];
  for(const k of Object.keys(b)) if(Array.isArray(b[k])) m[k]=lista(m[k]);
  delete m.tarjetas; delete m.deudas;
  return m;
}
// Tarjetas, créditos y pagos viven en un documento aparte, porque duran varios meses.
function blankPerfil(){ return { v:5, inicio: thisMonth(), tarjetas:[], creditos:[], pagos:[], ahorros:[], metas:[], prestamos:[], guia:null, topes:{}, privacidad:null, pin:null, repetidos:[], planDeudas:{extra:0,estrategia:"avalancha"} }; }
function normalizePerfil(p){
  p = limpio(objeto(p));
  const mig = p.ahorros==null;
  const b=blankPerfil(); for(const k of Object.keys(b)) if(p[k]==null) p[k]=b[k];
  for(const k of Object.keys(b)) if(Array.isArray(b[k])) p[k]=lista(p[k]);
  p.topes=objeto(p.topes); p.planDeudas=objeto(p.planDeudas);
  p.noFijos=(Array.isArray(p.noFijos)?p.noFijos:[]).filter(x=>typeof x==="string"&&x.length<120).slice(-200);
  if(p.pin!=null && (typeof p.pin!=="object" || typeof p.pin.hash!=="string")) p.pin=null;
  if(mig){ migrarAhorros(p); S.migrado=true; }
  p.ahorros.forEach(a=>{ if(!Array.isArray(a.movs)) a.movs=[]; });
  if(!Array.isArray(p.prestamos)) p.prestamos=[];
  p.prestamos.forEach(x=>{ if(!Array.isArray(x.pagos)) x.pagos=[]; });
  p.tarjetas.forEach(t=>{ t.compras=lista(t.compras); t.minReal=objeto(t.minReal); });
  return p;
}
// Versión anterior: los ahorros vivían dentro de cada mes. Se pasan una sola vez a la lista nueva.
function migrarAhorros(p){
  const ks=Object.keys(S.months).sort(); const last=ks.length?S.months[ks[ks.length-1]]:null;
  if(!last || !Array.isArray(last.ahorros)) return;
  for(const a of last.ahorros){
    const acc={id:a.id||uid(),nombre:a.nombre||"",tipo:"Cuenta de ahorros",entidad:a.donde||"",apertura:last.mes+"-01",inicial:+a.saldo||0,tasa:a.tasa===""?"":(+a.tasa||0),aporte:+a.aporte||0,plazo:"",retencion:0,saldoReal:0,fechaReal:"",meta:"",movs:[]};
    if(+a.meta>0){ const mid=uid(); p.metas.push({id:mid,nombre:"Meta: "+(a.nombre||"ahorro"),tipo:"Otro",valor:+a.meta,porcentaje:100,fecha:"",extra:0}); acc.meta=mid; }
    p.ahorros.push(acc);
  }
}
const fcOf = k => k===thisMonth() ? toDate(todayISO()) : (k<thisMonth() ? toDate(idxKey(mIdx(k)+1)+"-01")-86400000 : toDate(idxKey(mIdx(k)+1)+"-01")-86400000);
const ctx = () => ({ months:S.months, pagos:S.perfil.pagos, start:mIdx(S.perfil.inicio), cur:mIdx(thisMonth()) });

// ---------- Guardado en Firebase ----------
const pending = new Map(); const chains = {};
// La bolita de la foto: titila en amarillo mientras guarda, verde y quieta cuando todo está guardado
let estadoTxt = "Todo guardado en tu cuenta";
function setStatus(t){
  const ok = t==="Guardado"||t==="Conectado", saving = t.startsWith("Guardando"), bad = /No se pudo|límite/.test(t);
  estadoTxt = ok ? "Todo guardado en tu cuenta" : (saving ? "Guardando…" : t);
  const el=$("#status"); if(!el) return;
  const antes = el.className;
  el.className = "sdot " + (ok?"st-ok":saving?"st-saving":bad?"st-bad":"st-warn") + (ok && antes.includes("st-saving") ? " listo" : "");
  const bt=el.closest("button"); if(bt){ bt.setAttribute("aria-label", estadoTxt); bt.title = estadoTxt; }
  const sr=$("#statusTxt"); if(sr && !saving) sr.textContent = estadoTxt;
}
// Tema claro / oscuro
const temaActual = () => document.documentElement.dataset.theme || (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
function cambiarTema(){
  const nuevo = temaActual()==="dark" ? "light" : "dark";
  document.documentElement.classList.add("tema-anim");
  document.documentElement.dataset.theme = nuevo;
  try{ localStorage.setItem("pr:tema", nuevo); }catch(_){}
  if(window.aplicarPaleta) window.aplicarPaleta();
  setTimeout(()=>document.documentElement.classList.remove("tema-anim"), 400);
}
// Guarda ya y confirma con un mensaje cuando la nube responde
function confirmSaved(msg, extra=""){
  flushAll();
  const x = extra ? " "+extra : "";
  if(!navigator.onLine){ toast(`${msg} en este dispositivo. Se sube a tu cuenta cuando vuelva el internet.${x}`); return; }
  Promise.all(Object.values(chains)).then(()=>{ const el=$("#status"); toast(el && el.classList.contains("st-bad") ? "No se pudo guardar. Revisa tu conexión." : `${msg} en tu cuenta.${x}`); });
}
// Libro que se está viendo: el propio o el de alguien que te invitó
const libroUid = () => S.libro || S.user.uid;
const enLibroAjeno = () => !!(S.user && S.libro && S.libro!==S.user.uid);
const LIBRO_KEY = () => `pr:libro:${S.user?S.user.uid:"x"}`;
const monthsCol = () => collection(db,"users",libroUid(),"meses");
const monthDoc = k => k==="perfil" ? doc(db,"users",libroUid(),"perfil","deudas") : doc(db,"users",libroUid(),"meses",k);
const privadoDoc = () => doc(db,"users",S.user.uid,"privado","clave");
function savePerfil(){ save("perfil"); }
function save(k){
  const key = k || S.cur;
  (key==="perfil" ? S.perfil : S.months[key]).actualizado = Date.now();
  clearTimeout(pending.get(key));
  setStatus("Guardando…");
  pending.set(key, setTimeout(()=>flush(key), 1200));
  reprogramarAvisos();
}
// Cerrar sesión borra de este dispositivo tus datos guardados (siguen seguros en tu cuenta),
// para que otra persona que use este celular o computador no los pueda ver.
async function cerrarSesionSegura(){
  flushAll();
  if(!navigator.onLine){ toast("Estás sin internet. Conéctate antes de cerrar sesión para que se suban tus últimos cambios."); return; }
  setStatus("Cerrando sesión…");
  try{ await Promise.race([waitForPendingWrites(db), new Promise((_,r)=>setTimeout(()=>r(new Error("lento")),15000))]); }
  catch(_){ toast("Aún no se suben tus últimos cambios. Espera un momento y vuelve a intentarlo."); setStatus("Guardando…"); return; }
  const uidv=S.user&&S.user.uid;
  try{ Object.keys(localStorage).filter(k=>k.startsWith("pr:copias:")||k==="pd:tab").forEach(k=>localStorage.removeItem(k)); }catch(_){}
  S.dlg=null; cerrarTeclado(true);
  try{ await signOut(auth); }catch(e){ console.error(e); }
  if(NATIVA){ try{ await Nativo("FirebaseAuthentication").signOut(); }catch(_){} try{ await Nativo("WidgetPR")?.limpiar(); }catch(_){} try{ const ln=Nativo("LocalNotifications"); const pd=ln&&await ln.getPending(); if(pd&&pd.notifications.length) await ln.cancel({notifications:pd.notifications.map(n=>({id:n.id}))}); }catch(_){} }
  try{ await terminate(db); await clearIndexedDbPersistence(db); }catch(e){ console.error(e); }
  try{ if("caches" in window){ for(const k of await caches.keys()) if(!k.startsWith("presupuesto-")) await caches.delete(k); } }catch(_){}
  location.reload();
}
// Borrar la cuenta: confirma con Google, borra todos los datos de la nube y luego la cuenta.
async function borrarCuenta(){
  const u=auth.currentUser; if(!u){ toast("Vuelve a entrar e inténtalo de nuevo."); return; }
  try{ await confirmarConGoogle(); }
  catch(e){ renderModal(); toast(e && e.code==="auth/user-mismatch" ? "Elige la misma cuenta de Google con la que entraste." : "No se confirmó con Google. Tu cuenta sigue igual."); return; }
  setStatus("Borrando tu cuenta…");
  for(const k of [...pending.keys()]){ clearTimeout(pending.get(k)); pending.delete(k); }
  try{
    // Siempre se borra TU libro (aunque estés viendo el de otra persona) y tus membresías en otros libros
    const yo=u.uid, ids=new Set(enLibroAjeno()?[]:Object.keys(S.months));
    try{ (await getDocs(collection(db,"users",yo,"meses"))).forEach(d=>ids.add(d.id)); }catch(_){}
    for(const k of ids) await deleteDoc(doc(db,"users",yo,"meses",k));
    await deleteDoc(doc(db,"users",yo,"perfil","deudas"));
    try{ await deleteDoc(doc(db,"users",yo,"privado","clave")); }catch(_){}
    try{ (await getDocs(collection(db,"users",yo,"miembros"))).forEach(d=>deleteDoc(d.ref||doc(db,"users",yo,"miembros",d.id)).catch(()=>{})); }catch(_){}
    try{ const ls=await getDocs(collection(db,"users",yo,"libros")); for(const d of ls.docs){ await deleteDoc(doc(db,"users",d.id,"miembros",yo)).catch(()=>{}); await deleteDoc(doc(db,"users",yo,"libros",d.id)).catch(()=>{}); } }catch(_){}
    await deleteUser(u);
  }catch(e){ console.error(e); setStatus("No se pudo borrar"); toast("No se pudo borrar tu cuenta. Revisa tu conexión y vuelve a intentarlo."); return; }
  try{ Object.keys(localStorage).filter(k=>k.startsWith("pr:")||k==="pd:tab").forEach(k=>localStorage.removeItem(k)); }catch(_){}
  desuscribir.forEach(f=>{ try{ f(); }catch(_){} }); desuscribir=[];
  S.dlg=null; cerrarTeclado(true);
  try{ await signOut(auth); }catch(_){}
  if(NATIVA){ try{ await Nativo("FirebaseAuthentication").signOut(); }catch(_){} try{ await Nativo("WidgetPR")?.limpiar(); }catch(_){} try{ const ln=Nativo("LocalNotifications"); const pd=ln&&await ln.getPending(); if(pd&&pd.notifications.length) await ln.cancel({notifications:pd.notifications.map(n=>({id:n.id}))}); }catch(_){} try{ localStorage.removeItem("pr:huella"); localStorage.removeItem("pr:avisos"); }catch(_){} }
  try{ await terminate(db); await clearIndexedDbPersistence(db); }catch(e){ console.error(e); }
  try{ sessionStorage.setItem("pr:cuentaBorrada","1"); }catch(_){}   // el aviso sale después de recargar
  location.reload();
}
const LIMITE_DOC = 950*1024;   // Firestore guarda hasta 1 MB por documento
const tamDoc = o => new Blob([JSON.stringify(o)]).size;
function flush(key){
  pending.delete(key);
  const src = key==="perfil" ? S.perfil : S.months[key];
  if(!src) return;
  const body = JSON.parse(JSON.stringify(src));
  if(key==="perfil"){
    // La clave de la app no va en el libro (lo ven los miembros): se guarda en un documento que solo ve el dueño
    if(enLibroAjeno()) delete body.pin;
    else if(S.privadoOk){ const pin=body.pin||null; delete body.pin; const f=JSON.stringify(pin);
      if(f!==S.pinGuardado) setDoc(privadoDoc(),{pin}).then(()=>{ S.pinGuardado=f; }).catch(e=>console.error(e)); }
  }
  if(tamDoc(body) > LIMITE_DOC){ setStatus("No se pudo guardar: hay demasiados datos en un solo mes"); toast(`${key==="perfil"?"Tus deudas y ahorros tienen":monthName(key)+" tiene"} demasiados datos para guardarse en la nube. Borra algunos movimientos.`); return; }
  if(!navigator.onLine) setStatus("Sin internet: guardado en este dispositivo, se sube al volver la conexión");
  chains[key] = (chains[key]||Promise.resolve()).then(()=> setDoc(monthDoc(key), body)
    .then(()=>{ if(!pending.size) setStatus("Guardado"); })
    .catch(e=>{ console.error(e); setStatus(e && e.code==="resource-exhausted" ? "La app llegó a su límite gratis de hoy; se guardará mañana" : "No se pudo guardar. Revisa tu conexión."); }));
}
function flushAll(){ for(const k of [...pending.keys()]){ clearTimeout(pending.get(k)); flush(k); } }
window.addEventListener("pagehide", flushAll);
document.addEventListener("click", e=>{ if(e.target.closest && e.target.closest('.bienvenida [data-act="recargar"]')) location.reload(); });
vigilarControles();
document.addEventListener("visibilitychange", ()=>{ if(document.visibilityState==="hidden") flushAll(); });

async function loadMonths(){
  S.months = {};
  const snap = await getDocs(monthsCol());
  snap.forEach(d=>{ if(/^\d{4}-\d{2}$/.test(d.id)) S.months[d.id] = normalize(d.data()); });
  const p = await getDoc(monthDoc("perfil"));
  S.perfil = p.exists() ? normalizePerfil(p.data()) : null;
  S.privadoOk=false; S.migrarPin=false;
  if(enLibroAjeno()){ if(S.perfil) S.perfil.pin=null; try{ const l=await getDoc(doc(db,"users",S.user.uid,"libros",S.libro)); S.libroNombre = l.exists() ? (l.data().nombre||"") : ""; }catch(_){} return; }
  try{
    const pv=await getDoc(privadoDoc()); S.privadoOk=true;
    const pin = pv.exists() && pv.data() ? pv.data().pin : null;
    if(pin && typeof pin.hash==="string"){ if(S.perfil) S.perfil.pin=pin; S.pinGuardado=JSON.stringify(pin); }
    else { S.pinGuardado="null"; if(S.perfil && S.perfil.pin) S.migrarPin=true; }
  }catch(e){ S.privadoOk=false; }   // reglas viejas: la clave sigue en el perfil como antes
}
// Cambios hechos desde otro celular o por otra persona del libro, en vivo
let desuscribir=[];
function escucharLibro(){
  desuscribir.forEach(f=>{ try{ f(); }catch(_){} }); desuscribir=[];
  const tarde = e => { console.error(e); if(e && e.code==="permission-denied" && enLibroAjeno()) perdiAcceso(); };
  desuscribir.push(onSnapshot(monthsCol(), snap=>{ let cambio=false;
    snap.docChanges().forEach(ch=>{ const d=ch.doc; if(d.metadata && d.metadata.hasPendingWrites) return; if(!/^\d{4}-\d{2}$/.test(d.id) || pending.has(d.id)) return;
      if(ch.type==="removed"){ if(S.months[d.id] && Object.keys(S.months).length>1){ delete S.months[d.id]; cambio=true; } return; }
      const nuevo=normalize(d.data()), viejo=S.months[d.id];
      if(viejo && (+nuevo.actualizado||0) <= (+viejo.actualizado||0)) return;
      S.months[d.id]=nuevo; cambio=true; });
    if(cambio) refrescarRemoto(); }, tarde));
  desuscribir.push(onSnapshot(monthDoc("perfil"), d=>{ if(!d.exists() || (d.metadata && d.metadata.hasPendingWrites) || pending.has("perfil")) return;
    const nuevo=normalizePerfil(d.data()); if(S.perfil && (+nuevo.actualizado||0) <= (+S.perfil.actualizado||0)) return;
    nuevo.pin = enLibroAjeno() ? null : (S.perfil ? S.perfil.pin : null); S.perfil=nuevo; refrescarRemoto(); }, tarde));
}
let refrescoPend=false;
function refrescarRemoto(){
  const a=document.activeElement;
  if(a && a.matches && a.matches("input, textarea, select") && a.closest("#app, #modal")){ if(!refrescoPend){ refrescoPend=true; a.addEventListener("blur", ()=>{ refrescoPend=false; setTimeout(refrescarRemoto,50); }, {once:true}); } return; }
  if(!S.months[S.cur]) S.cur = S.months[thisMonth()] ? thisMonth() : Object.keys(S.months).sort().pop();
  render(); if(S.dlg && ["movs","anio","compartir"].includes(S.dlg.kind)) renderModal();
}
function perdiAcceso(){
  try{ localStorage.removeItem(LIBRO_KEY()); }catch(_){}
  toast("Ya no tienes acceso a ese libro. Vuelves al tuyo."); setTimeout(()=>location.reload(), 1600);
}

// ---------- Arranque ----------
if(!configured){
  $("#root").innerHTML = `<div class="screen bienvenida"><div class="login">
    <img class="logo" src="icons/logo.svg" alt="">
    <h1>Falta conectar Firebase</h1>
    <p>Abre el archivo <b>firebase-config.js</b> y pega la configuración de tu proyecto, como dice el Paso 6 de la guía. Después vuelve a subir los archivos.</p>
  </div></div>`;
}else{
  onAuthStateChanged(auth, async user=>{
    S.user = user; cerrarTeclado(true);
    if(!user){ renderLogin(); return; }
    await asegurarUltima();
    // Si la hormiga ya está caminando, solo cambia el texto (así la animación no se reinicia)
    const lt=$(".loader .ltxt");
    if(lt && lt.firstChild) lt.firstChild.nodeValue="Abriendo tus cuentas…";
    else $("#root").innerHTML = LOADER;
    try{ const l=localStorage.getItem(LIBRO_KEY()); S.libro = l && l!==user.uid ? l : user.uid; }catch(_){ S.libro=user.uid; }
    try{ await loadMonths(); }
    catch(e){ if(enLibroAjeno()){ try{ localStorage.removeItem(LIBRO_KEY()); }catch(_){} S.libro=user.uid; try{ await loadMonths(); toast("Ya no tienes acceso a ese libro. Abrí el tuyo."); e=null; }catch(e2){ e=e2; } } if(e){ console.error(e); $("#root").innerHTML = `<div class="screen bienvenida"><div class="login"><img class="logo" src="${LOGO}" alt=""><h1>No se pudieron cargar tus datos</h1><p class="fine" style="margin:12px 0 20px">Revisa tu conexión y vuelve a intentar. Si publicaste la app, revisa que las reglas de Firestore estén publicadas.</p><button class="gbtn" data-act="recargar">Volver a intentar</button></div></div>`; return; } }
    if(!Object.keys(S.months).length && !enLibroAjeno()){ const k=thisMonth(); S.months[k]=blankMonth(k); save(k); }
    if(!Object.keys(S.months).length){ const k=thisMonth(); S.months[k]=blankMonth(k); }
    if(!S.perfil){ S.perfil=blankPerfil(); const ks0=Object.keys(S.months).sort(); S.perfil.inicio=ks0[0];
      // Cuenta nueva: aceptó el aviso al entrar con Google en la pantalla de inicio
      if(sinDatos()){ S.perfil.privacidad={acepto:true,fecha:todayISO(),version:1,como:"registro"}; S.perfil.novedades=NOVEDADES_ID; }
      savePerfil(); }
    if(!S.months[thisMonth()] && Object.keys(S.months).sort().pop() < thisMonth()){ newMonth(true); }
    const ks = Object.keys(S.months).sort();
    S.cur = S.months[thisMonth()] ? thisMonth() : ks[ks.length-1];
    try{ const t=localStorage.getItem("pd:tab"); if(t) S.tab=t; }catch(e){}
    if(!S.perfil.guia && sinDatos()){ S.guia={paso:0,form:null,done:false,tmp:{}}; }
    // Atajos del ícono (mantener presionado en Android): ?accion=anotar o ?accion=pagos
    const acc=new URLSearchParams(location.search).get("accion");
    if(acc){ try{ history.replaceState(null,"",location.pathname); }catch(_){} if(!S.guia){ S.tab="hoy"; S.cur=S.months[thisMonth()]?thisMonth():S.cur; if(acc==="anotar") S.dlg={kind:"anotar"}; } }
    if(S.migrarPin && S.privadoOk){ S.migrarPin=false; savePerfil(); }
    if(S.perfil.pin && !enLibroAjeno()) pedirClave();
    escucharLibro();
    generarRepetidos(); revisarVersionNueva(); reprogramarAvisos();
    if(window.__accionPendiente && window.__abrirAccion){ const u=window.__accionPendiente; window.__accionPendiente=null; setTimeout(()=>window.__abrirAccion(u),300); }
    renderShell(); render(); copiaAuto();
    if(S.repAviso){ toast(S.repAviso); S.repAviso=null; }
    if(acc==="pagos") setTimeout(()=>{ const p=$(".pagos"); if(p) p.scrollIntoView({block:"start"}); },80);
    if(S.migrado){ savePerfil(); S.migrado=false; }
    if(S.autoMes){ toast(`Empezó ${monthName(S.autoMes)}. Copié tus ingresos y gastos fijos.`); S.autoMes=null; }
  });
}

// Al abrir: si en internet hay una versión más nueva que la que está corriendo, Libra la trae antes de mostrar nada
async function asegurarUltima(){
  if(NATIVA || !navigator.onLine || !("serviceWorker" in navigator)) return;
  const sub=$("#lsub"); if(sub) sub.textContent="Buscando la última versión…";
  try{
    const t=await Promise.race([fetch("sw.js?u="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.text():""), new Promise(r=>setTimeout(()=>r(""),2500))]);
    const v=(t.match(/presupuesto-(v\d+)/)||[])[1], num=x=>+(String(x||"").replace(/\D/g,"")||0);
    if(v && num(v)>num(VERSION_APP)){
      const n=+(sessionStorage.getItem("pr:forzo")||0);
      if(n<2){ sessionStorage.setItem("pr:forzo",String(n+1)); if(sub) sub.textContent="Libra trae la versión nueva…";
        try{ const reg=await navigator.serviceWorker.getRegistration(); if(reg) await Promise.race([reg.update(), new Promise(r=>setTimeout(r,3000))]); }catch(_){}
        location.reload(); await new Promise(()=>{}); }
    } else sessionStorage.removeItem("pr:forzo");
  }catch(_){}
  if(sub) sub.textContent="";
}
function renderLogin(err){
  ponerSprite();
  $("#root").innerHTML = `<div class="screen bienvenida"><div class="login">
    <div class="login-eq">${libraEquilibra(190)}</div>
    <h1>Pecuniae Ratio</h1>
    <p class="lema">Cuentas claras</p>
    <ul>
      <li>${ic("hoy")}<span>Cada día sabes cuánto puedes gastar.</span></li>
      <li>${ic("calendario")}<span>Tus pagos del mes, a un deslizar de dedo.</span></li>
      <li>${ic("cuentas")}<span>Tarjetas, créditos, ahorros y metas en un solo libro.</span></li>
    </ul>
    <button class="gbtn" id="gLogin">${GOOGLE_SVG} Entrar con Google</button>
    ${err?`<p class="alerta bad" style="margin-top:14px">${ic("alerta")}<span>${esc(err)}</span></p>`:""}
    <p class="fine">Solo tú ves tu información. Es gratis. Al entrar aceptas el aviso de privacidad.</p>
    <button class="linkbtn" id="vPriv">Leer el aviso de privacidad</button>
  </div></div><div id="modal"></div>`;
  $("#vPriv").onclick = ()=>{ S.dlg={kind:"privacidad"}; renderModal(); };
  try{ if(sessionStorage.getItem("pr:cuentaBorrada")){ sessionStorage.removeItem("pr:cuentaBorrada"); setTimeout(()=>toast("Borraste tu cuenta y todos tus datos."),300); } }catch(_){}
  $("#gLogin").onclick = async ()=>{
    try{ await entrarConGoogle(); }
    catch(e){
      console.error(e);
      const msg = e.code==="auth/popup-blocked" ? "Tu navegador bloqueó la ventana de Google. Permite ventanas emergentes para esta página e inténtalo de nuevo."
        : e.code==="auth/unauthorized-domain" ? "Esta dirección no está autorizada en Firebase. Quien publicó la app debe agregarla en Authentication, Dominios autorizados."
        : (e.code==="auth/popup-closed-by-user"||e.code==="auth/cancelled-popup-request") ? null
        : "No se pudo entrar. Inténtalo de nuevo; si sigue fallando, abre la app en el navegador (Chrome o Safari) en lugar de la app instalada.";
      if(msg) renderLogin(msg);
    }
  };
}
function renderShell(){
  ponerSprite();
  $("#root").innerHTML = `
  <div id="offline" class="offline" ${navigator.onLine?"hidden":""}>Sin internet. Sigue anotando: se sube a tu cuenta cuando vuelva la conexión.</div>
  <header class="top"><div class="top-in">
    <button class="librabtn" data-act="libra" aria-label="Libra, tu guía de Pecuniae Ratio" title="Libra, tu guía">${libra(32,"feliz","vivo suave")}<i class="lb-dot" id="libraDot" hidden></i></button>
    <button class="mesbtn" id="mesBtn" data-act="mesSel" aria-haspopup="dialog"></button>
    <button class="estadobtn" data-act="estado" aria-label="Todo guardado en tu cuenta" title="Todo guardado en tu cuenta"><span class="sdot st-ok" id="status"></span></button>
    <span class="sr-only" id="statusTxt" aria-live="polite"></span>
  </div></header>
  <nav class="subnav" id="subnav" aria-label="Pestañas de la sección"></nav>
  <main id="app"></main>
  <nav class="bnav" id="bnav" aria-label="Secciones"></nav>
  <div id="modal"></div>`;
  setStatus(navigator.onLine?"Guardado":"Sin internet");
}
window.addEventListener("online",()=>{ const o=$("#offline"); if(o) o.hidden=true; setStatus("Conectado"); });
window.addEventListener("offline",()=>{ const o=$("#offline"); if(o) o.hidden=false; });
window.addEventListener("beforeinstallprompt",e=>{ e.preventDefault(); S.installEvt=e; });

// ---------- Cálculos ----------
function ahorroCalc(a){
  const i = tasaMes(a.tasa,"EA"), saldo=+a.saldo||0, ap=+a.aporte||0, meta=+a.meta||0;
  let en12 = saldo; for(let k=0;k<12;k++) en12 = en12*(1+i)+ap;
  let meses = null;
  if(meta>0){ if(saldo>=meta) meses=0; else if(ap>0||i>0){ let s=saldo,n=0; while(s<meta && n<1200){ s=s*(1+i)+ap; n++; } meses = n<1200?n:null; } }
  return {i,en12,meses,falta:Math.max(0,meta-saldo),pct: meta>0?Math.min(1,saldo/meta):0};
}
function deudasMes(k){
  const cx=ctx(), M=mIdx(k);
  const tc = S.perfil.tarjetas.map(t=>cardState(t,cx,M));
  const cc = S.perfil.creditos.map(c=>creditState(c,cx,M));
  return {tc,cc,M,cx};
}
function calc(m){
  const k = m.mes, dim = daysIn(k);
  const ingPlan = sum(m.ingresos,x=>(+x.monto||0)*factor(x.frec,k));
  const ingExtra = sum(m.movs.filter(x=>x.tipo==="ingreso"),x=>+x.monto||0);
  const ingresos = ingPlan+ingExtra;
  const gasCash = sum(m.gastos.filter(g=>!g.medio||g.medio==="efectivo"),g=>(+g.monto||0)*factor(g.frec,k));
  const gasTotal = sum(m.gastos,g=>(+g.monto||0)*factor(g.frec,k));
  const {tc,cc} = deudasMes(k);
  const tarComp = sum(tc,x=>x.min), creComp = sum(cc,x=>x.min);
  const deudaPagado = sum(tc,x=>x.pagado+x.abonos)+sum(cc,x=>x.pagado+x.abonos);
  const deudaFalta = sum(tc,x=>x.falta)+sum(cc,x=>x.falta);
  const atrasos = [...tc.map((x,i)=>({x,n:S.perfil.tarjetas[i].nombre})),...cc.map((x,i)=>({x,n:S.perfil.creditos[i].nombre}))].filter(o=>o.x.estado==="atrasado"||o.x.estado==="mora"||o.x.mora>0.5);
  const fc = fcOf(k);
  const ahs = S.perfil.ahorros.map(a=>({a,e:ahorroEn(a,fc)}));
  const aportes = sum(ahs.filter(x=>x.e&&x.e.abierto&&!x.e.cdt),x=>+x.a.aporte||0);
  const hoyI = todayISO(), refI = k<thisMonth() ? k+"-"+pad(dim) : hoyI;
  const prs = (S.perfil.prestamos||[]).map(p=>({p,e:prestamoEstado(p,refI)}));
  const prestComp = sum(prs.filter(o=>o.p.dir==="debo"),o=>venceEnMes(o.p,k,hoyI));
  const lesDebo = sum(prs.filter(o=>o.p.dir==="debo"),o=>o.e.saldo), teDeben = sum(prs.filter(o=>o.p.dir==="medeben"),o=>o.e.saldo);
  prs.filter(o=>o.p.dir==="debo" && o.e.estado==="atrasado").forEach(o=>atrasos.push({x:o.e,n:"préstamo de "+(o.p.persona||"alguien")}));
  const compromisos = gasCash+tarComp+creComp+aportes+prestComp;
  const metaAhorro = Math.max(0,ingresos)*((+m.metaAhorroPct||0)/100);
  const libre = ingresos-compromisos-metaAhorro;
  const gastosDia = m.movs.filter(x=>x.tipo!=="ingreso" && !(+x.cuotas>1) && x.fecha && x.fecha.slice(0,7)===k);
  const gastado = sum(gastosDia,x=>+x.monto||0);
  const hormiga = sum(gastosDia.filter(x=>x.tipo==="hormiga"),x=>+x.monto||0);
  const porDia = {}; gastosDia.forEach(x=>{ porDia[x.fecha]=(porDia[x.fecha]||0)+(+x.monto||0); });
  const tm = thisMonth(), hoy = new Date().getDate();
  const estado = k===tm ? "actual" : (k<tm ? "pasado" : "futuro");
  const trans = estado==="actual" ? hoy : (estado==="pasado" ? dim : 0);
  const rest = estado==="actual" ? dim-hoy+1 : (estado==="futuro" ? dim : 0);
  const gastHoy = porDia[todayISO()]||0;
  const gastAntes = gastado - (estado==="actual"?gastHoy:0);
  const baseHoy = rest>0 ? (libre-gastAntes)/rest : 0;
  const quedaHoy = baseHoy - (estado==="actual"?gastHoy:0);
  const proyGasto = estado==="pasado" ? gastado : (trans>0 ? Math.max(gastado, gastado/trans*dim) : 0);
  const ahorroReal = ingresos-compromisos-gastado;
  const ahorroProy = ingresos-compromisos-proyGasto;
  const deudaTotal = sum(tc,x=>x.deuda)+sum(cc,x=>x.deuda)+lesDebo;
  const interesesMes = sum(tc,x=>x.interes)+sum(cc,x=>x.interes);
  const ahorroTotal = sum(ahs.filter(x=>x.e),x=>x.e.neto);
  return {prs,prestComp,lesDebo,teDeben,dim,ingPlan,ingExtra,ingresos,gasCash,gasTotal,tarComp,creComp,deudaPagado,deudaFalta,atrasos,aportes,tc,cc,compromisos,metaAhorro,libre,gastado,hormiga,porDia,
    estado,trans,rest,gastHoy,gastAntes,baseHoy,quedaHoy,proyGasto,ahorroReal,ahorroProy,deudaTotal,interesesMes,ahorroTotal,diaBase:libre/dim,
    nHormiga:gastosDia.filter(x=>x.tipo==="hormiga").length};
}

// ---------- Render ----------
const M = () => S.months[S.cur];
function render(){
  document.body.classList.toggle("en-guia", !!S.guia);
  if(S.guia){ S.cur=thisMonth(); renderMonthSel(); $("#app").innerHTML=vGuia(); pintarNav(); renderModal(); return; }
  revisarOcultas();
  const views = {hoy:vHoy, ingresos:vIngresos, gastos:vGastos, tarjetas:vTarjetas, creditos:vCreditos, prestamos:vPrestamos, ahorros:vAhorros, metas:vMetas, hormiga:vGastos, historial:vHistorial, ajustes:vAjustes};
  if(!views[S.tab]) S.tab="hoy";
  renderMonthSel(); pintarNav();
  const m = M(), c = calc(m);
  const appEl=$("#app"); appEl.className = `vista-${S.tab}${["ingresos","gastos","hormiga","historial","tarjetas","creditos","prestamos","ahorros","metas"].includes(S.tab)?" columnas":""}`;
  const ajeno = enLibroAjeno() ? `<div class="libro-ajeno" role="note">${ic("personas")}<span>Libro de <b>${esc(S.libroNombre||"otra persona")}</b></span><button class="btn small ghost" data-act="libroAbrir" data-v="${S.user.uid}">Ir al mío</button></div>` : "";
  const pasado = !S.guia && S.cur<thisMonth() && S.tab!=="ajustes" ? `<div class="mes-pasado" role="note">${ic("calendario")}<span>Estás viendo <b>${monthName(S.cur)}</b></span><button class="btn small ghost" data-act="mesSel">Cambiar o borrar</button></div>` : "";
  appEl.innerHTML = ajeno + pasado + (S.tab==="hoy" ? bannerUnico() : "") + bannerOcultar(S.tab) + views[S.tab](m,c);
  const ld=$("#libraDot"); if(ld) ld.hidden=!libraUrgente(m,c);
  renderModal(); animarCifras();
}
// Las cifras grandes cuentan hasta su valor cuando cambian (no en cada pintada)
const cifraVista={};
function animarCifras(){
  if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll("[data-cuenta]").forEach(el=>{
    const fin=+el.dataset.cuenta, clave=S.tab+":"+S.cur, ini=cifraVista[clave];
    cifraVista[clave]=fin; if(ini==null || ini===fin) return;
    const t0=performance.now(), dur=650, ease=x=>1-Math.pow(1-x,3);
    const paso=t=>{ const k=Math.min(1,(t-t0)/dur), v=ini+(fin-ini)*ease(k); if(!el.isConnected) return; el.textContent=money(Math.round(v)); if(k<1) requestAnimationFrame(paso); else el.classList.add("cifra-ok"); };
    requestAnimationFrame(paso);
  });
}
// Onda al tocar botones (respuesta visual inmediata)
document.addEventListener("pointerdown", e=>{
  const b=e.target.closest && e.target.closest(".btn, .aj-f, .pr-campo, .vrb, .cmp-libro, .pita-b, .anio-b, .fac-b");
  if(!b || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const r=b.getBoundingClientRect(), o=document.createElement("span"); o.className="onda";
  const d=Math.max(r.width,r.height)*1.2; Object.assign(o.style,{width:d+"px",height:d+"px",left:(e.clientX-r.left-d/2)+"px",top:(e.clientY-r.top-d/2)+"px"});
  if(getComputedStyle(b).position==="static") b.style.position="relative"; b.style.overflow="hidden"; b.appendChild(o); setTimeout(()=>o.remove(),600);
}, {passive:true});
function pintarNav(){ const b=$("#bnav"), s=$("#subnav"); if(b) b.innerHTML=bnavHTML(); if(s) s.innerHTML=subnavHTML(); }
function renderMonthSel(){
  const b=$("#mesBtn"); if(!b) return;
  b.innerHTML = `<span>${cap(monthName(S.cur))}</span>${ic("abajo")}`;
  b.setAttribute("aria-label", `Mes: ${monthName(S.cur)}. Cambiar de mes`);
}
// El menú de la foto ya no existe: todo está en Ajustes.
function renderMenu(){}
function medioOpts(m,sel,{efectivoLabel="Efectivo o débito"}={}){
  return `<option value="efectivo" ${(!sel||sel==="efectivo")?"selected":""}>${efectivoLabel}</option>` +
    S.perfil.tarjetas.map(t=>`<option value="${t.id}" ${sel===t.id?"selected":""}>Tarjeta ${esc(t.nombre||"sin nombre")}</option>`).join("");
}
const opts = (arr,sel) => arr.map(v=>`<option ${v===sel?"selected":""}>${esc(v)}</option>`).join("");
const freqOpts = sel => Object.entries(FREQ).map(([k,v])=>`<option value="${k}" ${k===sel?"selected":""}>${v.l}</option>`).join("");
const mIn = (coll,id,field,val,label) => `<label>${label}<input inputmode="numeric" data-b="${coll}|${id}|${field}|money" value="${numTxt(val)}" placeholder="0"></label>`;
const tIn = (coll,id,field,val,label,ph="") => `<label>${label}<input data-b="${coll}|${id}|${field}|text" value="${esc(val)}" placeholder="${esc(ph)}"></label>`;
const nIn = (coll,id,field,val,label,ph="") => `<label>${label}<input inputmode="decimal" data-b="${coll}|${id}|${field}|num" value="${val===undefined||val===""?"":esc(val)}" placeholder="${ph}"></label>`;
const sIn = (coll,id,field,inner,label) => `<label>${label}<select data-b="${coll}|${id}|${field}|text">${inner}</select></label>`;

function deDondeSale(m,c){
  const deu=c.tarComp+c.creComp+c.prestComp;
  const L=[["+","Entra en el mes",c.ingresos,"ingresos"],["−","Gastos fijos",c.gasCash,"gastos"],["−","Tarjetas, créditos y préstamos",deu,"tarjetas"]];
  if(c.aportes>0.5) L.push(["−","Lo que apartas para tus ahorros",c.aportes,"ahorros"]);
  if(c.metaAhorro>0.5) L.push(["−",`Ahorro extra (${String(m.metaAhorroPct).replace(".",",")}% de lo que entra)`,c.metaAhorro,""]);
  const fila=([sg,t,v,tab],cl="")=>`<div class="dd-f ${cl}"><span class="dd-s">${sg}</span><span class="dd-t">${tab?`<button class="linkbtn" data-act="goTab" data-v="${tab}">${t}</button>`:t}</span><b class="num">${money(v)}</b></div>`;
  return `<div class="dd">
      ${L.map(x=>fila(x)).join("")}
      ${fila(["=","Libre para gastar en el mes",c.libre],"tot")}
      ${c.gastAntes>0.5?fila(["−","Ya gastaste antes de hoy",c.gastAntes]):""}
      ${fila(["=","Te queda para el resto del mes",c.libre-c.gastAntes],"tot")}
      ${fila(["÷",`Entre los ${c.rest} día${c.rest===1?"":"s"} que faltan, con hoy`,c.baseHoy])}
      ${c.gastHoy>0.5?fila(["−","Ya gastaste hoy",c.gastHoy]):""}
      ${fila(["=","Hoy puedes gastar",c.quedaHoy],"tot fin")}
    </div>
    <p class="subtle" style="margin-top:12px">Si hoy gastas menos, mañana tienes más.</p>
    ${c.metaAhorro>0.5?"":`<div class="acciones"><button class="btn" data-act="presupuesto">${ic("ahorro")} Apartar un % para ahorrar</button></div>`}`;
}
// Una sola alerta en Hoy: la más importante
function alertaHoy(m,c){
  if(c.ingresos===0 && c.compromisos===0) return "";
  const al=(cls,icn,txt)=>`<p class="alerta ${cls}" role="note">${ic(icn)}<span>${txt}</span></p>`;
  const topes=alertasTopes(m), tb=topes.find(a=>a.nivel==="bad"), tw=topes.find(a=>a.nivel==="warn");
  if(c.atrasos.length) return al("bad","alerta",`Pagos atrasados: ${c.atrasos.map(o=>esc(o.n||"sin nombre")).join(", ")}.`);
  if(c.libre<0) return al("bad","alerta",`Tus compromisos superan lo que entra por <b class="num">${money(-c.libre)}</b>. Baja algún gasto o anota un ingreso.`);
  if(tb) return al("bad","tope",`Te pasaste del tope de ${esc(tb.cat)}: llevas <b class="num">${money(tb.v)}</b> de ${money(tb.t)}.`);
  if(c.estado==="actual" && c.proyGasto>c.libre+0.5) return al("","reloj",`A este ritmo gastarías <b class="num">${money(c.proyGasto-c.libre)}</b> más de lo que tienes libre.`);
  if(tw) return al("","tope",`Llevas el ${Math.round(tw.v/tw.t*100)}% del tope de ${esc(tw.cat)}.`);
  if(c.estado==="actual" && c.gastado>0) return al("ok","check",`Vas bien: a este ritmo terminas el mes con <b class="num">${money(c.ahorroProy)}</b> sin gastar.`);
  return "";
}
// Detalle del mes (lo que antes era «Cómo va todo»), plegado al final de Hoy
function detalleMes(m,c,pc=false){
  if(c.ingresos===0 && c.compromisos===0 && !m.movs.length) return "";
  const fc=fcOf(m.mes); let met=0,net=0;
  for(const a of S.perfil.ahorros){ const e=ahorroEn(a,fc); if(!e) continue; met+=e.ingresado; net+=e.neto; }
  const fcm=fcOf(thisMonth()), metas=S.perfil.metas.map(mt=>({mt,e:metaEstado(mt,S.perfil.ahorros,fcm)})).filter(o=>o.e.objetivo>0);
  const dias=c.estado==="pasado"?c.dim:Math.max(1,c.trans), anual=c.hormiga/dias*365;
  const pG=c.libre>0?c.gastado/c.libre:(c.gastado>0?1:0), pT=c.estado==="actual"?c.trans/c.dim:(c.estado==="pasado"?1:0);
  const cuerpo=`<div class="stats">
      <div class="stat extra"><div class="k">Gastado del libre</div><div class="v num ${pG>pT+0.02?"bad":"ok"}">${Math.round(pG*100)}%</div>${barra(pG,pG>pT+0.02?"bad":"")}<div class="s">${money(c.gastado)} de ${money(Math.max(0,c.libre))}${c.estado==="actual"?`, va el ${Math.round(pT*100)}% del mes`:""}</div></div>
      <div class="stat extra"><div class="k">Compromisos</div><div class="v num">${money(c.compromisos)}</div><div class="s">fijos ${money(c.gasCash)}, tarjetas ${money(c.tarComp)}, créditos ${money(c.creComp)}${c.prestComp?`, préstamos ${money(c.prestComp)}`:""}${c.aportes?`, ahorro ${money(c.aportes)}`:""}</div></div>
      <div class="stat extra"><div class="k">Pagos de deudas</div><div class="v num ${c.deudaFalta>0.5?"bad":"ok"}">${c.deudaFalta>0.5?"Faltan "+money(c.deudaFalta):"Al día"}</div><div class="s">pagaste ${money(c.deudaPagado)} de ${money(c.tarComp+c.creComp)}</div></div>
      <div class="stat"><div class="k">Deuda total</div><div class="v num">${money(c.deudaTotal)}</div><div class="s">tarjetas, créditos y préstamos</div></div>
      <div class="stat"><div class="k">Intereses</div><div class="v num bad">${money(c.interesesMes)}</div><div class="s">lo que te cuesta deber</div></div>
      <div class="stat extra"><div class="k">Gastos hormiga</div><div class="v num ant">${money(c.hormiga)}</div><div class="s">${c.hormiga>0?`a este ritmo ${money(anual)} al año`:"ninguno este mes"}</div></div>
      <div class="stat"><div class="k">Ahorrado</div><div class="v num ok">${money(c.ahorroTotal)}</div><div class="s">${net-met>0.5?`has ganado ${money(net-met)}`:(c.aportes>0?`apartas ${money(c.aportes)} al mes`:"en tus cuentas")}</div></div>
      <div class="stat"><div class="k">${c.estado==="pasado"?"Te sobró":"Puedes ahorrar"}</div><div class="v num ${(c.estado==="pasado"?c.ahorroReal:c.ahorroProy)<0?"bad":"ok"}">${money(c.estado==="pasado"?c.ahorroReal:(c.estado==="futuro"?c.ingresos-c.compromisos:c.ahorroProy))}</div><div class="s">${c.estado==="actual"?"si sigues a este ritmo":(c.estado==="futuro"?"si no gastas nada extra":"al cierre")}</div></div>
    </div>
    ${metas.length?`<p class="subtle extra" style="margin:12px 0 4px">Metas:</p><div class="cbars extra">${metas.map(o=>`<div class="cbar"><div class="cbar-h"><span>${esc(o.mt.nombre||o.mt.tipo)}</span><span class="num">${Math.round(o.e.progreso*100)}%</span></div>${barra(o.e.progreso,o.e.estado==="atrasada"?"warn":"aho")}</div>`).join("")}</div>`:""}`;
  // En el computador hay espacio: se ve abierto en la columna izquierda. En el celular va plegado al final.
  return pc ? `<section class="panel det-mes-pc solo-pc"><h2>Detalle</h2>${cuerpo}</section>` : `<details class="plegable det-mes solo-movil"><summary>Detalle del mes</summary>${cuerpo}</details>`;
}
function vHoy(m,c){
  const hoyD=new Date();
  const vacioTodo = c.ingresos===0 && c.compromisos===0 && !m.movs.length;
  let hero;
  if(c.estado==="actual"){
    const queda=c.libre-c.gastado;
    hero = `<p class="hero-l">Hoy puedes gastar</p>
      <p class="hero-n num ${c.quedaHoy<0?"neg":""}" data-cuenta="${Math.round(c.quedaHoy)}">${money(c.quedaHoy)}</p>
      <p class="hero-s">${queda>=0?`Te quedan <b class="num">${money(queda)}</b> para ${c.rest} día${c.rest===1?"":"s"}.`:`Te pasaste <b class="num">${money(-queda)}</b>.`}</p>
      <button class="linkbtn dd-b" data-act="deDonde">¿De dónde sale?</button>`;
  }else if(c.estado==="pasado"){
    hero = `<p class="hero-l">Así cerró ${monthName(m.mes)}</p>
      <p class="hero-n num ${c.ahorroReal<0?"neg":""}">${money(c.ahorroReal)}</p>
      <p class="hero-s">${c.ahorroReal>=0?"Te sobró después de pagar y gastar.":"Gastaste más de lo que entró ese mes."}</p>`;
  }else{
    hero = `<p class="hero-l">En ${monthName(m.mes)} tendrás por día</p>
      <p class="hero-n num ${c.baseHoy<0?"neg":""}">${money(c.baseHoy)}</p>
      <p class="hero-s">Lo libre del mes (${money(c.libre)}) entre ${c.dim} días.</p>`;
  }
  if(vacioTodo) return `<section class="hero" aria-label="Hoy">${hero}</section>
    ${vacio("rollo","Para saber cuánto puedes gastar, cuéntame qué te entra y qué pagas.",`<button class="btn primary" data-act="gAbrir">${ic("guia")} Armar mi presupuesto</button>`)}`;
  const e=egresosDe(c), quedaMes=c.ingresos-e.total-c.aportes;
  const movs=[...m.movs].sort((a,b)=>(b.fecha||"").localeCompare(a.fecha||""));
  return `<div class="hoy-grid"><div class="hoy-a"><section class="hero" aria-label="Hoy">${hero}${alertaHoy(m,c)}</section>
    ${m.mes===thisMonth()?`<div class="anotar-fila"><button class="btn primary anotar-b" data-act="anotar">${ic("sumar")} Anotar gasto o ingreso</button><button class="btn anotar-fac" data-act="facHoy" aria-label="Escanear una factura">${ic("escanear")}</button><input type="file" id="facFile" accept="image/*,application/pdf,.pdf" hidden></div>`:""}
    <div class="libro" role="group" aria-label="Resumen del mes">
      <div class="lib-f"><span>Entra</span><b class="num c-ingreso">${money(c.ingresos)}</b></div>
      <div class="lib-f"><span>Sale</span><b class="num">${money(e.total)}</b></div>
      <div class="lib-f"><span>${quedaMes>=0?"Queda":"Falta"}</span><b class="num ${quedaMes<0?"c-gasto":""}">${money(Math.abs(quedaMes))}</b></div>
    </div>${detalleMes(m,c,true)}</div><div class="hoy-b">
    ${vPagos(m,c)}${sugerenciaFijo(m)}
    <section class="panel">
      <div class="listhead"><h2>Movimientos</h2></div>
      ${movList(m,movs.slice(0,3))}
      ${movs.length?`<button class="btn ghost small vertodos" data-act="verTodosMovs">${movs.length>3?`Todos (${movs.length})`:"Ver y editar"}</button>`:""}
    </section>
    ${detalleMes(m,c)}</div></div>`;
}
// ---------- Pagos del mes: deslizar para marcar pagado ----------
function itemsPago(m,c){
  if(!m.pagados) m.pagados={};
  const hoy=todayISO(), k=m.mes, dim=daysIn(k), out=[];
  const fDia = d => +d>0 ? `${k}-${pad(Math.min(Math.round(+d),dim))}` : "";
  m.gastos.forEach(g=>{ if(g.medio && g.medio!=="efectivo") return;
    const n=MESES_FREC[g.frec]; let monto, fecha="";
    if(n){ const f=g.proximo?proximoCobro(g, k+"-01"):""; if(!f || f.slice(0,7)!==k) return; monto=+g.monto||0; fecha=f; }
    else { monto=(+g.monto||0)*factor(g.frec,k); fecha=g.frec==="mensual"?fDia(g.dia):""; }
    if(monto<=0.5) return;
    const p=m.pagados[g.id];
    out.push({key:"g:"+g.id, tipo:"fijo", ic:g.cat==="Suscripciones"?subIcono(g.nombre):(IC_CAT[g.cat]||"vivienda"), nombre:g.nombre||"Gasto fijo", sub:"", monto, fecha, pagado:!!p, valorPagado:p?p.valor:0, auto:true});
  });
  S.perfil.tarjetas.forEach((t,i)=>{ const st=c.tc[i]; if(!st || st.min<=0.5) return;
    const pagos=S.perfil.pagos.filter(p=>p.oblig===t.id && (p.fecha||"").slice(0,7)===k);
    out.push({key:"t:"+t.id, tipo:"tarjeta", ic:"tarjeta", nombre:t.nombre||"Tarjeta", sub:"Tarjeta, te toca", monto:st.min, falta:st.falta, fecha:fDia(t.diaPago), pagado:st.falta<=0.5, valorPagado:st.pagado+st.abonos, auto:pagos.length>0 && pagos.every(p=>p.auto), id:t.id}); });
  S.perfil.creditos.forEach((x,i)=>{ const st=c.cc[i]; if(!st || st.min<=0.5) return;
    const pagos=S.perfil.pagos.filter(p=>p.oblig===x.id && (p.fecha||"").slice(0,7)===k);
    out.push({key:"c:"+x.id, tipo:"credito", ic:"credito", nombre:x.nombre||"Crédito", sub:"Cuota del crédito", monto:st.min, falta:st.falta, fecha:fDia(x.diaPago||(x.primerPago||"").slice(8,10)), pagado:st.falta<=0.5, valorPagado:st.pagado+st.abonos, auto:pagos.length>0 && pagos.every(p=>p.auto), id:x.id}); });
  (S.perfil.prestamos||[]).forEach(p=>{ const due=venceEnMes(p,k,hoy); if(due<=0.5) return;
    const enMes=(p.pagos||[]).filter(x=>(x.fecha||"").slice(0,7)===k), pag=sum(enMes,x=>+x.valor||0), cobro=p.dir==="medeben";
    const e=prestamoEstado(p,hoy);
    out.push({key:"p:"+p.id, tipo:cobro?"cobro":"prestamo", ic:cobro?"efectivo":"prestamo", nombre:p.persona||"Alguien", sub:cobro?"Te debe":"Le debes", monto:due, falta:Math.max(0,due-pag), fecha:e.proxima&&e.proxima.fecha.slice(0,7)===k?e.proxima.fecha:"", pagado:due-pag<=0.5, valorPagado:pag, auto:enMes.length>0 && enMes.every(x=>x.auto), id:p.id});
  });
  return out.map(o=>({...o, d:o.fecha?Math.round((iso2t(o.fecha)-iso2t(hoy))/86400000):null}));
}
function pagadoDelMes(m,c){ return sum(itemsPago(m,c).filter(o=>o.tipo!=="cobro"),o=>o.pagado?o.monto:Math.min(o.monto,o.valorPagado||0)); }
function disponible(m,c){ const its=itemsPago(m,c); const pag=sum(its.filter(o=>o.tipo!=="cobro"),o=>Math.min(o.monto,o.valorPagado||0)+(o.tipo==="fijo"&&o.pagado?0:0)); 
  const fijosPag=sum(its.filter(o=>o.tipo==="fijo"&&o.pagado),o=>o.valorPagado||o.monto); const deudasPag=sum(its.filter(o=>o.tipo!=="fijo"&&o.tipo!=="cobro"),o=>o.valorPagado||0);
  const cobrado=sum(its.filter(o=>o.tipo==="cobro"),o=>o.valorPagado||0);
  return c.ingresos + cobrado - fijosPag - deudasPag - c.gastado; }
function vPagos(m,c){
  const its=itemsPago(m,c); if(!its.length) return "";
  const pend=its.filter(o=>!o.pagado).sort((a,b)=>(a.d==null?99:a.d)-(b.d==null?99:b.d)), hechos=its.filter(o=>o.pagado);
  const totPend=sum(pend.filter(o=>o.tipo!=="cobro"),o=>o.falta!=null?o.falta:o.monto), disp=disponible(m,c);
  const cuando = o => o.d==null ? "" : o.d<0 ? `<span class="badge bad">Vencido</span>` : o.d===0 ? `<span class="badge warn">Hoy</span>` : o.d<=3 ? `<span class="badge warn">${o.d===1?"Mañana":`En ${o.d} días`}</span>` : `<span>${fechaCorta(o.fecha)}</span>`;
  const fila = o => `<div class="pg-it ${o.pagado?"ok":""} ${o.tipo==="cobro"?"cobro":""}" data-pago="${o.key}">
      <div class="pg-bg" aria-hidden="true">${o.pagado?`${ic("deshacer")} Deshacer`:`${ic("check")} ${o.tipo==="cobro"?"Cobrado":"Pagado"}`}</div>
      <div class="pg-fg">
        <span class="pg-i" aria-hidden="true">${ic(o.pagado?"check":o.ic)}</span>
        <span class="pg-t"><b>${esc(o.nombre)}</b><small>${o.pagado?(o.tipo==="cobro"?"Cobrado":"Pagado")+(o.valorPagado&&Math.abs(o.valorPagado-o.monto)>0.5?`, ${money(o.valorPagado)}`:""):esc(o.sub)} ${o.pagado?"":cuando(o)}</small></span>
        <b class="num pg-v">${money(o.pagado?o.monto:(o.falta!=null?o.falta:o.monto))}</b>
        <button class="pg-btn" data-act="${o.pagado?"pgDeshacer":"pgPagar"}" data-v="${o.key}" aria-label="${o.pagado?"Volver a pendiente":(o.tipo==="cobro"?"Marcar como cobrado":"Marcar como pagado")}: ${esc(o.nombre)}">${ic(o.pagado?"deshacer":"check")}</button>
      </div></div>`;
  const N=2, ver = S.verTodosPagos ? pend : pend.slice(0,N);
  let deslizo=false; try{ deslizo=!!localStorage.getItem("pr:deslizoPago") || !matchMedia("(pointer: coarse) and (max-width: 1023px)").matches; }catch(_){}
  return `<section class="panel pagos" aria-label="Por pagar este mes">
    <div class="listhead"><h2>Por pagar</h2><b class="num ${totPend>0.5?"c-gasto":"c-ingreso"}">${money(totPend)}</b></div>
    ${pend.length?`<p class="subtle" style="margin:-4px 0 10px">Disponible: <b class="num">${money(disp)}</b>.${deslizo?"":" Desliza a la izquierda al pagar."}</p>
      <div class="pg-l">${ver.map(fila).join("")}</div>
      ${pend.length>N?`<button class="btn ghost small vertodos" data-act="verTodosPagos" aria-expanded="${!!S.verTodosPagos}">${S.verTodosPagos?"Ver menos":`Todos (${pend.length})`}</button>`:""}`
      :vacio("laurel",`Pagaste todo lo de ${MESES[+m.mes.slice(5)-1]}.`)}
    ${hechos.length?`<details class="pg-hechos" ${S.verPagados?"open":""}><summary>Ya pagados (${hechos.length})</summary><div class="pg-l">${hechos.map(fila).join("")}</div></details>`:""}
  </section>`;
}
function pagarItem(key, deshacer){
  const m=M(), c=calc(m), o=itemsPago(m,c).find(x=>x.key===key); if(!o) return;
  const fecha = m.mes===thisMonth() ? todayISO() : `${m.mes}-01`;
  const [t,id]=key.split(":");
  if(!deshacer){
    if(t==="g"){ m.pagados[id]={fecha,valor:o.monto}; save(); }
    else if(t==="t"||t==="c"){ S.perfil.pagos.push({id:uid(),oblig:id,tipo:"pago",fecha,valor:Math.round(o.falta),auto:true}); savePerfil(); }
    else if(t==="p"){ const p=S.perfil.prestamos.find(x=>x.id===id); if(p){ p.pagos.push({id:uid(),fecha,valor:Math.round(o.falta),auto:true}); savePerfil(); } }
  } else {
    if(t==="g"){ delete m.pagados[id]; save(); }
    else if(t==="t"||t==="c"){ if(!o.auto){ toast("Ese pago lo registraste en su pestaña: bórralo allá si quieres quitarlo."); return; } S.perfil.pagos=S.perfil.pagos.filter(p=>!(p.oblig===id && p.auto && (p.fecha||"").slice(0,7)===m.mes)); savePerfil(); }
    else if(t==="p"){ const p=S.perfil.prestamos.find(x=>x.id===id); if(p){ if(!o.auto){ toast("Ese pago lo registraste en Préstamos: bórralo allá si quieres quitarlo."); return; } p.pagos=p.pagos.filter(x=>!(x.auto && (x.fecha||"").slice(0,7)===m.mes)); savePerfil(); } }
  }
  render();
  const c2=calc(M()), disp=disponible(M(),c2);
  if(!deshacer){ try{ localStorage.setItem("pr:deslizoPago","1"); }catch(_){} toast(`${o.nombre} ${o.tipo==="cobro"?"cobrado":"pagado"}. Tienes disponible ${money(disp)}.`, ()=>pagarItem(key,true)); }
  else toast(`${o.nombre} vuelve a pendientes.`);
}
// deslizar las filas de pagos
(()=>{ let el=null,x0=0,y0=0,dx=0,mov=false;
  document.addEventListener("touchstart",e=>{ const f=e.target.closest&&e.target.closest(".pg-it"); if(!f||e.target.closest(".pg-btn")){ el=null; return; } el=f; x0=e.touches[0].clientX; y0=e.touches[0].clientY; dx=0; mov=false; },{passive:true});
  document.addEventListener("touchmove",e=>{ if(!el) return; dx=e.touches[0].clientX-x0; const dy=e.touches[0].clientY-y0;
    if(!mov && Math.abs(dy)>Math.abs(dx)){ el=null; return; } if(Math.abs(dx)>8) mov=true;
    const fg=el.querySelector(".pg-fg"); const lim=el.classList.contains("ok")?Math.max(0,Math.min(dx,140)):Math.min(0,Math.max(dx,-160));
    fg.style.transition="none"; fg.style.transform=`translateX(${lim}px)`; el.classList.toggle("arm", Math.abs(lim)>90); },{passive:true});
  document.addEventListener("touchend",()=>{ if(!el) return; const f=el, fg=f.querySelector(".pg-fg"), key=f.dataset.pago, ok=f.classList.contains("ok"); el=null;
    fg.style.transition="transform .22s ease";
    if((!ok && dx<-90) || (ok && dx>90)){ fg.style.transform=`translateX(${ok?"110%":"-110%"})`; f.classList.add("hecho"); setTimeout(()=>pagarItem(key, ok), 200); }
    else { fg.style.transform=""; f.classList.remove("arm"); } },{passive:true});
})();

// ---------- Resumen de arriba: qué pagas hoy, cuánto entra, cuánto sale ----------
function egresosDe(c){ const diaADia=c.gastado-c.hormiga;
  return {fijos:c.gasCash, tarjetas:c.tarComp, creditos:c.creComp, prestamos:c.prestComp, dia:diaADia, hormiga:c.hormiga, total:c.gasCash+c.tarComp+c.creComp+c.prestComp+c.gastado}; }
function totalesPanel(tipo,m,c){
  if(tipo==="egresos"){
    const e=egresosDe(c), filas=[["vivienda","Gastos fijos",e.fijos],["tarjeta","Tarjetas",e.tarjetas],["credito","Créditos",e.creditos],["prestamo","Préstamos",e.prestamos],["lista","Día a día",e.dia],["hormiga","Gastos hormiga",e.hormiga]].filter(f=>f[2]>0.5);
    const mx=Math.max(1,...filas.map(f=>f[2]));
    return `<section class="panel tot">
      <div class="listhead"><h2>Egresos</h2><b class="num doble">${money(e.total)}</b></div>
      ${filas.length?`<div class="tot-l">${filas.map(([i,n,v])=>`<div class="tot-f"><span class="tot-i" aria-hidden="true">${ic(i)}</span><span class="tot-n">${n}<span class="bar"><span class="neu" style="width:${(v/mx*100).toFixed(1)}%"></span></span></span><b class="num">${money(v)}</b></div>`).join("")}</div>`:`<p class="subtle">Aún no hay egresos este mes.</p>`}
      ${c.aportes>0.5?`<p class="subtle" style="margin-top:10px">Además apartas ${money(c.aportes)} para ahorro. Es tuyo, no un gasto.</p>`:""}
    </section>`;
  }
  return "";
}
// ---------- Gasto hormiga en un toque ----------
function ultimoValor(cat){
  const ks=Object.keys(S.months).sort().reverse();
  for(const k of ks){ const l=S.months[k].movs.filter(x=>x.tipo==="hormiga"&&x.cat===cat).sort((a,b)=>(b.fecha||"").localeCompare(a.fecha||"")); if(l.length) return +l[0].monto||0; }
  return 0;
}
// ---------- Cómo va todo ----------
function barra(p,cls=""){ return `<div class="bar"><span class="${cls}" style="width:${Math.max(0,Math.min(100,p*100)).toFixed(1)}%"></span></div>`; }
function registrarMov(m,{fecha,tipo,monto,desc,cat,medio,cuotas,orig}){
  const tarj = medio && medio!=="efectivo" ? S.perfil.tarjetas.find(x=>x.id===medio) : null;
  if(!tarj) medio="efectivo";
  cuotas = tipo==="gasto" && tarj ? Math.max(1,Math.min(120,cuotas||1)) : 1;
  const mov={id:uid(),fecha,tipo,monto,desc:desc||"",cat,medio};
  if(orig && orig.moneda && +orig.valor>0) mov.orig={moneda:String(orig.moneda).slice(0,3),valor:+orig.valor,tasa:+orig.tasa||0};
  const antes = alertasTopes(m).map(a=>a.cat+a.nivel).join();
  if(cuotas>1){ const cid=uid(); tarj.compras.push({id:cid,fecha,desc:desc||cat,valor:monto,cuotas,primerCobro:"",movId:mov.id}); mov.cuotas=cuotas; mov.compraId=cid; savePerfil(); }
  m.movs.push(mov);
  save(); render();
  const nueva = alertasTopes(m).find(a=>!antes.includes(a.cat+a.nivel) && (a.cat===(tipo==="hormiga"?"Gastos hormiga":(CAT_MOV.includes(cat)?cat:"Otros"))));
  if(nueva) toast(nueva.nivel==="bad" ? `Anotado. Ojo: te pasaste del tope de ${nueva.cat} (${money(nueva.v)} de ${money(nueva.t)}).` : `Anotado. Llevas el ${Math.round(nueva.v/nueva.t*100)}% de tu tope de ${nueva.cat}.`);
  else if(cuotas>1) toast(`Compra de ${money(monto)} a ${cuotas} cuotas en la tarjeta ${tarj.nombre||""}. Cada mes se aparta la cuota.`);
  else toast(`Anotaste ${money(monto)}${tipo==="hormiga"?" en gastos hormiga":tipo==="ingreso"?" de ingreso extra":""}.`, ()=>{ quitarMov(mov.id); render(); });
  return mov;
}

// ---------- Dímelo y lo anoto (voz o texto) ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const CAT_ING = ["Trabajo extra","Venta","Regalo","Reembolso","Otro"];
const V_ICON = {gasto:"gasto",hormiga:"hormiga",ingreso:"ingreso"};
const V_TIPO = {gasto:"Gasto",hormiga:"Hormiga",ingreso:"Ingreso extra"};
const ING_RAPIDO = [["trabajo","Trabajo extra","trabajo extra"],["venta","Venta","venta"]];
const H_CORTO = {"Tinto o café":"Tinto","Gaseosa o jugo":"Gaseosa","Snack o dulce":"Snack","Domicilio":"Domicilio","Apps y suscripciones":"Apps","Transporte corto":"Pasaje","Cigarrillos":"Cigarrillos","Antojo":"Antojo","Otro":"Otro"};
const H_TXT = {"Tinto o café":"tinto","Gaseosa o jugo":"gaseosa","Snack o dulce":"snack","Domicilio":"domicilio","Apps y suscripciones":"app","Transporte corto":"pasaje","Cigarrillos":"cigarrillos","Antojo":"antojo","Otro":"otro gasto"};
const EJEMPLOS = ["gasté 15 mil en almuerzo con la Nu","tinto 2.500","me pagaron 80 lucas de domicilios","ayer taxi 18 mil","mercado en el D1 87.500","tenis de 250 mil a 6 cuotas con tarjeta"];
let rec = null;
function vozEstado(){ if(!S.voz) S.voz={texto:"",over:{},prev:{},abierto:"",modo:"gasto"}; if(!S.voz.modo) S.voz.modo="gasto"; return S.voz; }
function vozInterpretar(){
  const v=vozEstado();
  const todos=Object.values(S.months).flatMap(mm=>mm.movs||[]);
  const r=interpretar(v.texto,{hoy:todayISO(),tarjetas:S.perfil.tarjetas.map(t=>({id:t.id,nombre:t.nombre||""})),aprendido:aprenderDe(todos)});
  const o=v.over;
  // El interruptor Gasto / Ingreso manda sobre lo que entienda la frase
  if(!o.tipo){ if(v.modo==="ingreso" && r.tipo!=="ingreso"){ r.tipo="ingreso"; r.cat=CAT_ING.includes(r.cat)?r.cat:"Otro"; }
    else if(v.modo==="gasto" && r.tipo==="ingreso" && v.modoFijo){ r.tipo="gasto"; r.cat="Otros"; } }
  if(o.tipo){ if(o.tipo!==r.tipo){ r.tipo=o.tipo; if(!o.cat) r.cat = r.tipo==="ingreso"?(CAT_ING.includes(r.cat)?r.cat:"Otro"):r.tipo==="hormiga"?(CAT_HORMIGA.includes(r.cat)?r.cat:"Otro"):(CAT_MOV.includes(r.cat)?r.cat:"Otros"); } }
  if(o.cat) r.cat=o.cat;
  if(o.monto) r.monto=o.monto;
  if(o.desc!=null) r.desc=o.desc;
  if(o.fecha) r.fecha=o.fecha;
  if(o.cuotas) r.cuotas=o.cuotas;
  if(o.medio!=null){ r.medio=o.medio; r.medioDuda=false; r.medioNombre = o.medio==="efectivo"?"":((S.perfil.tarjetas.find(t=>t.id===o.medio)||{}).nombre||""); }
  if(r.tipo==="ingreso"){ r.medio="efectivo"; r.cuotas=1; }
  if(r.medio==="efectivo") r.cuotas=1;
  // Otra moneda: «uber 20 dólares» → valor en dólares por la tasa del día
  const xm = o.moneda==="COP" ? null : extraerMoneda(v.texto);
  const mon = o.moneda && o.moneda!=="COP" ? o.moneda : (xm&&xm.moneda);
  if(mon){
    const orig = o.montoOrig || (xm&&xm.moneda===mon ? xm.valor : (xm?xm.valor:r.monto)) || 0;
    const tasa = o.tasa || tasaGuardada(mon);
    r.moneda=mon; r.montoOrig=orig; r.tasa=tasa||0;
    r.monto = o.monto ? o.monto : (tasa ? Math.round(orig*tasa) : 0);
    if(xm && o.desc==null){ const lim=interpretar(xm.resto,{hoy:todayISO(),tarjetas:[],aprendido:{}}); r.desc=lim.desc||r.desc.replace(monedaPor(mon).re,"").trim(); }
    if(!tasa) actualizarTasas().then(()=>{ if(S.dlg&&S.dlg.kind==="anotar") vozPintar(); }).catch(()=>{});
  }
  return r;
}
function dimelo(m){
  if(m.mes!==thisMonth()) return `<p class="hint">Solo se anota en el mes actual. Cambia a ${monthName(thisMonth())} arriba.</p>`;
  const v=vozEstado();
  const r = v.texto.trim() ? vozInterpretar() : null, modo = r ? (r.tipo==="ingreso"?"ingreso":"gasto") : v.modo;
  return `<div class="voz">
    <div class="seg" role="radiogroup" aria-label="Qué vas a anotar">
      <button role="radio" class="${modo==="gasto"?"on":""}" aria-checked="${modo==="gasto"}" data-act="vozModo" data-v="gasto">${ic("gasto")} Gasto</button>
      <button role="radio" class="${modo==="ingreso"?"on":""}" aria-checked="${modo==="ingreso"}" data-act="vozModo" data-v="ingreso">${ic("ingreso")} Ingreso</button>
    </div>
    <div class="voz-bar ${v.escuchando?"oye":""}">
      <input id="vozTxt" autocomplete="off" enterkeyhint="done" placeholder="${v.modo==="ingreso"?"Ej: me pagaron 80 mil":"Ej: "+esc(EJEMPLOS.filter(x=>!/pagaron/.test(x))[new Date().getMinutes()%5])}" value="${esc(v.texto)}" aria-label="Escribe o dicta qué gastaste o recibiste">
      ${SR && !S.vozSinMic ? `<button class="mic ${v.escuchando?"on":""}" data-act="vozMic" aria-label="${v.escuchando?"Dejar de escuchar":"Hablar"}" aria-pressed="${!!v.escuchando}">${ic("microfono")}</button>`:""}
    </div>
    <div id="vozChips">${vozChips()}</div>
    <input type="file" id="facFile" accept="image/*,application/pdf,.pdf" hidden>
  </div>`;
}
function vozChips(){
  const v=vozEstado();
  if(v.escuchando && !v.texto) return `<div class="voz-oye"><span class="ondas" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span> Te escucho. Di algo como “almuerzo 15 mil”.</div>`;
  if(!v.texto.trim()) return vozRapidos() + `<p class="subtle voz-tip">${SR && !S.vozSinMic ? "Dilo o escríbelo." : "Escríbelo o díctalo con el micrófono de tu teclado."} Entiendo el valor, la categoría y cómo pagaste.</p>`;
  const r=vozInterpretar(), hoy=todayISO();
  const items=[];
  items.push(["monto", `${ic("moneda")} ${r.monto?money(r.monto):"¿Cuánto?"}`, r.monto?"":"falta", "vozMonto"]);
  items.push(["tipo", `${ic(V_ICON[r.tipo])} ${V_TIPO[r.tipo]}`, "", "vozTipo"]);
  items.push(["cat", `${icCat(r.cat)} ${esc(r.cat)}`, "", "vozCat"]);
  if(r.tipo!=="ingreso") items.push(["medio", r.medio==="efectivo"?`${ic("efectivo")} Efectivo`:`${ic("tarjeta")} ${esc(r.medioNombre||"Tarjeta")}${r.medioDuda?" ?":""}`, r.medioDuda?"duda":"", "vozMedio"]);
  if(r.medio!=="efectivo" && r.tipo==="gasto") items.push(["cuotas", `${ic("tabla")} ${r.cuotas>1?r.cuotas+" cuotas":"1 cuota"}`, "", "vozCuotas"]);
  const ayer=(()=>{const d=new Date();d.setDate(d.getDate()-1);return d.toISOString().slice(0,10);})();
  items.push(["fecha", `${ic("calendario")} ${!r.fecha||r.fecha===hoy?"Hoy":r.fecha===ayer?"Ayer":fechaCorta(r.fecha)}`, "", "vozFecha"]);
  items.push(["desc", r.desc?`“${esc(r.desc)}”`:`${ic("editar")} Descripción`, "txt", "vozDesc"]);
  if(r.moneda) items.push(["moneda", `${ic("moneda")} ${monedaPor(r.moneda).s} ${String(r.montoOrig).replace(".",",")}${r.tasa?` × ${numTxt(r.tasa)}`:" · falta la tasa"}`, r.tasa?"":"falta", "vozMoneda"]);
  const prev=v.prev||{}, now={};
  const html = items.map(([k,label,cl,act],i)=>{ now[k]=label; const nuevo = prev[k]!==label;
    return `<button class="vchip ${cl} ${nuevo?"pop":""}" style="--i:${i}" data-act="${act}" title="Toca para cambiar">${label}</button>`; }).join("");
  v.prev=now;
  let picker="";
  if(v.abierto==="cat"){ const list = r.tipo==="ingreso"?CAT_ING:r.tipo==="hormiga"?CAT_HORMIGA:CAT_MOV;
    picker=`<div class="vpick">${list.map(x=>`<button class="vopt ${x===r.cat?"on":""}" data-act="vozCatSel" data-v="${esc(x)}">${icCat(x)} ${esc(x)}</button>`).join("")}</div>`; }
  if(v.abierto==="fecha") picker=`<div class="vpick vedit"><label>Fecha<input id="vozFechaIn" type="date" min="${thisMonth()}-01" max="${hoy}" value="${r.fecha||hoy}"></label><button class="btn primary small" data-act="vozFechaOk">Listo</button></div>`;
  if(v.abierto==="moneda"){ const mon=r.moneda||"USD", f=fechaTasas();
    picker=`<div class="vpick vedit vmon"><div class="vmon-l">${[["COP","Pesos"],...MONEDAS.map(m=>[m.c,m.n])].map(([c,n])=>`<button class="vopt ${c===(r.moneda||"COP")?"on":""}" data-act="vozMonSel" data-v="${c}">${c==="COP"?"$":monedaPor(c).s} ${esc(n)}</button>`).join("")}</div>
      ${r.moneda?`<label>Valor en ${esc(monedaPor(mon).n.toLowerCase())}<input id="vozMonVal" inputmode="decimal" value="${String(r.montoOrig||"").replace(".",",")}"></label>
      <label>1 ${esc(monedaPor(mon).s)} son (pesos)<input id="vozMonTasa" inputmode="decimal" value="${r.tasa?String(r.tasa).replace(".",","):""}" placeholder="Ej: 3.950"></label>
      <p class="subtle">${f?`Tasa del ${fechaCorta(f)}; cámbiala si tu banco cobró otra.`:"Sin conexión no tengo la tasa: escríbela."}</p>
      <button class="btn primary small" data-act="vozMonOk">Listo</button>`:""}</div>`; }
  if(v.abierto==="cuotas") picker=`<div class="vpick vedit"><label>¿En cuántas cuotas?<input id="vozCuotasIn" inputmode="numeric" value="${r.cuotas||1}"></label><button class="btn primary small" data-act="vozCuotasOk">Listo</button></div>`;
  if(v.abierto==="monto") picker=`<div class="vpick vedit"><label>Valor<input id="vozMontoIn" inputmode="numeric" autocomplete="off" value="${r.monto?numTxt(r.monto):""}" placeholder="Ej: 15.000"></label><button class="btn primary small" data-act="vozMontoOk">Listo</button></div>`;
  if(v.abierto==="desc") picker=`<div class="vpick vedit"><label>Descripción<input id="vozDescIn" autocomplete="off" value="${esc(r.desc||"")}" placeholder="Ej: almuerzo"></label><button class="btn primary small" data-act="vozDescOk">Listo</button></div>`;
  if(v.abierto==="medio"){ picker=`<div class="vpick"><button class="vopt ${r.medio==="efectivo"?"on":""}" data-act="vozMedioSel" data-v="efectivo">${ic("efectivo")} Efectivo, Nequi o débito</button>${S.perfil.tarjetas.map(t=>`<button class="vopt ${r.medio===t.id?"on":""}" data-act="vozMedioSel" data-v="${t.id}">${ic("tarjeta")} ${esc(t.nombre||"Tarjeta")}</button>`).join("")}</div>`; }
  return `<div class="vchips" aria-live="polite">${html}</div>${picker}
    <div class="voz-acc"><button class="btn primary big ${r.monto?"":"falta-v"}" data-act="${r.monto?"vozOk":"vozMonto"}">${r.monto?`Anotar ${money(r.monto)}`:"Escribe el valor"}</button><button class="btn ghost" data-act="vozBorrar">Borrar</button></div>`;
}
// Dos atajos: lo que más anotas (o lo más común si apenas empiezas)
function vozRapidos(){
  const v=vozEstado();
  const boton=(icn,txt,frase,cat,sub)=>`<button class="vrb" data-act="vozRapido" data-v="${esc(frase)}"${cat?` data-cat="${esc(cat)}"`:""}>${ic(icn)}<span>${esc(txt)}</span>${sub?`<small>${sub}</small>`:""}</button>`;
  if(v.modo==="ingreso") return `<div class="vrap" style="margin-top:12px">${ING_RAPIDO.map(([i,n,t])=>boton(i,n,t)).join("")}</div>`;
  const cuenta={}; const desde=Date.now()-75*86400000;
  Object.values(S.months).forEach(mm=>(mm.movs||[]).forEach(x=>{ if(x.tipo!=="hormiga"||!x.fecha||iso2t(x.fecha)<desde) return; cuenta[x.cat]=(cuenta[x.cat]||0)+1; }));
  let top=Object.entries(cuenta).sort((a,b)=>b[1]-a[1]).map(([k])=>k).filter(k=>H_TXT[k]).slice(0,1);
  if(!top.length) top=["Tinto o café"];
  const lista = v.todos ? CAT_HORMIGA : top;
  const fac = v.todos ? `<button class="vrb" data-act="facAbrir">${ic("escanear")}<span>Factura</span><small>foto o PDF</small></button>` : "";
  return `<div class="vrap-h"><span>Hormiga rápida</span></div>
    <div class="vrap">${fac}${lista.map(k=>{ const u=ultimoValor(k); return boton(IC_CAT[k]||"hormiga", H_CORTO[k]||k, `${H_TXT[k]||k}${u?" "+u:""}`, k, u?money(u):""); }).join("")}${v.todos?"":`<button class="vrb" data-act="vozTodos" aria-expanded="false">${ic("mas")}<span>Más atajos</span><small>${CAT_HORMIGA.length}</small></button>`}</div>`;
}
function vozPintar(){ const el=$("#vozChips"); if(el) el.innerHTML=vozChips();
  const f=$("#vozMontoIn")||$("#vozDescIn")||$("#vozCuotasIn")||$("#vozFechaIn"); if(f){ f.focus(); if(f.select) try{ f.select(); }catch(_){} }
  // el interruptor sigue a lo que entiende la frase
  const r = vozEstado().texto.trim() ? vozInterpretar() : null, modo = r ? (r.tipo==="ingreso"?"ingreso":"gasto") : vozEstado().modo;
  document.querySelectorAll('.voz .seg button').forEach(b=>{ const on=b.dataset.v===modo; b.classList.toggle("on",on); b.setAttribute("aria-checked",on); }); }
function vozEscuchar(){
  const v=vozEstado();
  if(v.escuchando && rec){ rec.stop(); return; }
  try{ rec=new SR(); }catch(_){ S.vozSinMic=true; render(); return; }
  rec.lang="es-CO"; rec.interimResults=true; rec.continuous=false; rec.maxAlternatives=1;
  const base=v.texto && !/\s$/.test(v.texto) ? "" : v.texto;
  v.escuchando=true; v.texto=base; v.over={}; v.abierto="";
  const pintarBarra=()=>{ const bar=$(".voz-bar"), mic=$(".voz .mic"); if(bar) bar.classList.toggle("oye",!!v.escuchando); if(mic){ mic.classList.toggle("on",!!v.escuchando); mic.setAttribute("aria-pressed",!!v.escuchando); } };
  rec.onresult=e=>{ let t=""; for(let i=0;i<e.results.length;i++) t+=e.results[i][0].transcript; v.texto=(base+t).trim(); const inp=$("#vozTxt"); if(inp) inp.value=v.texto; vozPintar(); };
  rec.onerror=e=>{ const c=e.error||"";
    if(c==="not-allowed"||c==="service-not-allowed") toast("Permite el micrófono para hablarle a la app, o escríbelo.");
    else if(c==="no-speech") toast("No te escuché. Toca el micrófono e intenta otra vez.");
    else if(c==="network"||c==="audio-capture"){ S.vozSinMic=true; toast("Este navegador no deja usar el micrófono aquí. Usa el micrófono de tu teclado y escríbelo en el cuadro."); render(); } };
  rec.onend=()=>{ v.escuchando=false; pintarBarra(); vozPintar(); };
  try{ rec.start(); pintarBarra(); vozPintar(); }catch(_){ v.escuchando=false; }
}

function defDate(m){ return m.mes===thisMonth() ? todayISO() : m.mes+"-01"; }
function movList(m,list,o={}){
  if(!list.length) return vacio("tablilla", m.mes===thisMonth()?"Aún no anotas nada este mes. Toca Anotar cuando gastes o te entre plata.":"Este mes no tiene movimientos.");
  const tname = id => { const t=S.perfil.tarjetas.find(x=>x.id===id); return t?("tarjeta "+(t.nombre||"")):""; };
  return `<div class="mov-list">${list.map(x=>{ const ing=x.tipo==="ingreso", nom=x.desc||x.cat||"Movimiento";
    return `<div class="mov ${o.borrar?"":"sin-b"}">
      <span class="mov-i ${x.tipo}" aria-hidden="true">${x.tipo==="hormiga"?icCat(x.cat||"Gastos hormiga"):icCat(x.cat)}</span>
      <span class="mov-t"><span>${esc(nom)}</span><span class="d">${junto(x.fecha?fechaMini(x.fecha):"", x.repId?"se anotó solo":"", x.tipo==="hormiga"?"hormiga":"", x.medio&&x.medio!=="efectivo"?esc(tname(x.medio)):"", +x.cuotas>1?`${x.cuotas} cuotas`:"", x.orig&&monedaPor(x.orig.moneda)?`${monedaPor(x.orig.moneda).s} ${String(x.orig.valor).replace(".",",")}`:"")}</span></span>
      <b class="num amt ${x.tipo}">${ing?"+":"−"}${money(x.monto)}</b>
      ${o.borrar?`<button class="icon-btn" data-act="del" data-c="movs" data-id="${x.id}" aria-label="Borrar ${esc(nom)}, ${money(x.monto)}">${ic("borrar")}</button>`:""}
    </div>`; }).join("")}</div>`;
}
function byGroup(arr,key,labels,val){
  const g = {}; arr.forEach(x=>{ const k=x[key]||Object.keys(labels)[0]; g[k]=(g[k]||0)+val(x); });
  const ks = Object.keys(g); if(ks.length<2) return "";
  return `<div class="stats" style="margin-top:14px">${ks.map(k=>`<div class="stat"><div class="k">${esc(labels[k]||k)}</div><div class="v num">${money(g[k])}</div></div>`).join("")}</div>`;
}
// ---------- Lo que se anota solo ----------
const FREQ_REP=[["diario","Todos los días"],["habiles","De lunes a viernes"],["lunsab","De lunes a sábado"],["semanal","Cada semana"],["mensual","Cada mes"]];
const FREQ_REP_L=Object.fromEntries(FREQ_REP);
const po = k => `data-k="${k}" ${S.pleg[k]?"open":""}`;
const isoMas = (s,k) => { const d=new Date(s+"T12:00:00"); d.setDate(d.getDate()+k); return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()); };
function tocaRep(r,f){
  const d=new Date(f+"T12:00:00"), dow=d.getDay();
  switch(r.frec){
    case "habiles": return dow>=1 && dow<=5;
    case "lunsab": return dow>=1;
    case "semanal": return dow===new Date(r.desde+"T12:00:00").getDay();
    case "mensual": return d.getDate()===Math.min(+r.desde.slice(8,10), daysIn(f.slice(0,7)));
    default: return true;
  }
}
function generarRepetidos(){
  const reps=(S.perfil&&S.perfil.repetidos||[]).filter(r=>r.activo!==false && +r.monto>0 && /^\d{4}-\d{2}-\d{2}$/.test(r.desde||""));
  if(!reps.length) return 0;
  const hoy=todayISO(), lim=isoMas(hoy,-62), tocados=new Set(), nombres=new Set(); let n=0, cambio=false;
  for(const r of reps){
    if(r.ultimo===hoy) continue;
    let d = r.ultimo ? isoMas(r.ultimo,1) : r.desde; if(d<lim) d=lim; if(d<r.desde) d=r.desde;
    for(; d<=hoy; d=isoMas(d,1)){ const m=S.months[d.slice(0,7)];
      if(!m || !tocaRep(r,d) || m.movs.some(x=>x.repId===r.id && x.fecha===d)) continue;
      m.movs.push({id:uid(),fecha:d,tipo:r.tipo==="ingreso"?"ingreso":(r.tipo==="hormiga"?"hormiga":"gasto"),monto:+r.monto,desc:r.nombre||"",cat:r.cat||"Otros",medio:"efectivo",repId:r.id});
      tocados.add(d.slice(0,7)); nombres.add(r.nombre||"sin nombre"); n++; }
    r.ultimo=hoy; cambio=true;
  }
  tocados.forEach(k=>save(k)); if(cambio) savePerfil();
  if(n) S.repAviso=`Anoté solo ${n} ${n===1?"vez":"veces"}: ${[...nombres].join(", ")}. Si algo no pasó, bórralo en Movimientos.`;
  return n;
}
function vRepetidos(lado){
  const reps=(S.perfil.repetidos||[]).filter(r=> lado==="ingreso" ? r.tipo==="ingreso" : r.tipo!=="ingreso");
  const k="rep-"+lado;
  return `<details class="plegable" ${po(k)}><summary>Se anotan solos${reps.length?` <span class="total">${reps.length}</span>`:""}</summary>
    <p class="hint">${lado==="ingreso"?"Lo que te entra seguido, como lo de Didi cada día.":"Lo que gastas seguido, como el pasaje o el almuerzo."} Lo anoto solo en tus movimientos.</p>
    <div class="rows">${reps.map(r=>fold("r:"+r.id, sumRow(esc(r.nombre||"Sin nombre"), junto(FREQ_REP_L[r.frec]||"Todos los días", r.activo===false?"en pausa":""), money(r.monto)), `<div class="card">
      <div class="row r-ing">
        ${tIn("repetidos",r.id,"nombre",r.nombre,"Nombre",lado==="ingreso"?"Ej: Didi":"Ej: pasaje")}
        ${mIn("repetidos",r.id,"monto",r.monto,"Valor")}
        ${sIn("repetidos",r.id,"frec",FREQ_REP.map(([v,l])=>`<option value="${v}" ${r.frec===v?"selected":""}>${l}</option>`).join(""),"Cada cuánto")}
        <label>Desde<input type="date" data-b="repetidos|${r.id}|desde|text" value="${esc(r.desde||"")}"></label>
        ${lado==="egreso"?sIn("repetidos",r.id,"tipo",`<option value="gasto" ${r.tipo!=="hormiga"?"selected":""}>Gasto</option><option value="hormiga" ${r.tipo==="hormiga"?"selected":""}>Hormiga</option>`,"Tipo")+sIn("repetidos",r.id,"cat",opts(r.tipo==="hormiga"?CAT_HORMIGA:CAT_MOV,r.cat),"Categoría"):""}
        ${sIn("repetidos",r.id,"activo",`<option value="si" ${r.activo!==false?"selected":""}>Sí, anotarlo</option><option value="no" ${r.activo===false?"selected":""}>En pausa</option>`,"¿Lo anoto?")}
        <button class="icon-btn" data-act="del" data-c="repetidos" data-id="${r.id}" aria-label="Borrar ${esc(r.nombre||"repetido")}">${ic("borrar")}</button>
      </div></div>`,"Guardado")).join("")}</div>
    <div class="acciones"><button class="btn" data-act="addRep" data-v="${lado}">${ic("sumar")} Agregar</button></div>
  </details>`;
}
function vIngresos(m,c){
  const extras=m.movs.filter(x=>x.tipo==="ingreso"&&(x.fecha||"").slice(0,7)===m.mes).sort((a,b)=>(b.fecha||"").localeCompare(a.fecha||""));
  const tipoTxt = x => x.tipo==="variable"?"variable":x.tipo==="esporadico"?"esporádico":"fijo";
  return `<section class="panel">
    <div class="listhead"><h2>Ingresos</h2><b class="num doble c-ingreso">${money(c.ingresos)}</b></div>
    <div class="tot-l ing-tot">
      <div class="tot-f"><span class="tot-i" aria-hidden="true">${ic("trabajo")}</span><span class="tot-n">Fijos y planeados</span><b class="num">${money(c.ingPlan)}</b></div>
      <div class="tot-f"><span class="tot-i" aria-hidden="true">${ic("novedades")}</span><span class="tot-n">Extras del mes (${extras.length})</span><b class="num">${money(c.ingExtra)}</b></div>
    </div>
    <p class="hint" style="margin-top:12px">Lo extra se anota en Hoy, con Anotar.</p>
    <div class="rows">${m.ingresos.length?m.ingresos.map(x=>fold("i:"+x.id, sumRow(esc(x.nombre||"Ingreso sin nombre"), cap(junto(x.frec==="mensual"?"":`${money(x.monto)} ${FREQ_TXT(x.frec)}`, tipoTxt(x))), `${money((+x.monto||0)*factor(x.frec,m.mes))}${x.frec==="mensual"?"":"<small>al mes</small>"}`), `
      <div class="row r-ing">
        ${tIn("ingresos",x.id,"nombre",x.nombre,"Nombre","Ej: sueldo")}
        ${mIn("ingresos",x.id,"monto",x.monto,"Valor")}
        ${sIn("ingresos",x.id,"frec",freqOpts(x.frec),"Cada cuánto")}
        ${sIn("ingresos",x.id,"tipo",`<option value="fijo" ${x.tipo==="fijo"?"selected":""}>Fijo</option><option value="variable" ${x.tipo==="variable"?"selected":""}>Variable</option><option value="esporadico" ${x.tipo==="esporadico"?"selected":""}>Esporádico</option>`,"Tipo")}
        <div class="calc">Al mes <b class="num">${money((+x.monto||0)*factor(x.frec,m.mes))}</b></div>
        <button class="icon-btn" data-act="del" data-c="ingresos" data-id="${x.id}" aria-label="Borrar ${esc(x.nombre||"ingreso")}">${ic("borrar")}</button>
      </div>`,"Ingreso guardado",{corta:true})).join(""):vacio("rollo","Agrega tu sueldo o lo que más te entra.")}
    </div>
    <div class="acciones"><button class="btn" data-act="add" data-c="ingresos">${ic("sumar")} Agregar ingreso</button></div>
  </section>
  ${extras.length?`<details class="plegable" ${po("extras")}><summary>Extras del mes <span class="total num c-ingreso">${money(c.ingExtra)}</span></summary>${movList(m,extras,{borrar:true})}</details>`:""}${vRepetidos("ingreso")}`;
}
function vGastos(m,c){
  const reserva = m.gastos.filter(g=>["bimestral","trimestral","semestral","anual"].includes(g.frec));
  return `${totalesPanel("egresos",m,c)}<section class="panel">
    <div class="listhead"><h2>Gastos fijos</h2><span class="total num">${money(c.gasTotal)} al mes</span></div>
    <div class="rows">${m.gastos.length?m.gastos.map(x=>fold("g:"+x.id, sumRow(esc(x.nombre||"Gasto sin nombre"), cap(junto(x.frec==="mensual"?"":`${money(x.monto)} ${FREQ_TXT(x.frec)}`, proximoCobro(x)?`cobra el ${fechaMini(proximoCobro(x))}`:"", x.medio&&x.medio!=="efectivo"?"con tarjeta":"")||esc(x.cat||"Gasto fijo")), `${money((+x.monto||0)*factor(x.frec,m.mes))}${x.frec==="mensual"?"":"<small>al mes</small>"}`), `
      <div class="row r-gas">
        ${tIn("gastos",x.id,"nombre",x.nombre,"Nombre","Ej: arriendo")}
        ${mIn("gastos",x.id,"monto",x.monto,"Valor")}
        ${x.frec==="mensual"?nIn("gastos",x.id,"dia",x.dia,"Día de cobro","Ej: 15"):(MESES_FREC[x.frec]?`<label>Próximo cobro<input type="date" data-b="gastos|${x.id}|proximo|text" value="${esc(x.proximo||"")}"></label>`:"")}
        <button class="icon-btn" data-act="del" data-c="gastos" data-id="${x.id}" aria-label="Borrar ${esc(x.nombre||"gasto")}">${ic("borrar")}</button>
      </div>
      <details class="mas"><summary>Más detalles <small>${junto(FREQ_TXT(x.frec), esc(x.cat||""), x.medio&&x.medio!=="efectivo"?"con tarjeta":"")}</small></summary><div class="row r-gas">
        ${sIn("gastos",x.id,"frec",freqOpts(x.frec),"Cada cuánto")}
        ${sIn("gastos",x.id,"cat",opts(CAT_GASTO,x.cat),"Categoría")}
        ${sIn("gastos",x.id,"medio",medioOpts(m,x.medio,{efectivoLabel:"Efectivo"}),"Se paga con")}
      </div></details>
      <p class="subtle">Al mes <b class="num">${money((+x.monto||0)*factor(x.frec,m.mes))}</b>${["semestral","anual","bimestral","trimestral"].includes(x.frec)?". Apártalo cada mes.":""}</p>`,"Gasto guardado",{corta:true})).join(""):vacio("rollo","Agrega tu primer gasto fijo, por ejemplo el arriendo.")}
    </div>
    <div class="acciones"><button class="btn" data-act="add" data-c="gastos">${ic("sumar")} Agregar gasto fijo</button></div>
    ${reserva.length?`<p class="subtle" style="margin-top:12px">Para lo que pagas cada varios meses aparta ${money(sum(reserva,r=>(+r.monto||0)*factor(r.frec,m.mes)))} al mes.</p>`:""}
  </section>
  ${vSuscripciones(m)}${hormigaResumen(m,c)}${enQueSeVa(m,c)}${vRepetidos("egreso")}`;
}
// ---------- Fechas de cobro y suscripciones ----------
const MESES_FREC = {bimestral:2,trimestral:3,semestral:6,anual:12};
function proximoCobro(g, hoy=todayISO()){
  if(g.frec==="mensual" && +g.dia>0){
    const d=Math.min(31,Math.round(+g.dia)), k=thisMonth();
    let f=`${k}-${pad(Math.min(d,daysIn(k)))}`;
    if(f<hoy){ const k2=nextMonth(k); f=`${k2}-${pad(Math.min(d,daysIn(k2)))}`; }
    return f;
  }
  const n=MESES_FREC[g.frec];
  if(n && g.proximo && /^\d{4}-\d{2}-\d{2}$/.test(g.proximo)){ let f=g.proximo, i=0; while(f<hoy && i++<240) f=addMonthsISO(f,n); return f; }
  return "";
}
const SUBS_POP = [["Netflix","ocio"],["Spotify","ocio"],["YouTube Premium","ocio"],["Disney+","ocio"],["Max","ocio"],["Prime Video","ocio"],["Apple / iCloud","nube"],["Google One","nube"],["ChatGPT","apps"],["Plan del celular","apps"],["Internet de la casa","servicios"],["Gimnasio","salud"]];
const subIcono = n => { const k=(n||"").toLowerCase(); const f=SUBS_POP.find(([x])=>k.includes(x.toLowerCase().split(/[ /+]/)[0])); return f?f[1]:"suscripcion"; };
function vSuscripciones(m){
  const subs=m.gastos.filter(g=>g.cat==="Suscripciones");
  const alMes=sum(subs,g=>(+g.monto||0)*factor(g.frec,m.mes));
  const hoy=todayISO();
  const nombres=new Set(subs.map(g=>(g.nombre||"").toLowerCase()));
  const pop=SUBS_POP.filter(([n])=>!nombres.has(n.toLowerCase())).slice(0,6);
  const lista = subs.length ? `<div class="suscs">${subs.map(g=>{ const f=proximoCobro(g), d=f?Math.round((iso2t(f)-iso2t(hoy))/86400000):null;
      return `<button class="susc" data-act="subEditar" data-id="${g.id}"><span class="susc-i" aria-hidden="true">${ic(subIcono(g.nombre))}</span>
        <span class="susc-t"><b>${esc(g.nombre||"Sin nombre")}</b><small>${f?`Se cobra el ${fechaCorta(f)}${d===0?", hoy":d===1?", mañana":d<=7?`, en ${d} días`:""}`:`<span class="warnc">Falta el día de cobro</span>`}</small></span>
        <span class="susc-v num">${+g.monto?money(g.monto):"<span class='warnc'>sin valor</span>"}<small>${FREQ_TXT(g.frec)}</small></span></button>`; }).join("")}</div>`
    : `<p class="subtle">¿Netflix, Spotify, el plan del celular? Agrégalos y te aviso antes de cada cobro.</p>`;
  const det = m.mes===thisMonth() ? sugerenciasFijo() : [];
  const detH = det.length ? `<div class="sug-lista"><p class="subtle">Encontré en tus movimientos:</p>${det.slice(0,5).map(d=>`<div class="sug-f"><span><b>${esc(d.nombre)}</b><small>${money(d.monto)} cerca del día ${d.dia} · ${d.meses} meses</small></span><button class="btn small" data-act="fijoSi" data-k="${esc(d.clave)}">Volverlo fijo</button></div>`).join("")}</div>` : "";
  return `<details class="plegable susc-det" ${S.verSubs?"open":""}><summary>Suscripciones${subs.length?` <span class="total num">${money(alMes)} al mes</span>`:""}</summary>
    ${subs.length?`<p class="hint">Al año son <b class="num">${money(alMes*12)}</b>.</p>`:""}
    ${detH}${lista}
    ${pop.length?`<p class="subtle" style="margin:14px 0 4px">Agregar rápido:</p><div class="suscpop">${pop.map(([n])=>`<button class="chip" data-act="subAdd" data-v="${esc(n)}">${esc(n)}</button>`).join("")}<button class="chip" data-act="subAdd" data-v="">${ic("sumar")} Otra</button></div>`:""}
  </details>`;
}
const SIS_OPTS = sel => `<option value="capital" ${sel!=="fija"?"selected":""}>Capital fijo + intereses</option><option value="fija" ${sel==="fija"?"selected":""}>Cuota fija</option>`;
const ESTADO = {ok:["ok","Al día"],pendiente:["warn","Pendiente"],mora:["bad","En mora"],atrasado:["bad","Atrasado"],futuro:["","Por pagar"],sin:["","Sin pago este mes"]};
const ESTADO_DEUDA = {uso:["","En uso"],aldia:["ok","Usada y pagada"],sinuso:["muted","Sin uso"],activo:["","Activo"],pagado:["ok","Pagado"],cerrado:["muted","Cerrado"],noempieza:["muted","Aún no empieza"]};
function deudaBadge(st){ const [cls,t]=ESTADO_DEUDA[st.estadoDeuda]||["",""]; return t?`<span class="badge ${cls}">${t}</span>`:""; }
const monthLabel = i => monthName(idxKey(i));
const cap = t => t.charAt(0).toUpperCase()+t.slice(1);
function estadoBadge(st){ const [cls,t]=ESTADO[st.estado]||ESTADO.sin; return `<span class="badge ${cls}">${t}</span>`; }
function payBlock(id,st,m){
  const pagos = S.perfil.pagos.filter(p=>p.oblig===id && (p.fecha||"").slice(0,7)===m.mes).sort((a,b)=>(a.fecha||"").localeCompare(b.fecha||""));
  return `<details class="mas"><summary>Registrar un pago <small>${pagos.length?`${pagos.length} este mes`:""}</small></summary>
    <div class="payform">
      <label>Valor<input inputmode="numeric" id="pg-${id}-valor" value="${numTxt(st.falta>0.5?st.falta:0)}"></label>
      <label>Tipo<select id="pg-${id}-tipo"><option value="pago">Pago del mes</option><option value="abono">Abono extra a capital</option></select></label>
      <label>Fecha<input type="date" id="pg-${id}-fecha" value="${defDate(m)}"></label>
      <button class="btn primary" data-act="addPago" data-id="${id}">Registrar pago</button>
    </div>
    ${pagos.length?`<div class="chips">${pagos.map(p=>`<span class="chip">${esc(p.fecha.slice(8,10))}/${esc(p.fecha.slice(5,7))}, ${p.tipo==="abono"?"abono":"pago"} ${money(p.valor)} <button class="icon-btn" data-act="del" data-c="pagos" data-id="${p.id}" aria-label="Borrar ${p.tipo==="abono"?"abono":"pago"} del ${esc(p.fecha.slice(8,10))}/${esc(p.fecha.slice(5,7))}">${ic("cerrar")}</button></span>`).join("")}</div>`:""}
  </details>
  ${st.mora>0.5?`<p class="alerta bad">${ic("alerta")}<span>Del mes anterior faltó pagar ${money(st.mora)}. Ya está sumado en lo que te toca.</span></p>`:""}
  ${st.aFavor>0.5?`<p class="alerta ok">${ic("check")}<span>Pagaste ${money(st.aFavor)} de más: tienes saldo a favor.</span></p>`:""}`;
}
function nextMonths(minOf,M,extra="",antes=""){
  let out=""; for(let j=1;j<=6;j++){ out+=`<div class="nm"><span>${monthShort(idxKey(M+j))}</span><b class="num">${money(minOf(M+j))}</b></div>`; }
  return `<details class="mas detalle"><summary>Ver todo el detalle</summary>${antes}<p class="subtle" style="margin:12px 0 4px">Lo que te tocaría pagar los próximos meses:</p><div class="nmrow" aria-label="Lo que te tocaría pagar los próximos meses">${out}</div>${extra}</details>`;
}
function evalBox(st,nombre){
  const cs=consejos(nombre||"Esta deuda",st).sort((a,b)=>b.n-a.n);
  const e=st.eval, sin=e.sin, con=e.con;
  let proy="";
  if(st.deuda>0.5 || (st.r && st.r.B>0.5)){
    proy = sin.fin!==null ? `Pagando lo que te toca, terminas en <b>${monthName(idxKey(sin.fin))}</b> y pagarías <b>${money(sin.intereses)}</b> de intereses desde ahora.` : `Con lo que te toca pagar, esta deuda no se termina en los próximos 20 años: necesitas pagar más.`;
    if(con) proy += ` Con tu abono extra de ${money(st.plan)} al mes terminas en <b>${con.fin!==null?monthName(idxKey(con.fin)):"más de 20 años"}</b>${e.ahorro>1?` y te ahorras <b>${money(e.ahorro)}</b>`:""}.`;
  }
  if(!proy && !cs.length) return "";
  return `<div class="evalbox">${proy?`<p>${proy}</p>`:""}${cs.map(x=>`<p class="tip ${x.n>=3?"bad":x.n===2?"warn":""}">${esc(x.t)}</p>`).join("")}</div>`;
}
function resumenDeudas(c){
  const lista=[...S.perfil.tarjetas.map((t,i)=>({n:t.nombre||"Tarjeta",st:c.tc[i],tipo:t.clase||"Tarjeta de crédito"})),...S.perfil.creditos.map((x,i)=>({n:x.nombre||"Crédito",st:c.cc[i],tipo:x.tipo||"Crédito"}))];
  if(!lista.length) return "";
  const orden=ordenPago(lista);
  const atras=lista.filter(o=>o.st.mora>0.5||o.st.estado==="atrasado"||o.st.estado==="mora");
  const cerrados=lista.filter(o=>o.st.estadoDeuda==="pagado"||o.st.estadoDeuda==="cerrado");
  return `${vPlanDeudas()}<details class="plegable" ${po("evaldeudas")}><summary>Estado de tus deudas</summary>
    <div class="stats">
      <div class="stat"><div class="k">Activas</div><div class="v num">${orden.length}</div></div>
      <div class="stat"><div class="k">Atrasadas</div><div class="v num ${atras.length?"bad":"ok"}">${atras.length}</div><div class="s">${atras.length?esc(atras.map(o=>o.n).join(", ")):"todo al día"}</div></div>
      <div class="stat"><div class="k">Pagadas o cerradas</div><div class="v num ok">${cerrados.length}</div></div>
    </div>
  </details>`;
}
// ---------- Plan para salir de deudas ----------
function datosPlan(){
  const cur=mIdx(thisMonth()), k=thisMonth(), {tc,cc}=deudasMes(k);
  const ds=[...S.perfil.tarjetas.map((t,i)=>({id:t.id,n:t.nombre||"Tarjeta",st:tc[i],plan:+t.planExtra||0})),...S.perfil.creditos.map((x,i)=>({id:x.id,n:x.nombre||"Crédito",st:cc[i],plan:+x.planExtra||0}))]
    .map(d=>({id:d.id,n:d.n,ea:d.st.ea||0,b0:d.st.deudaMin(cur),minOf:d.st.minBase,baseB:d.st.deudaMin,plan:d.plan})).filter(d=>d.b0>0.5);
  const pd=S.perfil.planDeudas||{}, extra=+pd.extra||0, est=pd.estrategia==="bola"?"bola":"avalancha";
  if(!ds.length) return null;
  const solo=simularPlan(ds.map(d=>({...d,plan:0})),0,"avalancha",cur);
  const tuyo=simularPlan(ds,extra,est,cur), otra=simularPlan(ds,extra,est==="bola"?"avalancha":"bola",cur);
  return {cur,ds,extra,est,solo,tuyo,otra,hayPlan:extra>0||ds.some(d=>d.plan>0)};
}
function cuandoTxt(fin,cur){ return fin===null?"más de 30 años":monthName(idxKey(fin)); }
function graficaDeuda(series,cur){
  const n=Math.min(121,Math.max(...series.map(s=>s.vals.length))), W=320, H=150, pl=4, pr=4, pt=10, pb=22;
  const mx=Math.max(1,...series.flatMap(s=>s.vals.slice(0,n)));
  const X=i=>pl+(W-pl-pr)*i/Math.max(1,n-1), Y=v=>pt+(H-pt-pb)*(1-v/mx);
  const lineas=series.map(s=>{ const v=s.vals.slice(0,n); return `<path d="${v.map((y,i)=>`${i?"L":"M"}${X(i).toFixed(1)} ${Y(y).toFixed(1)}`).join(" ")}" fill="none" stroke="${s.color}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" ${s.dash?'stroke-dasharray="5 4"':""}/>`; }).join("");
  const marcas=[0,Math.round((n-1)/2),n-1].filter((x,i,a)=>a.indexOf(x)===i).map(i=>`<text x="${X(i).toFixed(1)}" y="${H-6}" text-anchor="${i===0?"start":i===n-1?"end":"middle"}" font-size="12" fill="var(--muted)" font-family="Source Sans 3, sans-serif">${i===0?"hoy":monthShort(idxKey(cur+i))}</text>`).join("");
  return `<svg class="g-deuda" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cómo baja tu deuda mes a mes"><path d="M${pl} ${H-pb}H${W-pr}" stroke="var(--line)" stroke-width="1"/>${lineas}${marcas}</svg>`;
}
function vPlanDeudas(){
  const d=datosPlan(); if(!d) return "";
  const {cur,extra,est,solo,tuyo,otra,hayPlan}=d;
  const ahorro=Math.max(0,solo.intereses-tuyo.intereses), meses=solo.fin!==null&&tuyo.fin!==null?solo.fin-tuyo.fin:null;
  const series=[{vals:solo.serie,color:"var(--gasto)",nombre:"Solo el mínimo",dash:hayPlan}]; if(hayPlan) series.push({vals:tuyo.serie,color:"var(--ingreso)",nombre:"Con tu plan"});
  const primero=tuyo.orden.find(o=>o.fin===null||o.fin>cur);
  const mejorOtra = hayPlan && otra.intereses+1<tuyo.intereses;
  return `<details class="plegable plan-d" ${po("plan")}><summary>Plan para salir de deudas</summary>
    <label class="plan-x">¿Cuánto más puedes pagar al mes?<input inputmode="numeric" data-b="plan|-|extra|money" value="${extra?numTxt(extra):""}" placeholder="0"></label>
    <div class="seg plan-seg" role="group" aria-label="Qué deuda pagar primero" data-un-control>
      <button data-act="estrategia" data-v="avalancha" aria-pressed="${est==="avalancha"}">Más interés primero</button>
      <button data-act="estrategia" data-v="bola" aria-pressed="${est==="bola"}">Más pequeña primero</button></div>
    <p class="subtle plan-e">${est==="bola"?"Cierras deudas más rápido y ves avances pronto.":"Pagas menos intereses en total."}</p>
    ${graficaDeuda(series,cur)}
    <div class="legend">${series.map(s=>`<span><i style="background:${s.color}"></i>${s.nombre}</span>`).join("")}</div>
    <p class="lb-dice">${libra(28,hayPlan?"fiesta":"pensando")}<span>${hayPlan
      ? `Con tu plan terminas en <b>${cuandoTxt(tuyo.fin,cur)}</b>${meses>0?`, ${meses} mes${meses===1?"":"es"} antes,`:""} y te ahorras <b>${money(ahorro)}</b> de intereses.`
      : `Pagando solo el mínimo terminas en <b>${cuandoTxt(solo.fin,cur)}</b> y pagas <b>${money(solo.intereses)}</b> de intereses. Escribe cuánto más puedes pagar y te muestro cuánto ahorras.`}</span></p>
    ${primero?`<p class="subtle" style="margin:12px 0 6px">Paga el mínimo en todas y lo de más ${hayPlan?"":"(cuando puedas) "}a esta, en orden:</p>
    <ol class="orden">${tuyo.orden.map(o=>`<li><b>${esc(o.n)}</b> <span class="subtle">${(o.ea*100).toFixed(1).replace(".",",")}% E.A., ${money(o.b0)}${hayPlan&&o.fin!==null?`, la cierras en ${monthShort(idxKey(o.fin))}`:""}</span></li>`).join("")}</ol>`:""}
    ${mejorOtra?`<p class="subtle">Con «${est==="bola"?"Más interés primero":"Más pequeña primero"}» pagarías ${money(tuyo.intereses-otra.intereses)} menos de intereses.</p>`:""}
  </details>`;
}
function vTarjetas(m,c){
  const M=mIdx(m.mes);
  const cards = S.perfil.tarjetas.map((t,ix)=>{
    const k = c.tc[ix];
    const uso = k.cupo>0 ? k.deuda/k.cupo : 0, usoPct=Math.min(100,Math.max(0,uso*100));
    const cls = usoPct>90?"bad":(usoPct>60?"warn":"");
    const itemsByRef = new Map(k.items.map(it=>[it.ref,it]));
    return fold("t:"+t.id, sumRow(esc(t.nombre||"Tarjeta sin nombre"), junto(esc(t.clase||"Tarjeta de crédito"), `te toca ${money(k.min)}${+t.diaPago?` el ${+t.diaPago}`:""}`), `${money(k.deuda)}<small>debes</small>`, estadoBadge(k)), `<div class="card">
      <div class="card-h">
        ${t.nombre?"":`<input aria-label="Nombre de la tarjeta" data-b="tarjetas|${t.id}|nombre|text" value="" placeholder="Nombre, ej: Banco 1234">`}
        <button class="icon-btn" data-act="del" data-c="tarjetas" data-id="${t.id}" aria-label="Borrar tarjeta">${ic("borrar")}</button>
      </div>
      <details class="mas"><summary>Datos de la tarjeta <small>${t.tasa!==""&&t.tasa!=null?`tasa ${esc(String(t.tasa).replace(".",","))}% ${t.tipoTasa==="MV"?"M.V.":"E.A."}`:`<span class="warnc">falta la tasa</span>`}</small></summary>
      <div class="row r-tar">
        ${t.nombre?tIn("tarjetas",t.id,"nombre",t.nombre,"Nombre"):""}
        ${mIn("tarjetas",t.id,"cupo",t.cupo,"Cupo total")}
        ${nIn("tarjetas",t.id,"diaPago",t.diaPago,"Día de pago","Ej: 15")}
        ${sIn("tarjetas",t.id,"clase",opts(CLASES_ROTATIVAS,t.clase||"Tarjeta de crédito"),"Clase")}
        ${sIn("tarjetas",t.id,"franquicia",opts(["Visa","Mastercard","American Express","Diners","Otra"],t.franquicia),"Tipo")}
        ${nIn("tarjetas",t.id,"tasa",t.tasa,"Tasa de interés %","28,5")}
        ${sIn("tarjetas",t.id,"tipoTasa",`<option value="EA" ${t.tipoTasa!=="MV"?"selected":""}>Efectiva anual (E.A.)</option><option value="MV" ${t.tipoTasa==="MV"?"selected":""}>Mes vencido (M.V.)</option>`,"La tasa es")}
        ${sIn("tarjetas",t.id,"sistema",SIS_OPTS(t.sistema),"Cómo cobra las cuotas")}
        ${mIn("tarjetas",t.id,"manejo",t.manejo,"Manejo y seguros al mes")}
        ${sIn("tarjetas",t.id,"cobraSiempre",`<option value="si" ${t.cobraSiempre!==false?"selected":""}>Sí, aunque no la use</option><option value="no" ${t.cobraSiempre===false?"selected":""}>Solo si la uso</option>`,"¿Cobra manejo sin uso?")}
        ${mIn("tarjetas",t.id,"planExtra",t.planExtra||"","Abono extra que planeas al mes")}
      </div>
      <div class="realmin">
        <label>Mínimo según tu extracto (opcional)<input inputmode="numeric" data-b="minReal|${t.id}|${m.mes}|money" value="${k.minReal!==undefined&&k.minReal!==""?numTxt(k.minReal):""}" placeholder="${numTxt(k.minCalc)}"></label>
        <p class="subtle">Calculado: ${money(k.minCalc)}. Si tu extracto dice otro, escríbelo.</p>
      </div></details>
      <h3 class="sub-h">${cap(monthName(m.mes))} ${estadoBadge(k)} ${deudaBadge(k)}</h3>
      <p class="subtle" style="margin:-4px 0 6px">${k.ultimoUso===null?"Sin compras registradas.":(k.mesesSinUso===0?"La usaste este mes.":`Último uso: ${monthName(idxKey(k.ultimoUso))}.`)}</p>
      <div class="stats">
        <div class="stat"><div class="k">Te toca pagar</div><div class="v num">${money(k.min)}</div><div class="s">${k.minReal!==undefined&&k.minReal!==""?"según tu extracto":(k.min<=0.5?"no debes nada":`con intereses ${money(k.interes)}`)}</div></div>
        <div class="stat"><div class="k">Te falta pagar</div><div class="v num ${k.falta>0.5?"bad":"ok"}">${money(k.falta)}</div></div>
        <div class="stat"><div class="k">${M===mIdx(thisMonth())?"Debes hoy":"Deuda al cierre"}</div><div class="v num">${money(k.deuda)}</div></div>
        <div class="stat"><div class="k">Cupo libre</div>${k.cupo>0?`<div class="v num ${k.cupo-k.deuda<0?"bad":""}">${money(k.cupo-k.deuda)}</div><div class="bar"><span class="${cls}" style="width:${usoPct}%"></span></div>`:`<div class="v num">—</div>`}</div>
      </div>
      ${payBlock(t.id,k,m)}
      <details class="mas">
        <summary>Compras (${t.compras.length})</summary>
        <div class="rows">${t.compras.map(x=>{ const it=itemsByRef.get(x); let info="Completa fecha y valor";
          if(it){ const kk=M-it.start; info = kk<0?`Primera cuota en ${monthLabel(it.start)}`:(kk>=it.n?"Plan de cuotas terminado":`Cuota ${kk+1} de ${it.n}: <b class="num">${money(it.cuota(M))}</b>`); info+=`. Última en ${monthShort(idxKey(it.fin))}${it.ie>0?`, intereses ${money(it.interesTotal())}`:", sin intereses"}.`; }
          return `<div class="row r-cmp">
            <label>Fecha<input type="date" data-b="tcompra|${t.id}:${x.id}|fecha|text" value="${esc(x.fecha)}"></label>
            ${tIn("tcompra",t.id+":"+x.id,"desc",x.desc,"Descripción","Ej: nevera")}
            ${mIn("tcompra",t.id+":"+x.id,"valor",x.valor,"Valor")}
            ${nIn("tcompra",t.id+":"+x.id,"cuotas",x.cuotas,"Cuotas","1")}
            <label>Primera cuota<input type="month" data-b="tcompra|${t.id}:${x.id}|primerCobro|text" value="${esc(x.primerCobro||"")}"></label>
            <button class="icon-btn" data-act="del" data-c="tcompra" data-id="${t.id}:${x.id}" aria-label="Borrar compra ${esc(x.desc||money(x.valor))}">${ic("borrar")}</button>
            <div class="calc" style="grid-column:1/-1">${info}</div>
          </div>`; }).join("")}
        </div>
        <div class="row r-cmp addrow">
          <label>Fecha<input type="date" id="nc-${t.id}-fecha" value="${defDate(m)}"></label>
          <label>Descripción<input id="nc-${t.id}-desc" placeholder="Ej: zapatos"></label>
          <label>Valor<input inputmode="numeric" id="nc-${t.id}-valor" placeholder="0"></label>
          <label>Cuotas<input inputmode="numeric" id="nc-${t.id}-cuotas" value="1"></label>
          <button class="btn" data-act="addCompra" data-id="${t.id}" style="align-self:end">${ic("sumar")} Agregar compra</button>
        </div>
        <p class="subtle">La primera cuota se cobra el mes siguiente. ¿Ya debías algo? Agrégalo como compra “Saldo anterior”.</p>
      </details>
      ${nextMonths(k.minOf,M,evalBox(k,t.nombre),`<div class="stats">
        <div class="stat"><div class="k">Te toca pagar</div><div class="v num">${money(k.min)}</div><div class="s">${k.minReal!==undefined&&k.minReal!==""?"según tu extracto":(k.min<=0.5?"no debes nada":`capital ${money(k.capDue)}, intereses ${money(k.interes)}${k.manejo?`, manejo ${money(k.manejo)}`:""}${k.mora>0.5?`, atrasado ${money(k.mora)}`:""}`)}</div></div>
        <div class="stat"><div class="k">Pagaste</div><div class="v num ok">${money(k.pagado+k.abonos)}</div><div class="s">${k.pagado+k.abonos>0.5?`a capital ${money(k.pagoCapital)}, intereses ${money(k.pagoInteres)}${k.pagoCargos>0.5?`, manejo ${money(k.pagoCargos)}`:""}`:"aún no pagas este mes"}</div></div>
        <div class="stat"><div class="k">Intereses este mes</div><div class="v num bad">${money(k.interes)}</div><div class="s">${(tasaMes(t.tasa,t.tipoTasa)*100).toFixed(2).replace(".",",")}% mensual</div></div>
        <div class="stat"><div class="k">Cupo disponible</div>${k.cupo>0?`<div class="v num ${k.cupo-k.deuda<0?"bad":""}">${money(k.cupo-k.deuda)}</div><div class="bar"><span class="${cls}" style="width:${usoPct}%"></span></div><div class="s">usas ${Math.round(uso*100)}% del cupo</div>`:`<div class="v num">—</div><div class="s">escribe el cupo en Datos de la tarjeta</div>`}</div>
        <div class="stat"><div class="k">Último uso</div><div class="v num">${k.ultimoUso===null?"—":monthShort(idxKey(k.ultimoUso))}</div><div class="s">${k.ultimoUso===null?"sin compras registradas":(k.mesesSinUso===0?"este mes":`hace ${k.mesesSinUso} mes${k.mesesSinUso===1?"":"es"}`)}</div></div>
        <div class="stat"><div class="k">Deuda total</div><div class="v num">${money(k.deuda)}</div><div class="s">incluye compras que aún no te cobran</div></div>
      </div>`)}
    </div>`,"Tarjeta guardada");
  }).join("");
  return `<section class="panel">
    <div class="listhead"><h2>Tarjetas y cupos</h2><b class="num doble">${money(sum(c.tc,x=>x.deuda))}</b></div>
    <p class="hint">Tarjetas de crédito y cupos que se liberan al pagar.</p>
    <div class="rows">${cards || vacio("balanza","No tienes tarjetas ni cupos.")}</div>
    <div class="acciones"><button class="btn" data-act="add" data-c="tarjetas">${ic("sumar")} Agregar tarjeta o cupo</button></div>
  </section>${resumenDeudas(c)}`;
}
const fechaCompleta = (p, dia) => !p ? "" : (p.length>=10 ? p.slice(0,10) : `${p}-${pad(Math.min(Math.max(1,+dia||1),daysIn(p)))}`);
const pctTxt = x => String(Math.round(x*100)/100).replace(".",",");
function notaCredito(cr,k){
  const it=k.item, out=[];
  if(!cr.primerPago) out.push(`<p class="alert warn" style="margin:12px 0 0">Falta la <b>fecha de la primera cuota</b>. Sin ella la app supone que empezaste a pagar este mes. La encuentras en tu contrato o en tu primer extracto.</p>`);
  if(it.inferida) out.push(`<p class="alert ok" style="margin:12px 0 0">Calculé la tasa con lo que pagas: <b>${pctTxt(it.eaUsada)}% E.A.</b> (${pctTxt(it.ie*100)}% mensual). Si tu extracto dice otra, escríbela arriba.</p>`);
  else if(it.eaSegunCuota && Math.abs(it.eaSegunCuota-it.eaUsada)>1) out.push(`<p class="alert warn" style="margin:12px 0 0">Ojo: con la cuota que escribiste, la tasa real sería de unos <b>${pctTxt(it.eaSegunCuota)}% E.A.</b>, no ${pctTxt(it.eaUsada)}%. Revisa si el seguro u otros cargos están incluidos en lo que pagas, o si la tasa es distinta.</p>`);
  if(it.nCalc) out.push(`<p class="alert ok" style="margin:12px 0 0">Con tu tasa y tu cuota, te faltan unas <b>${it.n} cuotas</b>: terminas en ${monthName(idxKey(it.fin))}.</p>`);
  if(k.cuotaNeta>0 && k.cargos>0) out.push(`<p class="subtle" style="margin:10px 0 0">Tu pago de ${money(k.cuotaNeta+k.cargos)} = capital e intereses ${money(k.cuotaNeta)}${+cr.seguro?` + seguro ${money(cr.seguro)}`:""}${+cr.otros?` + otros cargos ${money(cr.otros)}`:""}. Si tienes varios créditos con el mismo banco y el seguro se cobra en uno solo, escríbelo solo en ese.</p>`);
  return out.join("");
}
function vCreditos(m,c){
  const M=mIdx(m.mes);
  const list = S.perfil.creditos.map((cr,ix)=>{
    const k=c.cc[ix], it=k.item, kk=M-it.start;
    const n = kk<0?`Primera cuota en ${monthLabel(it.start)}`:(kk>=it.n?"Plan de cuotas terminado":`Cuota ${kk+1} de ${it.n}`);
    return fold("c:"+cr.id, sumRow(esc(cr.nombre||"Crédito sin nombre"), junto(esc(cr.tipo||"Crédito"), k.estadoDeuda==="noempieza"||(k.min<=0.5&&k.deuda>0.5&&(cr.primerPago||"").slice(0,7)>S.cur) ? `primera cuota ${money(+cr.cuotaReal||k.item.cuota(k.item.start))} el ${fechaCorta(cr.primerPago)}` : `cuota ${money(k.min)}${+cr.diaPago?` el ${+cr.diaPago}`:""}`), `${money(k.deuda)}<small>debes</small>`, estadoBadge(k)), `<div class="card">
      <div class="card-h">
        ${cr.nombre?"":`<input aria-label="Nombre del crédito" data-b="creditos|${cr.id}|nombre|text" value="" placeholder="Acreedor, ej: crédito celular">`}
        <button class="icon-btn" data-act="del" data-c="creditos" data-id="${cr.id}" aria-label="Borrar crédito">${ic("borrar")}</button>
      </div>
      <div class="row r-tar">
        ${mIn("creditos",cr.id,"cuotaReal",cr.cuotaReal||"","Pagas cada mes")}
      </div>
      <details class="mas"><summary>Datos del crédito <small>${cr.tasa!==""&&cr.tasa!=null?`tasa ${esc(String(cr.tasa).replace(".",","))}% ${cr.tipoTasa==="MV"?"M.V.":"E.A."}`:(+cr.cuotaReal>0?"tasa calculada con tu cuota":`<span class="warnc">tasa y cargos</span>`)}</small></summary>
      <div class="row r-tar">
        ${cr.nombre?tIn("creditos",cr.id,"nombre",cr.nombre,"Nombre"):""}
        ${nIn("creditos",cr.id,"diaPago",cr.diaPago,"Día de pago","Ej: 5")}
        ${sIn("creditos",cr.id,"tipo",opts(TIPOS_CUOTAS,cr.tipo),"Tipo")}
        ${mIn("creditos",cr.id,"valor",cr.valor,"Valor prestado")}
        ${nIn("creditos",cr.id,"cuotas",cr.cuotas,"Número de cuotas","12")}
        <label>Primera cuota<input type="date" data-b="creditos|${cr.id}|primerPago|text" value="${esc(fechaCompleta(cr.primerPago,cr.diaPago))}"></label>
        ${nIn("creditos",cr.id,"tasa",cr.tasa,"Tasa de interés %",(+cr.cuotaReal||0)>0?"Vacía: la calculo":"Ej: 26,5")}
        ${sIn("creditos",cr.id,"tipoTasa",`<option value="EA" ${cr.tipoTasa!=="MV"?"selected":""}>Efectiva anual (E.A.)</option><option value="MV" ${cr.tipoTasa==="MV"?"selected":""}>Mes vencido (M.V.)</option>`,"La tasa es")}
        ${sIn("creditos",cr.id,"sistema",SIS_OPTS(cr.sistema),"Cómo se cobran las cuotas")}
        ${mIn("creditos",cr.id,"seguro",cr.seguro||"","Seguro al mes")}
        ${mIn("creditos",cr.id,"otros",cr.otros||"","Otros cargos al mes (comisión, administración…)")}
        ${sIn("creditos",cr.id,"segIncl",`<option value="si" ${cr.segIncl?"selected":""}>Sí, ya están dentro de lo que pago</option><option value="no" ${!cr.segIncl?"selected":""}>No, se cobran aparte</option>`,"¿El seguro y los cargos están incluidos en lo que pagas?")}
        ${mIn("creditos",cr.id,"planExtra",cr.planExtra||"","Abono extra que planeas al mes")}
      </div>
      ${notaCredito(cr,k)}</details>
      <h3 class="sub-h">${cap(monthName(m.mes))} ${estadoBadge(k)} ${deudaBadge(k)}${k.vencido?` <span class="badge bad">Plazo vencido</span>`:""}</h3>
      <div class="stats">
        <div class="stat"><div class="k">Te toca pagar</div><div class="v num">${money(k.min)}</div><div class="s">${k.min<=0.5?(k.estadoDeuda==="noempieza"?"aún no empieza":"no debes nada"):n}</div></div>
        <div class="stat"><div class="k">Te falta pagar</div><div class="v num ${k.falta>0.5?"bad":"ok"}">${money(k.falta)}</div></div>
        <div class="stat"><div class="k">${M===mIdx(thisMonth())?"Debes hoy":"Deuda al cierre"}</div><div class="v num">${money(k.deuda)}</div></div>
        <div class="stat"><div class="k">Última cuota</div><div class="v num">${it.V>0?monthShort(idxKey(it.fin)):"—"}</div></div>
      </div>
      ${payBlock(cr.id,k,m)}
      ${nextMonths(k.minOf,M,evalBox(k,cr.nombre),`<div class="stats">
        <div class="stat"><div class="k">Pagaste</div><div class="v num ok">${money(k.pagado+k.abonos)}</div><div class="s">${k.abonoExtra>0.5?`incluye ${money(k.abonoExtra)} de más`:"pago del mes"}</div></div>
        <div class="stat"><div class="k">Abonaste a capital</div><div class="v num ok">${money(k.pagoCapital)}</div><div class="s">${k.pagado+k.abonos>0.5?`intereses ${money(k.pagoInteres)}${k.pagoCargos>0.5?`, seguro y cargos ${money(k.pagoCargos)}`:""}`:"cuando pagues, verás cuánto bajó tu deuda"}</div></div>
        <div class="stat"><div class="k">Intereses</div><div class="v num bad">${money(k.interes)}</div><div class="s">este mes; ${money(k.cuotaNeta>0&&it.n>1?Math.max(0,k.cuotaNeta*it.n-it.V):it.interesTotal())} en todo el crédito</div></div>
        <div class="stat"><div class="k">Capital abonado</div><div class="v num ok">${money(k.capitalTotal||0)}</div><div class="s">desde ${monthName(S.perfil.inicio)}</div></div>
        <div class="stat"><div class="k">Cuotas que faltan</div><div class="v num">${it.V>0?Math.max(0,it.fin-M):"—"}</div><div class="s">${it.V>0?`la última en ${monthName(idxKey(it.fin))}`:""}</div></div>
      </div>`)}
    </div>`,"Crédito guardado");
  }).join("");
  return `<section class="panel">
    <div class="listhead"><h2>Créditos</h2><b class="num doble">${money(sum(c.cc,x=>x.deuda))}</b></div>
    <p class="hint">Préstamos de banco o almacén que pagas en cuotas fijas.</p>
    <div class="rows">${list || vacio("balanza","No tienes créditos. Así se mantiene la balanza.")}</div>
    <div class="acciones"><button class="btn" data-act="add" data-c="creditos">${ic("sumar")} Agregar crédito</button><button class="btn ghost" data-act="leerPDF">${ic("restaurar")} Desde el PDF</button></div>
  </section>${resumenDeudas(c)}`;
}
const fmtF = t => { const d=new Date(t); return `${d.getUTCDate()} de ${MESES[d.getUTCMonth()]} de ${d.getUTCFullYear()}`; };
const mesesEntre = (t1,t2) => { const a=new Date(t1), b=new Date(t2); return (b.getUTCFullYear()-a.getUTCFullYear())*12+b.getUTCMonth()-a.getUTCMonth()-(b.getUTCDate()<a.getUTCDate()?1:0); };
function sparkline(vals,target,marker){
  const W=300,H=90,p=4, max=Math.max(target||0,...vals,1), n=vals.length-1||1;
  const x=i=>p+(W-2*p)*i/n, y=v=>H-p-(H-2*p)*v/max;
  const pts=vals.map((v,i)=>`${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Proyección">
    ${target?`<line x1="${p}" x2="${W-p}" y1="${y(target).toFixed(1)}" y2="${y(target).toFixed(1)}" class="tgt"/>`:""}
    ${marker!=null&&marker<=n?`<line x1="${x(marker).toFixed(1)}" x2="${x(marker).toFixed(1)}" y1="${p}" y2="${H-p}" class="mk"/>`:""}
    <polyline points="${pts}" class="ln"/></svg>`;
}
function vAhorros(m,c){
  const fc=fcOf(m.mes), hoyLbl = m.mes===thisMonth()?"hoy":`al cierre de ${monthName(m.mes)}`;
  let totIng=0, totNeto=0, tot12=0;
  const cards=S.perfil.ahorros.map(a=>{
    const e=ahorroEn(a,fc), pr=proyectarAhorro(a,fc,12), cdt=a.tipo==="CDT";
    if(e){ totIng+=e.ingresado; totNeto+=e.neto; tot12+= pr.length?pr[11].neto:e.neto; }
    const meses = a.apertura? mesesEntre(toDate(a.apertura),fc):null;
    const movs=[...a.movs].sort((x,y)=>(y.fecha||"").localeCompare(x.fecha||""));
    const metaOpts = `<option value="">Ninguna</option>`+S.perfil.metas.map(mt=>`<option value="${mt.id}" ${a.meta===mt.id?"selected":""}>${esc(mt.nombre||"Meta sin nombre")}</option>`).join("");
    return fold("a:"+a.id, sumRow(esc(a.nombre||"Ahorro sin nombre"), junto(esc(a.tipo||""), a.entidad?esc(a.entidad):"", cdt&&e&&e.venc?`vence ${fmtF(e.venc)}`:""), `${money(e?e.neto:0)}<small>tienes</small>`), `<div class="card">
      <div class="card-h">${a.nombre?"":`<input aria-label="Nombre del ahorro" data-b="ahorros|${a.id}|nombre|text" value="" placeholder="Nombre, ej: Cajita viaje">`}
        <button class="icon-btn" data-act="del" data-c="ahorros" data-id="${a.id}" aria-label="Borrar ahorro">${ic("borrar")}</button></div>
      ${e&&e.abierto?`<div class="stats">
        <div class="stat"><div class="k">Tienes ${hoyLbl}</div><div class="v num ok">${money(e.neto)}</div></div>
        <div class="stat"><div class="k">Has ganado</div><div class="v num ok">${money(e.ganancia-e.retencion)}</div></div>
        ${cdt&&e.venc?`<div class="stat"><div class="k">${e.vencido?"Venció":"Vence"}</div><div class="v num">${fmtF(e.venc)}</div><div class="s">${e.vencido?"renuévalo o retíralo":`recibirás ${money(e.alVencer.neto)}`}</div></div>`
          :`<div class="stat"><div class="k">En 12 meses</div><div class="v num">${money(pr.length?pr[11].neto:0)}</div></div>`}
      </div>`
      :`<p class="subtle">${a.apertura?`Se abre el ${fmtF(toDate(a.apertura))}.`:"Escribe la fecha de apertura para calcular."}</p>`}
      ${cdt?"":`<details class="mas"><summary>Meter o sacar plata <small>${movs.length?`${movs.length} movimientos`:""}</small></summary><div class="payform">
        <label>Valor<input inputmode="numeric" id="am-${a.id}-valor" value="${numTxt((+a.aporte||0))}"></label>
        <label>Tipo<select id="am-${a.id}-tipo"><option value="aporte">Aporte (meto plata)</option><option value="retiro">Retiro (saco plata)</option></select></label>
        <label>Fecha<input type="date" id="am-${a.id}-fecha" value="${todayISO()}"></label>
        <button class="btn primary" data-act="addAmov" data-id="${a.id}">Registrar</button></div>
        ${movs.length?`<div class="chips">${movs.slice(0,12).map(x=>`<span class="chip">${esc(x.fecha.slice(8,10))}/${esc(x.fecha.slice(5,7))}/${esc(x.fecha.slice(2,4))}, ${x.tipo==="retiro"?"−":"+"}${money(x.valor)} <button class="icon-btn" data-act="del" data-c="amov" data-id="${a.id}:${x.id}" aria-label="Borrar ${x.tipo} del ${esc(x.fecha.slice(8,10))}/${esc(x.fecha.slice(5,7))}">${ic("cerrar")}</button></span>`).join("")}${movs.length>12?`<span class="subtle">y ${movs.length-12} más</span>`:""}</div>`:""}</details>`}
      ${e&&e.abierto?`<details class="mas detalle"><summary>Ver todo el detalle <small>lo que has metido y la proyección</small></summary>
        <div class="stats">
          <div class="stat"><div class="k">Has metido</div><div class="v num">${money(e.ingresado)}</div><div class="s">${e.useReal?`saldo real del ${fmtF(toDate(a.fechaReal))} y movimientos`:(meses!==null?`desde ${fmtF(toDate(a.apertura))}${meses>0?` (${meses} mes${meses===1?"":"es"})`:""}`:"")}</div></div>
          <div class="stat"><div class="k">Has ganado</div><div class="v num ok">${money(e.ganancia-e.retencion)}</div><div class="s">${e.retencion>0.5?`después de ${money(e.retencion)} de retención`:"en rendimientos"}</div></div>
          <div class="stat"><div class="k">Tasa</div><div class="v num">${(+a.tasa||0).toString().replace(".",",")}% E.A.</div><div class="s">${(+a.aporte||0)>0&&!cdt?`aportas ${money(a.aporte)} al mes`:"sin aportes planeados"}</div></div>
        </div>
        <p class="subtle" style="margin:12px 0 4px">Proyección${cdt?" (el CDT deja de crecer al vencer)":""}:</p>
        <div class="nmrow">${[3,6,9,12].map(q=>`<div class="nm"><span>En ${q} meses</span><b class="num">${money(pr[q-1].neto)}</b></div>`).join("")}<div class="nm"><span>Ganarías</span><b class="num">${money(pr[11].neto-pr[11].ingresado)}</b></div></div>
      </details>`:""}
      <details class="mas"><summary>Datos de la cuenta <small>${junto((+a.tasa||0)?`${String(a.tasa).replace(".",",")}% E.A.`:"", (+a.aporte||0)?`aporte ${money(a.aporte)}`:"")}</small></summary>
      <div class="row r-tar">
        ${a.nombre?tIn("ahorros",a.id,"nombre",a.nombre,"Nombre"):""}
        ${sIn("ahorros",a.id,"tipo",opts(TIPOS_AHORRO,a.tipo),"Tipo")}
        ${tIn("ahorros",a.id,"entidad",a.entidad,"Banco o app","Ej: Nu, Nequi")}
        <label>Fecha de apertura<input type="date" data-b="ahorros|${a.id}|apertura|text" value="${esc(a.apertura||"")}"></label>
        ${mIn("ahorros",a.id,"inicial",a.inicial,cdt?"Valor del CDT":"Con cuánto la abriste")}
        ${nIn("ahorros",a.id,"tasa",a.tasa,"Rendimiento E.A. %","0")}
        ${cdt?nIn("ahorros",a.id,"plazo",a.plazo,"Plazo en meses","6"):mIn("ahorros",a.id,"aporte",a.aporte||"","Aporte al mes")}
        ${nIn("ahorros",a.id,"retencion",a.retencion||"","Retención %",cdt?"4":"0")}
        ${sIn("ahorros",a.id,"meta",metaOpts,"Es para la meta")}
        ${mIn("ahorros",a.id,"saldoReal",a.saldoReal||"","Saldo según tu banco")}
        <label>Fecha de ese saldo<input type="date" data-b="ahorros|${a.id}|fechaReal|text" value="${esc(a.fechaReal||"")}"></label>
      </div>
      <p class="subtle">Si escribes el saldo de tu banco, la app parte de ahí.</p></details>
    </div>`,"Ahorro guardado");
  }).join("");
  return `<section class="panel">
    <div class="listhead"><h2>Ahorros</h2><b class="num doble c-ahorro">${money(totNeto)}</b></div>
    ${S.perfil.ahorros.length?`<p class="hint">Has ganado <b class="num c-ingreso">${money(totNeto-totIng)}</b>. En 12 meses tendrías <b class="num">${money(tot12)}</b>.</p>`:`<p class="hint">Cuentas, cajitas, CDT o fondos.</p>`}
    <div class="rows">${cards||vacio("anfora","Agrega una cuenta, cajita o CDT y mira cuánto crece.")}</div>
    <div class="acciones"><button class="btn" data-act="add" data-c="ahorros">${ic("sumar")} Agregar ahorro</button></div>
  </section>`;
}
const META_AYUDA = {"Carro o moto":"Si lo vas a financiar, pon en % la cuota inicial que te piden (suele ser 20% a 30%). Si lo pagas de contado, deja 100%.",
  "Cuota inicial de vivienda":"En Colombia la cuota inicial suele ser el 30% del valor de la vivienda (20% en vivienda de interés social). Sumar gastos de escrituración (unos 3%) es buena idea.",
  "Fondo de emergencia":"Lo recomendable es tener de 3 a 6 meses de tus gastos fijos guardados en una cuenta que puedas sacar rápido.",
  "Viaje":"","Estudio":"","Otro":""};
// ---------- Fondo de emergencia ----------
const gastoMensual = c => Math.max(0, c.gasTotal+c.tarComp+c.creComp+c.prestComp+Math.max(c.proyGasto||0, c.gastado||0));
// Suscripciones y cobros que se repiten, detectados en tus movimientos
function sugerenciasFijo(){ try{ return detectarRecurrentes(S.months, thisMonth(), S.perfil.noFijos||[]); }catch(e){ console.error(e); return []; } }
function sugerenciaFijo(m){
  if(m.mes!==thisMonth()) return "";
  const d=sugerenciasFijo()[0]; if(!d) return "";
  return `<div class="lb-card sug-fijo">${libra(40,"pensando")}<div><b>¿Pagas ${esc(d.nombre)} cada mes?</b>
    <p>Lo vi ${d.meses} meses, unos <b class="num">${money(d.monto)}</b> cerca del día ${d.dia}. Si lo vuelvo fijo, te aviso antes del cobro.</p>
    <div class="acciones"><button class="btn small primary" data-act="fijoSi" data-k="${esc(d.clave)}">Volverlo fijo</button><button class="btn small ghost" data-act="fijoNo" data-k="${esc(d.clave)}">No es fijo</button></div></div></div>`;
}
function volverFijo(clave){
  const d=sugerenciasFijo().find(x=>x.clave===clave); if(!d) return null;
  const k=thisMonth(), m=S.months[k]; if(!m) return null;
  const id=uid(); m.gastos.push({id,nombre:d.nombre,monto:d.monto,frec:"mensual",cat:d.cat,tipo:"fijo",medio:"efectivo",dia:d.dia});
  // lo que ya anotaste este mes cuenta como el pago de ese fijo (no se cuenta dos veces)
  const ya=m.movs.filter(x=>x.tipo!=="ingreso" && x.desc && claveDe(x.desc)===clave);
  if(ya.length){ if(!m.pagados) m.pagados={}; m.pagados[id]={fecha:ya[0].fecha,valor:sum(ya,x=>+x.monto||0)}; m.movs=m.movs.filter(x=>!ya.includes(x)); }
  save(k); return d;
}
function fondoCard(c){
  if(S.perfil.metas.some(x=>x.tipo==="Fondo de emergencia")) return "";
  const c0=calc(S.months[thisMonth()]||M()), g=gastoMensual(c0), v=Math.round(g*3/10000)*10000;
  return `<div class="lb-card">${libra(44,"pensando")}<div><b>Fondo de emergencia</b>
    <p>${v?`Te recomiendo guardar 3 meses de tus gastos: <b>${money(v)}</b>. Te cubre si pierdes el trabajo o tienes una urgencia.`:"Cuando anotes tus gastos fijos, te digo cuánto guardar para una urgencia."}</p>
    ${v?`<button class="btn small primary" data-act="crearFondo">Crear mi fondo</button>`:""}</div></div>`;
}
function vMetas(m,c){
  const fc=fcOf(thisMonth());
  const list=S.perfil.metas.map(mt=>{
    const e=metaEstado(mt,S.perfil.ahorros,fc);
    const fechaEst = e.mesesEstim!==null? monthName(idxKey(mIdx(thisMonth())+e.mesesEstim)) : null;
    const msg = {cumplida:["ok","¡Meta cumplida!"],sinvalor:["","Escribe cuánto cuesta lo que quieres."],sincuentas:["warn","Asigna una o más cuentas de ahorro a esta meta (abajo) para medir tu avance."],
      sinaporte:["warn","Con lo que aportas hoy no llegas: define un aporte mensual en las cuentas de esta meta."],
      sinfecha:["",`A este ritmo llegas en ${fechaEst}. Pon una fecha para saber si vas a tiempo.`],
      atiempo:["ok",`Vas a tiempo: a este ritmo llegas en ${fechaEst}.`],
      atrasada:["bad",`A este ritmo llegas en ${fechaEst||"más de 50 años"}, después de tu fecha. Para llegar a tiempo necesitas aportar ${money(e.necesario)} al mes.`]}[e.estado];
    const ayuda=META_AYUDA[mt.tipo]||"";
    return fold("m:"+mt.id, sumRow(esc(mt.nombre||"Meta sin nombre"), e.objetivo>0?junto(`${money(e.ahorrado)} de ${money(e.objetivo)}`, e.estado==="atiempo"?"a tiempo":e.estado==="atrasada"?"atrasada":""):"falta escribir cuánto cuesta", `${Math.round(e.progreso*100)}%<small>avance</small>`), `<div class="card">
      <div class="card-h">${mt.nombre?"":`<input aria-label="Nombre de la meta" data-b="metas|${mt.id}|nombre|text" value="" placeholder="Ej: Comprar carro">`}
        <button class="icon-btn" data-act="del" data-c="metas" data-id="${mt.id}" aria-label="Borrar meta">${ic("borrar")}</button></div>
      <div class="row r-tar">
        ${mIn("metas",mt.id,"valor",mt.valor,mt.tipo==="Cuota inicial de vivienda"?"Valor de la vivienda":(mt.tipo==="Carro o moto"?"Precio del vehículo":"Cuánto necesitas"))}
        <label>¿Para cuándo?<input type="month" data-b="metas|${mt.id}|fecha|text" value="${esc(mt.fecha||"")}"></label>
      </div>
      <details class="mas"><summary>Más detalles</summary><div class="row r-tar">
        ${mt.nombre?tIn("metas",mt.id,"nombre",mt.nombre,"Nombre"):""}
        ${sIn("metas",mt.id,"tipo",opts(TIPOS_META,mt.tipo),"Tipo")}
        ${nIn("metas",mt.id,"porcentaje",mt.porcentaje,"% que necesitas ahorrar","100")}
        ${mIn("metas",mt.id,"extra",mt.extra||"","Ya tienes guardado por fuera")}
      </div>
      ${ayuda?`<p class="subtle" style="margin-top:8px">${ayuda}</p>${mt.tipo==="Fondo de emergencia"?`<div class="acciones"><button class="btn small" data-act="sugerirEmergencia" data-id="${mt.id}">Calcular con mis gastos</button></div>`:""}`:""}
      </details>
      ${e.objetivo<=0?`<p class="subtle" style="margin-top:12px">Escribe cuánto cuesta para ver tu avance.</p>`:`<div class="goal">
        <div class="goal-top"><span class="num goal-pct">${Math.round(e.progreso*100)}%</span><span class="subtle">${money(e.ahorrado)} de ${money(e.objetivo)}</span></div>
        <div class="bar big"><span class="${e.estado==="atrasada"?"warn":""}" style="width:${(e.progreso*100).toFixed(1)}%"></span></div>
      </div>
      <div class="stats">
        <div class="stat"><div class="k">Te falta</div><div class="v num">${money(e.falta)}</div></div>
        <div class="stat"><div class="k">Necesitas al mes</div><div class="v num">${e.necesario!==null?money(e.necesario):"—"}</div><div class="s">${e.mesesRest!==null?`para llegar en ${e.mesesRest} mes${e.mesesRest===1?"":"es"}`:"pon una fecha"}</div></div>
        ${mt.tipo==="Fondo de emergencia"&&gastoMensual(c)>0?`<div class="stat"><div class="k">Te cubre</div><div class="v num">${(e.ahorrado/gastoMensual(c)).toFixed(1).replace(".",",")} meses</div><div class="s">de tus gastos</div></div>`:""}
      </div>
      ${msg?`<p class="alerta ${msg[0]}">${ic(msg[0]==="ok"?"check":"alerta")}<span>${msg[1]}</span></p>`:""}
`}
      <details class="mas detalle"><summary>Ver todo el detalle <small>ritmo, proyección y cuentas</small></summary>
      ${e.objetivo>0?`<div class="stats">
        <div class="stat"><div class="k">Aportas al mes</div><div class="v num">${money(e.aporte)}</div><div class="s">${e.ea>0?`rinde ${(e.ea*100).toFixed(1).replace(".",",")}% E.A.`:"sin rendimientos"}</div></div>
        <div class="stat"><div class="k">Llegas en</div><div class="v num">${e.falta<=0.5?"¡Ya!":(fechaEst?monthShort(idxKey(mIdx(thisMonth())+e.mesesEstim)):"—")}</div><div class="s">a tu ritmo actual</div></div>
      </div>`:""}
      ${e.objetivo>0?`<p class="subtle" style="margin-top:10px">La línea punteada es la meta${e.mesesRest!==null?"; la vertical, tu fecha":""}.</p>${sparkline(e.serie,e.objetivo,e.mesesRest)}`:""}<p class="subtle" style="margin:12px 0 4px">Cuentas que suman para esta meta:</p><div class="chips">${S.perfil.ahorros.length?S.perfil.ahorros.map(a=>{ const on=a.meta===mt.id; const ea=ahorroEn(a,fc); return `<button class="chip ${on?"on":""}" data-act="assign" data-meta="${mt.id}" data-acc="${a.id}" aria-pressed="${on}">${on?ic("check"):""} ${esc(a.nombre||a.tipo)}, ${money(ea?ea.neto:0)}</button>`; }).join(""):`<span class="subtle">Primero crea tus cuentas en Ahorros.</span>`}</div></details>
    </div>`,"Meta guardada");
  }).join("");
  return `<section class="panel">
    <div class="listhead"><h2>Metas</h2></div>
    <p class="hint">Para qué ahorras: cuánto cuesta y para cuándo.</p>
    ${fondoCard(c)}
    <div class="rows">${list||vacio("miliario","Un carro, una casa, un viaje. Ponle precio y fecha, y mide el camino.")}</div>
    <div class="acciones"><button class="btn" data-act="add" data-c="metas">${ic("sumar")} Agregar meta</button></div>
  </section>`;
}
function hormigaResumen(m,c){
  if(c.hormiga<=0) return "";
  const list = m.movs.filter(x=>x.tipo==="hormiga"&&(x.fecha||"").slice(0,7)===m.mes);
  const dias = c.estado==="pasado" ? c.dim : Math.max(1,c.trans), anual = c.hormiga/dias*365;
  const porCat = {}; list.forEach(x=>{ porCat[x.cat]=(porCat[x.cat]||0)+(+x.monto||0); });
  const cats = Object.entries(porCat).sort((a,b)=>b[1]-a[1]), maxC = cats.length?cats[0][1]:1;
  return `<details class="plegable" ${S.hOpen?"open":""}><summary>Gastos hormiga <span class="total num">${money(c.hormiga)}</span></summary>
    <p class="hint">A este ritmo son <b class="num c-gasto">${money(anual)}</b> al año. Bajándolos a la mitad ahorras ${money(anual/2)}.</p>
    ${cats.length?`<div class="cbars">${cats.map(([k,v])=>`<div class="cbar"><div class="cbar-h"><span>${icCat(k)} ${esc(k)}</span><span class="num">${money(v)}</span></div>${barra(v/maxC,"aho")}</div>`).join("")}</div>`:""}
  </details>`;
}
// ---------- Resumen del mes ----------
function filasGasto(m,c){
  const k=m.mes, filas={};
  m.gastos.forEach(g=>{ const v=(+g.monto||0)*factor(g.frec,k); if(v>0) filas[g.cat||"Otros"]=(filas[g.cat||"Otros"]||0)+v; });
  Object.entries(gastoPorCategoria(m)).forEach(([cat,v])=>{ filas[cat]=(filas[cat]||0)+v; });
  const deudas=c.tarComp+c.creComp+c.prestComp; if(deudas>0.5) filas["Pagos de deudas"]=deudas;
  return Object.entries(filas).sort((a,b)=>b[1]-a[1]);
}
function mesAnterior(k){ const ks=Object.keys(S.months).sort(), i=ks.indexOf(k); return i>0?ks[i-1]:null; }
function fraseResumen(m,c,pm,pc){
  const sale=egresosDe(c).total, sobra=c.ingresos-sale-c.aportes;
  if(c.ingresos<=0.5 && sale<=0.5) return "Este mes aún no tiene ingresos ni gastos.";
  if(pm && pc){
    const a=Object.fromEntries(filasGasto(m,c)), b=Object.fromEntries(filasGasto(pm,pc));
    const cambios=[...new Set([...Object.keys(a),...Object.keys(b)])].map(n=>[n,(a[n]||0)-(b[n]||0)]).filter(x=>Math.abs(x[1])>=1000).sort((x,y)=>Math.abs(y[1])-Math.abs(x[1]));
    if(cambios.length){ const [n,d]=cambios[0]; return `${d>0?"Gastaste":"Gastaste"} <b>${money(Math.abs(d))} ${d>0?"más":"menos"}</b> en ${esc(n.toLowerCase())} que en ${MESES[+pm.mes.slice(5)-1]}.`; }
  }
  return sobra>=0 ? `Te sobraron <b>${money(sobra)}</b> después de pagar y gastar.` : `Saliste <b>${money(-sobra)}</b> más de lo que entró.`;
}
// ---------- Pita, la calculadora ----------
const PITA_HERR=[["alcanza","¿Me alcanza?"],["cuotas","Comprar a cuotas"],["dividir","Dividir una cuenta"],["ahorro","Ahorrar para algo"],["calc","Calculadora"]];
const PITA_DICE={alcanza:"Dime cuánto cuesta y te digo si te alcanza hoy.",cuotas:"Te digo cuánto pagarías de verdad comprando a cuotas.",dividir:"Repartamos la cuenta, con propina si quieres.",ahorro:"Dime la meta y te digo cuánto guardar cada mes.",calc:"Haz cualquier cuenta. El punto separa los miles."};
function dlgPita(d){
  const h=d.h||"alcanza";
  const sel=`<label class="pita-sel">Qué quieres calcular<select id="pitaHerr">${PITA_HERR.map(([v,l])=>`<option value="${v}" ${v===h?"selected":""}>${l}</option>`).join("")}</select></label>`;
  const f = {
    alcanza:`<label>¿Cuánto cuesta?<input id="pi-a" inputmode="numeric" placeholder="Ej: 85.000" value="${esc(d.a||"")}"></label>`,
    cuotas:`<div class="row"><label>Valor de la compra<input id="pi-a" inputmode="numeric" placeholder="Ej: 1.200.000" value="${esc(d.a||"")}"></label><label>Cuotas<input id="pi-b" inputmode="numeric" placeholder="12" value="${esc(d.b||"")}"></label></div><label>Tasa (mensual o anual)<input id="pi-c" inputmode="decimal" placeholder="Ej: 2,1 o 28" value="${esc(d.c||"")}"></label>`,
    dividir:`<div class="row"><label>Total de la cuenta<input id="pi-a" inputmode="numeric" placeholder="Ej: 180.000" value="${esc(d.a||"")}"></label><label>Personas<input id="pi-b" inputmode="numeric" placeholder="3" value="${esc(d.b||"")}"></label></div><label>Propina %<input id="pi-c" inputmode="decimal" placeholder="10" value="${esc(d.c||"")}"></label>`,
    ahorro:`<div class="row"><label>¿Cuánto cuesta?<input id="pi-a" inputmode="numeric" placeholder="Ej: 2.500.000" value="${esc(d.a||"")}"></label><label>¿En cuántos meses?<input id="pi-b" inputmode="numeric" placeholder="6" value="${esc(d.b||"")}"></label></div>`,
    calc:`<div class="pita-calc"><output id="pi-pant" class="pita-pant">${esc(d.expr||"0")}</output><div class="pita-teclas">${["7","8","9","÷","4","5","6","×","1","2","3","−","0",".","%","+","(",")","⌫","="].map(k=>`<button class="pk ${"÷×−+=".includes(k)?"op":""}" data-act="pitaK" data-v="${k}">${k}</button>`).join("")}</div></div>`,
  }[h];
  return `<div class="pita-top">${pita(72,"feliz","vivo")}<div><b class="lb-nom">Soy Pita</b><p class="subtle">${PITA_DICE[h]}</p></div></div>
    ${sel}<div class="pita-f">${f}</div><div id="pitaRes" class="pita-res" aria-live="polite">${pitaResultado(d)}</div>`;
}
function pitaResultado(d){
  const h=d.h||"alcanza", A=parseMoney(d.a), B=Math.round(parseNum(d.b)), C=parseTasa(d.c);
  const k=thisMonth(), mm=S.months[k]; const cc=mm?calc(mm):null;
  if(h==="alcanza"){ if(!A) return ""; if(!cc) return "";
    const r=meAlcanza(A,{hoy:cc.quedaHoy, queda:cc.libre-cc.gastado, dias:cc.rest});
    const txt = r.nivel==="ok" ? `Sí te alcanza hoy. Te quedarían <b>${money(r.resto)}</b> para el resto del día.`
      : r.nivel==="ajusta" ? `Hoy no, pero el mes sí aguanta: después tendrías <b>${money(r.porDia)}</b> por día hasta fin de mes.`
      : `No te alcanza este mes: te faltarían <b>${money(r.falta)}</b>. ¿Puedes esperar o ahorrarlo?`;
    return `<div class="pita-v ${r.nivel}">${pita(34,r.nivel==="no"?"pensando":"fiesta")}<p>${txt}</p></div>${r.nivel!=="no"?`<button class="btn small primary" data-act="pitaAnotar">${ic("sumar")} Anotar este gasto</button>`:""}`; }
  if(h==="cuotas"){ if(!A||!B) return ""; const tm = !C ? 0 : (C>6 ? mvDeEa(C) : C/100); const r=cuotaFija(A,B,tm); if(!r) return "";
    return `<div class="pita-v ${r.intereses>A*0.15?"ajusta":"ok"}">${pita(34,"pensando")}<p>Pagarías <b>${money(r.cuota)}</b> al mes. En total <b>${money(r.total)}</b>: <b>${money(r.intereses)}</b> son intereses${C?` (tomé ${(tm*100).toFixed(2).replace(".",",")} % mensual)`:""}.</p></div>`; }
  if(h==="dividir"){ const r=dividir(A,B||1,C||0); if(!r) return "";
    return `<div class="pita-v ok">${pita(34,"fiesta")}<p>Cada persona pone <b>${money(r.cadaRedondo)}</b>${C?`, con la propina incluida (total ${money(r.conPropina)})`:""}.</p></div>`; }
  if(h==="ahorro"){ const r=planAhorro(A,{meses:B}); if(!r) return "";
    return `<div class="pita-v ok">${pita(34,"fiesta")}<p>Guarda <b>${money(r.porMes)}</b> cada mes durante ${r.meses} mes${r.meses===1?"":"es"}.</p></div><button class="btn small" data-act="pitaMeta">${ic("sumar")} Crear la meta</button>`; }
  if(h==="calc"){ const v=calcular(d.expr||""); return v==null||!(d.expr||"").length ? "" : `<div class="pita-v ok"><p>= <b>${money(v)}</b></p></div><button class="btn small" data-act="pitaAnotar">Usar en Anotar</button>`; }
  return "";
}
function pitaLeer(){ const d=S.dlg; if(!d||d.kind!=="pita") return; ["a","b","c"].forEach(x=>{ const i=$("#pi-"+x); if(i) d[x]=i.value; }); const r=$("#pitaRes"); if(r) r.innerHTML=pitaResultado(d); }
document.addEventListener("input", e=>{ if(e.target && /^pi-[abc]$/.test(e.target.id)) pitaLeer(); });
// ---------- Compartir el libro ----------
const ALFA="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";   // sin letras que se confunden (O/0, I/1)
function nuevoCodigo(){ const a=new Uint32Array(10); crypto.getRandomValues(a); return [...a].map(x=>ALFA[x%ALFA.length]).join(""); }
const codigoBonito = c => c.slice(0,5)+"-"+c.slice(5);
async function cargarCompartir(){
  const d=S.dlg; if(!d||d.kind!=="compartir") return;
  try{
    const mis=await getDocs(collection(db,"users",S.user.uid,"libros")); d.libros=[]; mis.forEach(x=>d.libros.push({uid:x.id, ...(x.data()||{})}));
    if(!enLibroAjeno()){ const ms=await getDocs(collection(db,"users",S.user.uid,"miembros")); d.miembros=[]; ms.forEach(x=>d.miembros.push({uid:x.id, ...(x.data()||{})})); }
    d.cargado=true;
  }catch(e){ console.error(e); d.cargado=true; d.error=true; }
  if(S.dlg===d) renderModal();
}
function dlgCompartir(d){
  if(!d.cargado){ setTimeout(cargarCompartir,0); return `<div class="fac-lee">${libra(56,"pensando")}<p class="subtle">Un momento…</p></div>`; }
  if(d.error) return `<p class="alerta bad">${ic("alerta")}<span>No pude abrir lo de compartir. Revisa tu conexión e inténtalo otra vez.</span></p>`;
  const libros=d.libros||[];
  const cambiar = libros.length ? `<h3 class="cmp-h">Libros que puedes abrir</h3><div class="cmp-libros">
      <button class="cmp-libro ${!enLibroAjeno()?"on":""}" data-act="libroAbrir" data-v="${S.user.uid}">${ic("cuentas")}<span><b>Mi libro</b><small>Tus cuentas</small></span>${!enLibroAjeno()?`<em>Abierto</em>`:""}</button>
      ${libros.map(l=>`<button class="cmp-libro ${S.libro===l.uid?"on":""}" data-act="libroAbrir" data-v="${esc(l.uid)}">${ic("personas")}<span><b>Libro de ${esc(l.nombre||"otra persona")}</b><small>Te uniste el ${fechaCorta(l.desde||todayISO())}</small></span>${S.libro===l.uid?`<em>Abierto</em>`:""}</button>`).join("")}</div>` : "";
  if(enLibroAjeno()) return `<p class="hint">Estás viendo y anotando en el libro de <b>${esc(S.libroNombre||"otra persona")}</b>. Lo que cambies, lo ve esa persona.</p>${cambiar}
    <button class="btn ghost peligro-t" data-act="libroSalir">${ic("salir")} ${d.confirmarSalir?"Toca otra vez para salir de este libro":"Salir de este libro"}</button>`;
  const miembros=d.miembros||[];
  const inv = d.codigo ? `<div class="cmp-codigo"><p class="subtle">Pásale este código. Sirve una sola vez y vence en 24 horas.</p>
      <p class="cmp-num" aria-label="Código ${d.codigo.split("").join(" ")}">${codigoBonito(d.codigo)}</p>
      <div class="acciones"><button class="btn primary" data-act="codigoCopiar">${ic("copia")} Copiar</button><a class="btn ghost" href="https://wa.me/?text=${encodeURIComponent(`Te invito a mi presupuesto en Pecuniae Ratio. Abre la app, ve a Ajustes, Compartir, y escribe el código ${codigoBonito(d.codigo)} (vence en 24 horas). https://jhonjeff07.github.io/pecuniae-ratio/`)}" target="_blank" rel="noopener">Enviar por WhatsApp</a></div></div>`
    : `<button class="btn primary" data-act="codigoCrear">${ic("sumar")} Invitar con un código</button>`;
  return `<p class="hint">Invita a tu pareja o a tu familia: verán y anotarán en tu mismo libro, cada uno desde su celular con su cuenta de Google. Tu clave de la app no se comparte.</p>
    ${inv}
    ${miembros.length?`<h3 class="cmp-h">Personas en tu libro</h3><div class="cmp-mb">${miembros.map(m=>`<div class="cmp-m">${ic("personas")}<span><b>${esc(m.nombre||"Sin nombre")}</b><small>${esc(m.correo||"")}</small></span>
      <button class="btn small ghost" data-act="miembroQuitar" data-v="${esc(m.uid)}">${d.quitar===m.uid?"Toca otra vez":"Quitar"}</button></div>`).join("")}</div>`:""}
    <h3 class="cmp-h">¿Te invitaron?</h3>
    <div class="cmp-unir"><input id="cmpCodigo" autocomplete="off" autocapitalize="characters" maxlength="12" placeholder="ABCDE-FGH23" aria-label="Código de invitación"><button class="btn" data-act="codigoUnir">Unirme</button></div>
    ${cambiar}`;
}
async function abrirLibro(uid, nombre){
  S.libro=uid; S.libroNombre=nombre||""; try{ if(uid===S.user.uid) localStorage.removeItem(LIBRO_KEY()); else localStorage.setItem(LIBRO_KEY(),uid); }catch(_){}
  flushAll(); desuscribir.forEach(f=>{ try{ f(); }catch(_){} }); desuscribir=[];
  S.dlg=null; renderModal(); $("#app").innerHTML=LOADER;
  try{ await loadMonths(); }catch(e){ console.error(e); if(uid!==S.user.uid){ toast("No tienes acceso a ese libro."); return abrirLibro(S.user.uid); } }
  if(!Object.keys(S.months).length){ const k=thisMonth(); S.months[k]=blankMonth(k); if(!enLibroAjeno()) save(k); }
  if(!S.perfil){ S.perfil=blankPerfil(); if(!enLibroAjeno()) savePerfil(); }
  if(!S.months[thisMonth()] && Object.keys(S.months).sort().pop() < thisMonth()) newMonth(true);
  S.cur = S.months[thisMonth()] ? thisMonth() : Object.keys(S.months).sort().pop();
  S.tab="hoy"; S.open=new Set(); escucharLibro(); renderShell(); render();
  toast(enLibroAjeno()?`Abriste el libro de ${S.libroNombre||"otra persona"}.`:"Abriste tu libro.");
}
async function accionCompartir(act,b){
  const d=S.dlg;
  if(act==="compartir"){ S.help=null; S.dlg={kind:"compartir"}; renderModal(); return true; }
  if(act==="codigoCrear"){ const c=nuevoCodigo();
    try{ await setDoc(doc(db,"invitaciones",c),{dueno:S.user.uid, nombre:((S.user.displayName||"").split(" ")[0]||"Alguien").slice(0,40), vence:Date.now()+24*3600000, usada:false}); d.codigo=c; renderModal(); }
    catch(e){ console.error(e); toast(e&&e.code==="permission-denied"?"Compartir aún no está activo. Inténtalo más tarde.":"No pude crear el código. Revisa tu conexión."); } return true; }
  if(act==="codigoCopiar"){ try{ await navigator.clipboard.writeText(codigoBonito(d.codigo)); toast("Código copiado."); }catch(_){ toast(`Tu código: ${codigoBonito(d.codigo)}`); } return true; }
  if(act==="codigoUnir"){ const c=(($("#cmpCodigo")||{}).value||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
    if(c.length!==10 || [...c].some(x=>!ALFA.includes(x))){ toast("El código tiene 10 letras y números, como ABCDE-FGH23."); return true; }
    try{
      const iv=await getDoc(doc(db,"invitaciones",c)); const x=iv.exists()?iv.data():null;
      if(!x){ toast("Ese código no existe. Revisa que esté bien escrito."); return true; }
      if(x.dueno===S.user.uid){ toast("Ese código es tuyo: pásaselo a la otra persona."); return true; }
      if(x.usada){ toast("Ese código ya se usó. Pide uno nuevo."); return true; }
      if(!(x.vence>Date.now())){ toast("Ese código ya venció. Pide uno nuevo."); return true; }
      const bt=writeBatch(db), hoy=todayISO();
      bt.set(doc(db,"users",x.dueno,"miembros",S.user.uid),{codigo:c, nombre:(S.user.displayName||"").slice(0,60), correo:(S.user.email||"").slice(0,120), desde:hoy});
      bt.update(doc(db,"invitaciones",c),{usada:true, usadaPor:S.user.uid});
      bt.set(doc(db,"users",S.user.uid,"libros",x.dueno),{nombre:String(x.nombre||"").slice(0,40), desde:hoy});
      await bt.commit();
      await abrirLibro(x.dueno, x.nombre);
    }catch(e){ console.error(e); toast(e&&e.code==="permission-denied"?"Ese código ya no sirve. Pide uno nuevo.":"No pude unirte. Revisa tu conexión."); }
    return true; }
  if(act==="libroAbrir"){ const uid=b.dataset.v; if(uid===libroUid()){ S.dlg=null; renderModal(); return true; } const l=((d&&d.libros)||[]).find(x=>x.uid===uid); await abrirLibro(uid, l?l.nombre:""); return true; }
  if(act==="libroSalir"){ if(!d.confirmarSalir){ d.confirmarSalir=true; renderModal(); return true; }
    const dueno=libroUid();
    try{ await deleteDoc(doc(db,"users",dueno,"miembros",S.user.uid)); }catch(e){ console.error(e); }
    try{ await deleteDoc(doc(db,"users",S.user.uid,"libros",dueno)); }catch(e){ console.error(e); }
    await abrirLibro(S.user.uid); toast("Saliste de ese libro."); return true; }
  if(act==="miembroQuitar"){ const uid=b.dataset.v; if(d.quitar!==uid){ d.quitar=uid; renderModal(); return true; }
    try{ await deleteDoc(doc(db,"users",S.user.uid,"miembros",uid)); d.miembros=(d.miembros||[]).filter(m=>m.uid!==uid); d.quitar=null; renderModal(); toast("Esa persona ya no ve tu libro."); }
    catch(e){ console.error(e); toast("No pude quitarla. Revisa tu conexión."); } return true; }
  return false;
}
// ---------- Escanear factura ----------
async function leerFacturaUI(file){
  S.dlg={kind:"factura",estado:"leyendo",pct:0}; renderModal();
  try{
    const [{leerFactura},{textoPDF,paginaPDF}] = await Promise.all([import("./lector.js"), import("./pdfcredito.js")]);
    const r=await leerFactura(file,{textoPDF,paginaPDF,alAvanzar:p=>{ if(!S.dlg||S.dlg.kind!=="factura"||S.dlg.estado!=="leyendo") return; S.dlg.pct=p; const b=$("#facPct"); if(b) b.style.width=Math.max(4,p)+"%"; }});
    const f=r.factura;
    if(!S.dlg||S.dlg.kind!=="factura") return;   // la persona cerró la hoja mientras leía
    S.dlg = f.total ? {kind:"factura",estado:"listo",f} : {kind:"factura",estado:"nada",f};
  }catch(e){ console.error(e); if(S.dlg&&S.dlg.kind==="factura") S.dlg={kind:"factura",estado:"error",msg:(e&&e.message)||"no pude leerla"}; }
  renderModal();
}
function dlgFactura(d){
  if(d.estado==="leyendo") return `<div class="fac-lee">${libra(72,"pensando")}<p class="fac-t">Leyendo tu factura…</p>
    <div class="fac-barra" role="progressbar" aria-label="Leyendo la factura"><i id="facPct" style="width:${Math.max(4,d.pct||0)}%"></i></div>
    <p class="subtle">Busco el código QR de la DIAN y leo el texto. Todo pasa en tu celular: la foto no se sube.</p></div>`;
  if(d.estado!=="listo") return `<div class="fac-lee">${libra(64,"alerta")}<p class="fac-t">${d.estado==="error"?"No pude leer ese archivo":"No encontré el valor"}</p>
    <p class="subtle">${d.estado==="error"?esc(d.msg||""):"Prueba con una foto más cerca, derecha y con buena luz, o anótalo a mano."}</p>
    <div class="acciones"><button class="btn primary" data-act="facAbrir">${ic("escanear")} Otra foto</button><button class="btn ghost" data-act="anotar">Anotar a mano</button></div>
    <input type="file" id="facFile" accept="image/*,application/pdf,.pdf" hidden></div>`;
  const f=d.f, hoy=todayISO(), fecha=f.fecha && f.fecha<=hoy ? f.fecha : hoy;
  const cats=CAT_GASTO.includes(f.categoria)?CAT_GASTO:[f.categoria,...CAT_GASTO];
  const tarj=S.perfil.tarjetas||[];
  return `<div class="fac-ok">
    <p class="fac-fuente">${ic("check")} ${f.fuente==="qr"?"Leí el código QR de la factura electrónica.":"Leí el texto de la factura."} Revisa y guarda.</p>
    <div class="row fac-form">
      <label>Dónde compraste<input id="fac-desc" value="${esc(f.comercio||"")}" placeholder="Ej: D1"></label>
      <label>Valor<input id="fac-monto" inputmode="numeric" value="${numTxt(f.total)}"></label>
      <label>Fecha<input type="date" id="fac-fecha" value="${fecha}" max="${hoy}"></label>
      <label>Categoría<select id="fac-cat">${cats.map(c=>`<option ${c===f.categoria?"selected":""}>${esc(c)}</option>`).join("")}</select></label>
      ${tarj.length?`<label>Cómo pagaste<select id="fac-medio"><option value="efectivo">Efectivo o débito</option>${tarj.map(t=>`<option value="${t.id}">${esc(t.nombre||"Tarjeta")}</option>`).join("")}</select></label>`:""}
    </div>
    ${f.nit?`<p class="subtle">NIT ${esc(f.nit)}${f.cufe?" · factura electrónica":""}</p>`:""}
    <div class="acciones"><button class="btn primary" data-act="facGuardar">${ic("check")} Guardar gasto</button><button class="btn ghost" data-act="facAbrir">Otra foto</button></div>
    <input type="file" id="facFile" accept="image/*,application/pdf,.pdf" hidden></div>`;
}
// ---------- Tu año ----------
function filaMes(k){
  const m=S.months[k], c=calc(m), e=egresosDe(c), cats={};
  m.gastos.forEach(g=>{ const v=(+g.monto||0)*factor(g.frec,k); if(v>0) cats[g.cat||"Otros"]=(cats[g.cat||"Otros"]||0)+v; });
  Object.entries(gastoPorCategoria(m)).forEach(([cat,v])=>{ cats[cat]=(cats[cat]||0)+v; });
  const deu=c.tarComp+c.creComp+c.prestComp; if(deu>0.5) cats["Pagos de deudas"]=(cats["Pagos de deudas"]||0)+deu;
  return {k, ing:c.ingresos, sale:e.total, horm:c.hormiga||0, int:c.interesesMes||0, cats};
}
function dlgAnio(d){
  const ks=Object.keys(S.months).filter(k=>k<=thisMonth()).sort();
  if(!ks.length) return vacio("rollo","Cuando tengas meses con datos, aquí ves tu año.");
  const anios=[...new Set(ks.map(k=>k.slice(0,4)))].reverse();
  const sel=d.v||"12";
  const lista = sel==="12" ? ks.slice(-12) : ks.filter(k=>k.startsWith(sel));
  const filas=lista.map(filaMes), r=resumenAnio(filas);
  if(!r) return vacio("rollo","No hay meses con datos en ese año.");
  const chips=`<div class="an-chips" role="group" aria-label="Periodo">${[["12","Últimos 12 meses"],...anios.map(a=>[a,a])].map(([v,l])=>`<button class="chip ${v===sel?"on":""}" data-act="anioVer" data-v="${v}" aria-pressed="${v===sel}">${l}</button>`).join("")}</div>`;
  const pct=Math.round(r.tasa*100);
  const veredicto = r.ahorro>=0 ? `Te quedó el <b>${pct}%</b> de lo que entró.` : `Saliste <b class="num">${money(-r.ahorro)}</b> por encima de lo que entró.`;
  const cambio = (x,sube) => `<li><span>${esc(x.cat)}</span><b class="num ${sube?"c-gasto":"c-ingreso"}">${sube?"+":"−"}${money(Math.abs(x.dif))} <small>al mes</small></b></li>`;
  const maxTop=r.top.length?r.top[0].total:1;
  return `${chips}
    <div class="an-hero"><p class="hero-l">${sel==="12"?"En los últimos "+r.mesesConDatos+" meses":"En "+sel} ${r.ahorro>=0?"ahorraste":"te faltó"}</p>
      <p class="hero-n num ${r.ahorro<0?"neg":""}">${money(Math.abs(r.ahorro))}</p><p class="hero-s">${veredicto}</p></div>
    <div class="libro an-libro"><div class="lib-f"><span>Entró</span><b class="num c-ingreso">${money(r.ing)}</b></div><div class="lib-f"><span>Salió</span><b class="num">${money(r.sale)}</b></div><div class="lib-f"><span>Hormiga</span><b class="num">${money(r.horm)}</b></div></div>
    <h3 class="an-h">Mes a mes</h3><div class="an-scroll">${graficaMeses(filas,money)}</div>
    <p class="an-ley"><span class="dot" style="background:var(--ingreso)"></span>Entró <span class="dot" style="background:var(--gasto)"></span>Salió</p>
    ${r.mejor&&r.peor&&r.mejor.k!==r.peor.k?`<div class="an-mm"><div><small>Mejor mes</small><b>${cap(monthName(r.mejor.k))}</b><span class="num c-ingreso">${money(r.mejor.ing-r.mejor.sale)}</span></div><div><small>Mes más duro</small><b>${cap(monthName(r.peor.k))}</b><span class="num ${r.peor.ing-r.peor.sale<0?"c-gasto":""}">${money(r.peor.ing-r.peor.sale)}</span></div></div>`:""}
    <h3 class="an-h">Lo que llevas ahorrado</h3><div class="an-scroll">${graficaAcumulado(r.acumulado,money)}</div>
    ${r.top.length?`<h3 class="an-h">En qué se fue</h3><ul class="an-top">${r.top.map(t=>`<li><span>${esc(t.cat)}</span><span class="an-barra"><i style="width:${Math.max(3,Math.round(t.total/maxTop*100))}%"></i></span><b class="num">${money(t.total)}</b></li>`).join("")}</ul>`:""}
    ${r.sube.length||r.baja.length?`<h3 class="an-h">Qué cambió en los últimos 3 meses</h3><ul class="an-cambios">${r.sube.map(x=>cambio(x,true)).join("")}${r.baja.map(x=>cambio(x,false)).join("")}</ul>`:""}
    ${r.int>0.5?`<p class="hint">Pagaste <b class="num">${money(r.int)}</b> de intereses en este periodo.</p>`:""}`;
}
function resumenMes(m,c){
  const pk=mesAnterior(m.mes), pm=pk?S.months[pk]:null, pc=pm?calc(pm):null;
  const e=egresosDe(c), sobra=c.ingresos-e.total-c.aportes;
  const pe=pc?egresosDe(pc):null, psobra=pc?pc.ingresos-pe.total-pc.aportes:null;
  const dif=(cur,prev,bajaBien)=>{ if(prev==null) return ""; const d=cur-prev; if(Math.abs(d)<1) return `<small class="subtle">igual</small>`; const sube=d>0, bien=bajaBien?!sube:sube; return `<small class="${bien?"c-ingreso":"c-gasto"}">${sube?"sube":"baja"} ${money(Math.abs(d))}</small>`; };
  const top=filasGasto(m,c).slice(0,3), mx=top.length?top[0][1]:1;
  return `<section class="panel resumen-mes">
    <div class="listhead"><h2>Resumen de ${MESES[+m.mes.slice(5)-1]}</h2></div>
    <div class="libro" role="group" aria-label="Resumen de ${monthName(m.mes)}">
      <div class="lib-f"><span>Entró</span><b class="num c-ingreso">${money(c.ingresos)}</b>${dif(c.ingresos,pc&&pc.ingresos,false)}</div>
      <div class="lib-f"><span>Salió</span><b class="num">${money(e.total)}</b>${dif(e.total,pe&&pe.total,true)}</div>
      <div class="lib-f"><span>${sobra>=0?"Sobró":"Faltó"}</span><b class="num ${sobra<0?"c-gasto":""}">${money(Math.abs(sobra))}</b>${dif(sobra,psobra,false)}</div>
    </div>
    <p class="lb-dice">${libra(28,"pensando")}<span>${fraseResumen(m,c,pm,pc)}</span></p>
    ${top.length?`<div class="cbars">${top.map(([n,v])=>`<div class="cbar"><div class="cbar-h"><span>${esc(n)}</span><span class="num">${money(v)}</span></div><div class="bar"><span class="${n==="Pagos de deudas"?"bad":"neu"}" style="width:${(v/mx*100).toFixed(1)}%"></span></div></div>`).join("")}</div>`:""}
  </section>`;
}
function resumenCard(){
  const hoy=new Date(); if(hoy.getDate()>10) return "";
  const pk=mesAnterior(thisMonth()); if(!pk || S.perfil.resumenVisto===pk) return "";
  const pm=S.months[pk]; if(!pm || !(pm.ingresos.length||pm.gastos.length||pm.movs.length)) return "";
  return `<button class="aviso aviso-b" data-act="verResumen" data-v="${pk}">${libra(30)}<p>${cap(MESES[+pk.slice(5)-1])} cerró. <b>Mira en qué se fue tu plata.</b></p>${ic("derecha","chev")}</button>`;
}
function vHistorial(m,c){
  const ks = Object.keys(S.months).sort();
  const rows = ks.map(k=>{ const x=calc(S.months[k]); return {k,ing:x.ingresos,comp:x.compromisos,gast:x.gastado,horm:x.hormiga,ahorro:x.ahorroReal,deuda:x.deudaTotal,int:x.interesesMes,aho:x.ahorroTotal}; });
  const last = rows.slice(-12);
  const series = [["ing","Ingresos","var(--ingreso)"],["comp","Compromisos","var(--accent)"],["gast","Gasto del día","var(--gasto)"],["horm","Hormiga","var(--alerta)"]];
  const max = Math.max(1,...last.flatMap(r=>series.map(s=>Math.max(0,r[s[0]]))));
  const W = Math.max(320,last.length*96), H=220, pb=28, pt=10, gw=W/last.length, bw=Math.min(16,(gw-20)/series.length);
  let bars = "";
  last.forEach((r,i)=>{
    series.forEach((s,j)=>{ const v=Math.max(0,r[s[0]]), h=(H-pb-pt)*v/max; const x=i*gw+(gw-bw*series.length)/2+j*bw;
      bars += `<rect x="${x.toFixed(1)}" y="${(H-pb-h).toFixed(1)}" width="${(bw-2).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${s[2]}"><title>${s[1]} ${monthShort(r.k)}: ${money(v)}</title></rect>`; });
    bars += `<text x="${(i*gw+gw/2).toFixed(1)}" y="${H-8}" text-anchor="middle" font-size="13" fill="var(--muted)" font-family="Source Sans 3, sans-serif">${monthShort(r.k)}</text>`;
  });
  const d = (cur,prev,goodDown) => { if(prev==null) return ""; const diff=cur-prev; if(Math.abs(diff)<1) return `<div class="subtle">igual</div>`; const up=diff>0; const cls = goodDown ? (up?"up":"down") : (up?"upg":"downg"); return `<div class="${cls}" style="font-size:.8125rem">${up?"sube":"baja"} ${money(Math.abs(diff))}</div>`; };
  const tbl = rows.slice().reverse().map((r,ix,arr)=>{ const p=arr[ix+1]; return `<tr>
    <td><button class="linkbtn" data-act="goMonth" data-v="${r.k}">${cap(monthName(r.k))}</button></td>
    <td class="num">${money(r.ing)}${d(r.ing,p&&p.ing,false)}</td>
    <td class="num">${money(r.comp)}${d(r.comp,p&&p.comp,true)}</td>
    <td class="num">${money(r.gast)}${d(r.gast,p&&p.gast,true)}</td>
    <td class="num">${money(r.horm)}${d(r.horm,p&&p.horm,true)}</td>
    <td class="num">${money(r.ahorro)}${d(r.ahorro,p&&p.ahorro,false)}</td>
    <td class="num">${money(r.aho)}${d(r.aho,p&&p.aho,false)}</td>
    <td class="num">${money(r.deuda)}${d(r.deuda,p&&p.deuda,true)}</td>
    <td class="num">${money(r.int)}</td></tr>`; }).join("");
  // Los días del mes elegido: verde si no te pasaste, ladrillo si sí
  let cells="";
  if(c.estado!=="futuro"){
    const hoyN=new Date().getDate(), logged=m.movs.map(x=>x.fecha).filter(Boolean).sort(), firstLog=logged.length?logged[0]:"9999";
    for(let dd=1; dd<=c.dim; dd++){ const iso=m.mes+"-"+pad(dd), g=c.porDia[iso]||0, past=c.estado==="pasado"||dd<=hoyN; let cls="";
      if(past && iso>=firstLog) cls = g===0?"zero":(g<=Math.max(0,c.diaBase)?"ok":"over");
      if(c.estado==="actual" && dd===hoyN) cls+=" today";
      cells+=`<div class="day ${cls}" title="${dd}: ${money(g)}">${dd}</div>`; }
  }
  return `${resumenMes(m,c)}<button class="anio-b" data-act="anio">${ic("historial")}<span><b>Tu año</b><small>Cuánto ahorraste, mejor mes y qué cambió</small></span>${ic("flecha")}</button><section class="panel">
    <div class="listhead"><h2>Mes a mes</h2></div>
    <div class="legend">${series.map(s=>`<span><i style="background:${s[2]}"></i>${s[1]}</span>`).join("")}</div>
    <div class="chart scroll"><svg viewBox="0 0 ${W} ${H}" style="min-width:${Math.min(W,last.length*96)}px" role="img" aria-label="Comparación de meses">${bars}</svg></div>
  </section>
  ${cells?`<section class="panel">
    <div class="listhead"><h2>Días de ${MESES[+m.mes.slice(5)-1]}</h2></div>
    <div class="days" aria-label="Gasto por día">${cells}</div>
    <div class="legend"><span><i style="background:var(--ingreso)"></i>Sin gastos</span><span><i style="background:var(--ingreso-soft);border:1px solid var(--ingreso)"></i>Dentro</span><span><i style="background:var(--gasto-soft);border:1px solid var(--gasto)"></i>Te pasaste</span></div>
  </section>`:""}
  <details class="plegable"><summary>Comparar en tabla</summary>
    <p class="hint">Compara cada mes con el anterior.</p>
    <div class="scroll"><table><thead><tr><th>Mes</th><th>Ingresos</th><th>Compromisos</th><th>Gasto del día</th><th>Hormiga</th><th>Te sobró</th><th>Ahorrado</th><th>Deuda total</th><th>Intereses</th></tr></thead><tbody>${tbl}</tbody></table></div>
  </details>
  <details class="plegable"><summary>Borrar ${monthName(m.mes)}</summary>
    <p class="hint">Si creaste este mes por error, bórralo. No se puede deshacer.</p>
    <button class="btn peligro" data-act="delMonth">${ic("borrar")} ${S.confirmDel?"Toca otra vez para borrarlo":"Borrar "+monthName(m.mes)}</button>
  </details>`;
}
// ---------- Tarjetas que se compactan ----------
const FREQ_TXT = f => f==="unico" ? "una vez" : (FREQ[f]||FREQ.mensual).l.toLowerCase();
function sumRow(title, sub, right, badge=""){ return `<span class="fs-t"><b>${title}</b><small>${sub}</small>${badge?`<span class="fs-b">${badge}</span>`:""}</span><span class="fs-r num">${right}</span>`; }
function fold(id, summary, html, label, o={}){
  const nombre = (summary.match(/<b>(.*?)<\/b>/)||[])[1]||"";
  if(!S.open.has(id)) return `<button class="fold" data-act="unfold" data-id="${id}" aria-label="Editar ${nombre.replace(/<[^>]+>/g,"")}">${summary}<span class="fs-e" aria-hidden="true">${ic("derecha")}</span></button>`;
  let inner = html.trim();
  if(inner.startsWith('<div class="card">')) inner = inner.slice('<div class="card">'.length, inner.lastIndexOf("</div>"));
  const d=inner.match(/data-act="del" data-c="([a-z]+)" data-id="([^"]+)"/);
  return `<div class="card open" data-fold="${id}">
    <div class="foldbar">${summary}</div>
    ${inner}
    <div class="foldfoot">${d?`<button class="btn ghost borrar" data-act="del" data-c="${d[1]}" data-id="${d[2]}">${ic("borrar")} Eliminar</button>`:`<span class="subtle">Se guarda solo.</span>`}<button class="btn primary" data-act="fold" data-id="${id}" data-l="${label}">${ic("check")} Listo</button></div>
  </div>`;
}
const hb = () => "";
const fechaCorta = s => { if(!s) return ""; const [y,m,d]=s.split("-").map(Number); return `${d} de ${MESES[m-1]}`; };
const fechaMini = s => { if(!s) return ""; const [y,m,d]=s.split("-").map(Number); return `${d} ${MESES[m-1].slice(0,3)}`; };
function sinDatos(){
  return !Object.values(S.months).some(x=>x.ingresos.length||x.gastos.length||x.movs.length)
    && !S.perfil.tarjetas.length && !S.perfil.creditos.length && !S.perfil.ahorros.length && !(S.perfil.prestamos||[]).length;
}
function quitarMov(movId){
  for(const [k,md] of Object.entries(S.months)){ const i=md.movs.findIndex(x=>x.id===movId); if(i>=0){ md.movs.splice(i,1); save(k); return; } }
}

// ---------- Próximos pagos y cobros (pantalla Hoy) ----------
function listaPagos(m,c){
  const hoy=todayISO(), dim=daysIn(thisMonth()), out=[];
  for(const p of S.perfil.prestamos||[]){
    const e=prestamoEstado(p,hoy); if(e.estado==="pagado"||!e.proxima) continue;
    const debo=p.dir==="debo";
    out.push({fecha:e.proxima.fecha, txt:`${debo?"Pagarle a":"Cobrarle a"} <b>${esc(p.persona||"alguien")}</b>`, monto: e.vencido>0.5?e.vencido:e.proxima.falta, tab:"prestamos", cobro:!debo});
  }
  const dia = d => `${thisMonth()}-${pad(Math.min(Math.max(1,Math.round(d)),dim))}`;
  S.perfil.tarjetas.forEach((t,i)=>{ const st=c.tc[i]; if(+t.diaPago>0 && st && st.falta>0.5) out.push({fecha:dia(+t.diaPago), txt:`Pagar <b>${esc(t.nombre||"tarjeta")}</b>`, monto:st.falta, tab:"tarjetas"}); });
  S.perfil.creditos.forEach((x,i)=>{ const st=c.cc[i]; if(+x.diaPago>0 && st && st.falta>0.5) out.push({fecha:dia(+x.diaPago), txt:`Cuota de <b>${esc(x.nombre||"crédito")}</b>`, monto:st.falta, tab:"creditos"}); });
  m.gastos.forEach(g=>{ const f=proximoCobro(g,hoy); if(f && +g.monto>0) out.push({fecha:f, txt:g.cat==="Suscripciones"?`Te cobran <b>${esc(g.nombre||"una suscripción")}</b>`:`Pagar <b>${esc(g.nombre||"gasto")}</b>`, monto:+g.monto, tab:"gastos"}); });
  return out.map(o=>({...o,d:Math.round((iso2t(o.fecha)-iso2t(hoy))/86400000)})).sort((a,b)=>a.d-b.d);
}

// ---------- Préstamos personales ----------
const P_ESTADO = {aldia:["ok","Al día"],atrasado:["bad","Atrasado"],pagado:["ok","Pagado"],sinfecha:["muted","Sin fecha fija"],sinvalor:["muted","Falta el valor"]};
function vPrestamos(m,c){
  const hoy=todayISO();
  const card = p => {
    const e=prestamoEstado(p,hoy), debo=p.dir==="debo", [cl,lb]=P_ESTADO[e.estado]||["",""];
    const badge=`<span class="badge ${cl}">${lb}${e.estado==="atrasado"?" "+money(e.vencido):""}</span>`;
    const sub = junto(debo?"Le debes":"Te debe", e.proxima&&e.estado!=="pagado"?`próximo ${fechaCorta(e.proxima.fecha)}`:(p.forma==="libre"&&e.estado!=="pagado"?"sin fecha":""));
    const pagos=[...(p.pagos||[])].sort((a,b)=>(b.fecha||"").localeCompare(a.fecha||""));
    const pide = (p.dir==="medeben" || p.forma==="libre");
    return fold("p:"+p.id, sumRow(esc(p.persona||"Sin nombre"), sub, `${money(e.saldo)}<small>${debo?"debes":"te debe"}</small>`, badge), `<div class="card">
      <div class="card-h">${p.persona?"":`<input aria-label="Persona" data-b="prestamos|${p.id}|persona|text" value="" placeholder="${debo?"¿A quién le debes?":"¿Quién te debe?"}">`}
        <button class="icon-btn" data-act="del" data-c="prestamos" data-id="${p.id}" aria-label="Borrar préstamo">${ic("borrar")}</button></div>
      <div class="row r-tar">
        ${mIn("prestamos",p.id,"valor",p.valor,"Valor prestado")}
      </div>
      <details class="mas"><summary>Más detalles</summary><div class="row r-tar">
        ${p.persona?tIn("prestamos",p.id,"persona",p.persona,"Persona"):""}
        ${p.forma!=="libre"?`<label>${p.forma==="cuotas"?"Primera cuota":"Fecha de pago"}<input type="date" data-b="prestamos|${p.id}|fechaPago|text" value="${esc(p.fechaPago||"")}"></label>`:""}
        ${sIn("prestamos",p.id,"dir",`<option value="debo" ${debo?"selected":""}>Yo le debo</option><option value="medeben" ${!debo?"selected":""}>Me debe a mí</option>`,"¿Quién debe?")}
        <label>¿Cuándo se prestó?<input type="date" data-b="prestamos|${p.id}|fecha|text" value="${esc(p.fecha||"")}"></label>
        ${tIn("prestamos",p.id,"motivo",p.motivo,"Para qué (opcional)","Ej: arreglo de la moto")}
        ${sIn("prestamos",p.id,"forma",`<option value="unico" ${p.forma==="unico"?"selected":""}>Todo en una fecha</option><option value="cuotas" ${p.forma==="cuotas"?"selected":""}>En cuotas mensuales</option><option value="libre" ${p.forma==="libre"?"selected":""}>Sin fecha fija</option>`,"¿Cómo se paga?")}
        ${p.forma==="cuotas"?nIn("prestamos",p.id,"cuotas",p.cuotas,"Número de cuotas","3"):""}
        ${sIn("prestamos",p.id,"cargoTipo",`<option value="no" ${p.cargoTipo!=="fijo"&&p.cargoTipo!=="pct"?"selected":""}>No cobra nada extra</option><option value="fijo" ${p.cargoTipo==="fijo"?"selected":""}>Un valor fijo adicional</option><option value="pct" ${p.cargoTipo==="pct"?"selected":""}>Un % cada mes</option>`,"¿Cobra algo adicional?")}
        ${p.cargoTipo==="fijo"?mIn("prestamos",p.id,"cargo",p.cargo,"Valor adicional"):p.cargoTipo==="pct"?nIn("prestamos",p.id,"cargo",p.cargo,"% al mes","Ej: 5"):""}
      </div>
      ${p.cargoTipo==="pct"?`<p class="subtle" style="margin-top:8px">El % se cobra como interés simple sobre lo prestado, por cada mes.</p>`:""}</details>
      <div class="stats">
        <div class="stat"><div class="k">Total a devolver</div><div class="v num">${money(e.total)}</div>${e.cargo>0.5?`<div class="s">incluye ${money(e.cargo)} adicionales</div>`:""}</div>
        <div class="stat"><div class="k">${debo?"Has pagado":"Te han pagado"}</div><div class="v num ok">${money(e.pagado)}</div></div>
        <div class="stat"><div class="k">${debo?"Te falta pagar":"Te falta cobrar"}</div><div class="v num ${e.estado==="atrasado"?"bad":""}">${money(e.saldo)}</div>${e.vencido>0.5?`<div class="s" style="color:var(--bad)">${money(e.vencido)} ya ${debo?"debías haberlo pagado":"debió pagarte"}</div>`:""}</div>
      </div>
      ${e.cal.length>1?`<details class="mas"><summary>Cuotas <small>${e.cuotasPagadas} de ${e.cal.length} pagadas</small></summary><div class="chips">${e.cal.map((q,i)=>`<span class="chip ${i<e.cuotasPagadas?"on":""}">${i<e.cuotasPagadas?ic("check"):""} ${fechaCorta(q.fecha)}, ${money(q.valor)}</span>`).join("")}</div></details>`:""}
      ${e.aFavor>0.5?`<p class="alerta ok">${ic("check")}<span>Se pagó ${money(e.aFavor)} de más.</span></p>`:""}
      ${e.estado!=="pagado"?`<details class="mas"><summary>${debo?"Registrar un pago":"Registrar un cobro"}</summary><div class="payform">
        <label>Valor<input inputmode="numeric" id="pp-${p.id}-valor" value="${numTxt(e.vencido>0.5?e.vencido:(e.proxima?e.proxima.falta:e.saldo))}"></label>
        <label>Fecha<input type="date" id="pp-${p.id}-fecha" value="${todayISO()}"></label>
        ${pide?`<label class="gcheck" style="align-self:end"><input type="checkbox" id="pp-${p.id}-presu" checked> ${debo?"Descontar de mi presupuesto":"Sumar a lo que me entra"}</label>`:"<span></span>"}
        <button class="btn primary" data-act="addPPago" data-id="${p.id}">${debo?"Registrar pago":"Registrar cobro"}</button></div></details>`:""}
      ${pagos.length?`<div class="chips">${pagos.map(x=>`<span class="chip">${esc(fechaCorta(x.fecha))}, ${money(x.valor)} <button class="icon-btn" data-act="del" data-c="ppago" data-id="${p.id}:${x.id}" aria-label="Borrar pago del ${esc(fechaCorta(x.fecha))}">${ic("cerrar")}</button></span>`).join("")}</div>`:""}
    </div>`, "Préstamo guardado");
  };
  const debo=(S.perfil.prestamos||[]).filter(p=>p.dir==="debo"), deben=(S.perfil.prestamos||[]).filter(p=>p.dir!=="debo");
  return `<section class="panel">
    <div class="listhead"><h2>Le debo a</h2><b class="num doble">${money(c.lesDebo)}</b></div>
    <p class="hint">Plata que te prestaron amigos o familia. Lo que vence se aparta del mes.</p>
    <div class="rows">${debo.map(card).join("")||`<p class="subtle">No le debes plata a nadie.</p>`}</div>
    <div class="acciones"><button class="btn" data-act="add" data-c="prestamos" data-v="debo">${ic("sumar")} Le debo a alguien</button></div>
  </section>
  <section class="panel">
    <div class="listhead"><h2>Me deben</h2><b class="num doble c-ingreso">${money(c.teDeben)}</b></div>
    <div class="rows">${deben.map(card).join("")||`<p class="subtle">Nadie te debe plata.</p>`}</div>
    <div class="acciones"><button class="btn" data-act="add" data-c="prestamos" data-v="medeben">${ic("sumar")} Alguien me debe</button></div>
  </section>`;
}
// ---------- Ayuda ----------
const AYUDA = [
 {id:"inicio", t:"¿Por dónde empiezo?", h:`<p>Lo más fácil es la <b>guía paso a paso</b>: está en Ajustes, Ayuda. Te pregunto todo en orden y puedes volver a cualquier paso.</p><p>Si prefieres hacerlo tú:</p><ol><li><b>Cuentas:</b> lo que te entra (Ingresos) y lo que pagas siempre (Egresos).</li><li><b>Deudas:</b> tarjetas, créditos y préstamos.</li><li><b>Ahorro:</b> tus cuentas y para qué ahorras.</li></ol><p>Después, cada día, solo tocas <b>Anotar</b> en Hoy.</p>`},
 {id:"libra", t:"¿Quién es Libra?", h:`<p>Libra es tu guía. Toca su carita arriba, en cualquier pantalla: te dice qué ve en tus números y cómo funciona lo que tienes al frente.</p><p>Si tiene algo urgente, como un pago atrasado o un tope pasado, le aparece un puntito.</p><video class="faq-libra" src="icons/libra.mp4" poster="icons/logo.svg" muted loop playsinline controls preload="none" aria-label="Libra en movimiento"></video>`},
 {id:"hoy", t:"¿Qué significa “Hoy puedes gastar”?", h:`<p>Es lo que puedes gastar hoy sin pasarte del mes:</p><p><b>(lo que entra − gastos fijos − deudas − ahorro) ÷ días que faltan</b>, menos lo que ya gastaste hoy.</p><p>Si un día gastas menos, los siguientes tienes un poco más. Toca <b>¿De dónde sale?</b> para ver la cuenta con tus números.</p>`},
 {id:"guardar", t:"¿Cómo sé que se guardó?", h:`<p>Todo se guarda solo mientras escribes. Arriba a la derecha hay un puntito:</p><ul><li><b>Quieto:</b> todo quedó guardado en tu cuenta.</li><li><b>Titilando:</b> estoy guardando.</li><li><b>Gris:</b> no hay internet; se guarda en el celular y se sube cuando vuelva la conexión.</li><li><b>Rojo:</b> algo falló. Tócalo para ver qué pasó.</li></ul>`},
 {id:"anotar", t:"Anotar un gasto o un ingreso", h:`<p>En Hoy toca <b>Anotar</b> y dilo o escríbelo como se lo dirías a un amigo:</p><ul><li>“gasté 15 mil en almuerzo con la Nu”</li><li>“tinto 2.500”, “ayer taxi 18 mil”</li><li>“me pagaron 80 lucas de domicilios”</li><li>“tenis de 250 mil a 6 cuotas con tarjeta”</li></ul><p>Aparecen fichas con lo que entendí: el valor, si es gasto, hormiga o ingreso, la categoría y cómo pagaste. Toca una para cambiarla.</p><p>Entiendo “mil”, “lucas”, “palos”, “ayer”, “antier” y el nombre de tus tarjetas, y aprendo de lo que corriges. El dictado lo hace tu navegador; entender la frase pasa en tu celular.</p>`},
 {id:"pagos", t:"Pagos del mes", h:`<p>En Hoy, <b>Por pagar</b> lista lo de este mes: gastos fijos, cuotas de tarjetas y créditos, y lo que le debes a alguien.</p><ul><li><b>Desliza un pago a la izquierda</b> (o toca el botón redondo) cuando lo hagas: pasa a <b>Ya pagados</b>.</li><li>Si te equivocaste, abre <b>Ya pagados</b> y desliza a la derecha.</li></ul><p>“Hoy puedes gastar” no cambia al pagar, porque esos pagos ya estaban descontados. Lo que baja es la plata disponible.</p>`},
 {id:"ingresos", t:"Ingresos", h:`<p>Anota lo que te entra y <b>cada cuánto</b>: la app lo pasa a valor mensual (500.000 quincenal = 1.000.000 al mes).</p><ul><li><b>Fijo:</b> siempre igual.</li><li><b>Variable:</b> pon lo que esperas; lo de más lo anotas en Hoy.</li><li><b>Esporádico:</b> solo cuenta el mes en que llega.</li></ul>`},
 {id:"gastos", t:"Gastos fijos y suscripciones", h:`<p>En Cuentas, Egresos: arriendo, servicios, mercado, estudio. Lo que pagas cada 6 o 12 meses (SOAT, matrícula) se reparte mes a mes.</p><p>Ponles <b>día de cobro</b> y aparecen en Por pagar. Las suscripciones (Netflix, Spotify, el plan del celular) están en el plegable <b>Suscripciones</b>.</p>`},
 {id:"hormiga", t:"Gastos hormiga", h:`<p>Los gastos chiquitos que no se sienten: el tinto, la gaseosa, el domicilio. Juntos suman mucho al año.</p><p>Se anotan en Hoy, con Anotar. Escribe “tinto 2.500” o toca un atajo de <b>Hormiga rápida</b>. Cuánto te cuestan está en Cuentas, Egresos.</p>`},
 {id:"tarjetas", t:"Tarjetas y cupos", h:`<p>Tienes un <b>cupo</b>: lo que pagas se libera y lo vuelves a usar. Tarjetas de crédito, créditos rotativos y cupos de almacén o apps.</p><ul><li>¿Ya debías algo? Agrégalo como compra “Saldo anterior” con las cuotas que faltan.</li><li>El <b>pago mínimo</b> se calcula solo. Si tu extracto dice otro valor, escríbelo en Más detalles.</li><li>Con el <b>día de pago</b> te lo recuerdo en Hoy.</li></ul>`},
 {id:"creditos", t:"Créditos de cuotas", h:`<p>Te prestan una vez y pagas en cuotas: libre inversión, libranza, carro, vivienda, celular.</p><p>Escribe lo que pagas cada mes y la fecha de la primera cuota. Si no sabes la tasa, déjala vacía: la calculo con lo que pagas. Cuando llega a cero queda <b>Pagado</b>.</p>`},
 {id:"prestamos", t:"Préstamos con amigos o familia", h:`<p>En Deudas, Préstamos anotas lo que te prestaron (<b>Le debo a</b>) y lo que prestaste (<b>Me deben</b>). Puede ser en una fecha, en cuotas o sin fecha, con o sin cobro extra.</p>`},
 {id:"pagoabono", t:"Pago del mes y abono extra", h:`<ul><li><b>Pago del mes:</b> la cuota o el mínimo.</li><li><b>Abono extra a capital:</b> plata de más para salir antes. Así pagas menos intereses.</li></ul><p>Si pagas menos de lo que tocaba, lo que falta pasa al mes siguiente como <b>atrasado</b>.</p>`},
 {id:"ahorros", t:"Ahorros, cajitas y CDT", h:`<p>Anota cada cuenta: cuándo la abriste, con cuánto y cuánto rinde (% E.A.). Lo que metes o sacas lo registras en su cuadro. Los CDT dejan de crecer al vencer.</p>`},
 {id:"metas", t:"Metas", h:`<p>Escribe cuánto cuesta lo que quieres y para cuándo. Luego elige qué ahorros suman: verás cuánto te falta y cuánto ahorrar al mes.</p>`},
 {id:"meses", t:"¿Qué pasa cuando cambia el mes?", h:`<p>El mes nuevo se crea solo y copia tus ingresos y gastos fijos. Para ver otro mes toca su nombre arriba. Compara meses en Cuentas, Meses.</p>`},
 {id:"borrarMes", t:"Borrar un mes que no usaste", h:`<p>Toca el nombre del mes arriba, por ejemplo <b>${cap(monthName(thisMonth()))} ▾</b>. Abajo sale <b>Borrar meses que no usas</b>: toca <b>Borrar</b> en el mes y otra vez para confirmar.</p><p>Tus tarjetas, créditos, ahorros y metas no se borran, y queda una copia de seguridad ese día.</p><p><button class="btn small" data-act="mesSel">Abrir los meses</button></p>`},
 {id:"topes", t:"Topes por categoría", h:`<p>En Cuentas, Egresos, abre <b>Topes del día a día</b> y ponle un máximo al mes a una categoría. Te aviso en Hoy al llegar al 80% y si te pasas.</p>`},
 {id:"calendario", t:"Pagos en tu calendario", h:`<p>En Ajustes, Clave y recordatorios, toca <b>Pagos a mi calendario</b>. Descarga todas las fechas o agrégalas una por una a Google Calendar. Tu celular te avisa el día anterior.</p>`},
 {id:"secciones", t:"Esconder lo que no usas", h:`<p>Si no tienes tarjetas, créditos, préstamos, ahorros o metas, abre esa pestaña vacía y toca <b>Esconder</b>. Para volver a verla: Ajustes, Presupuesto. Si agregas algo, vuelve sola.</p>`},
 {id:"desliza", t:"Pasar de pestaña deslizando", h:`<p>Desliza el dedo a un lado sobre la pantalla para pasar a la pestaña siguiente o a la anterior. Abajo tienes las cinco secciones.</p>`},
 {id:"colores", t:"Colores y modo oscuro", h:`<p>En Ajustes cambias el modo oscuro y la paleta de colores. La app recuerda lo que elijas en este dispositivo.</p>`},
 {id:"clave", t:"Clave de acceso", h:`<p>Es opcional. En Ajustes, <b>Clave y recordatorios</b>: ahí la pones, la cambias o la quitas. Elige 4 o 6 números.</p><ul><li>Te la pido al abrir la app y si la dejas más de ${MIN_FUERA} minutos sin usar.</li><li>¿La olvidaste? Confirma con tu cuenta de Google y crea otra. Tus datos no se tocan.</li></ul><p>No se guarda tal cual: solo un código cifrado.</p>`},
 {id:"instalar", t:"Tener la app como ícono", h:`<p>En Ajustes, Clave y recordatorios, toca <b>Instalar en mi celular</b>: te muestro el paso a paso de tu navegador. Entras con la misma cuenta de Google.</p>`},
 {id:"copia", t:"Copia de seguridad", h:`<p>Tus datos ya están en tu cuenta. La copia es por si borras algo sin querer: Ajustes, Tus datos, <b>Descargar copia</b>. Para volver a ella, toca <b>Importar datos</b> y elige ese archivo.</p>`},
 {id:"importar", t:"Importar con PDF o Excel", h:`<p><b>El PDF de un crédito</b> (Sistecrédito, Addi, tu banco, un almacén): en Deudas, Créditos, toca <b>Desde el PDF</b>. Leo el valor, las cuotas, la tasa, las fechas y lo que cobran de aval o seguro. Te lo muestro antes de guardar y el PDF no sale de tu celular.</p><p>En Ajustes, Tus datos:</p><ul><li><b>Exportar a Excel</b> descarga tus movimientos, ingresos y gastos fijos, tarjetas y el resumen de cada mes.</li><li><b>Importar datos</b> lee un Excel (.xlsx) o un CSV. Busco tablas con encabezados como <b>Fecha, Descripción, Valor</b> (movimientos), <b>Nombre, Valor, Cada cuánto</b> o <b>Pago, Vence, Valor</b> (fijos) y tarjetas con <b>Saldo y Tasa</b>.</li></ul><p>Antes de guardar te muestro qué encontré. Lo que ya tienes se omite, y no se borra nada. Si no sabes cómo armar el archivo, descarga la plantilla desde la misma hoja.</p>`},
 {id:"plan", t:"Plan para salir de deudas", h:`<p>En Deudas, abre <b>Plan para salir de deudas</b>. Siempre pagas el mínimo de todas; lo de más va a una sola deuda a la vez:</p><ul><li><b>Más interés primero</b> (avalancha): pagas menos intereses en total.</li><li><b>Más pequeña primero</b> (bola de nieve): cierras deudas más rápido y te motiva.</li></ul><p>Cuando cierras una, lo que pagabas en ella pasa a la siguiente. La gráfica compara pagar solo el mínimo con tu plan.</p>`},
 {id:"repetidos", t:"Lo que se anota solo", h:`<p>Para lo que pasa seguido, como lo que te entra de Didi cada día o el pasaje. En Cuentas, Ingresos o Egresos, abre <b>Se anotan solos</b> y di cuánto y cada cuánto.</p><p>Cada día que abres la app lo anoto en tus movimientos (hasta 2 meses atrás). Si un día no pasó o fue otro valor, bórralo o cámbialo en Movimientos.</p>`},
 {id:"emergencia", t:"Fondo de emergencia", h:`<p>Es plata guardada para una urgencia: perder el trabajo, una enfermedad, un daño en la casa. Lo recomendable es tener <b>3 meses de tus gastos</b> y, con el tiempo, 6.</p><p>En Ahorro, Metas, toca <b>Crear mi fondo</b>: lo calculo con tus gastos fijos, tus deudas y lo que gastas en el día a día. Guárdalo en una cuenta que puedas sacar rápido.</p>`},
 {id:"resumen", t:"Resumen del mes", h:`<p>En Cuentas, Meses, arriba está el resumen del mes que elijas: cuánto entró, cuánto salió, en qué se fue la plata y qué cambió frente al mes anterior.</p><p>Cuando empieza un mes, Libra te avisa en Hoy para que mires cómo cerró el anterior.</p>`},
 {id:"glosario", t:"Palabras que pueden confundir", h:`<dl class="glos"><dt>Tasa E.A.</dt><dd>Efectiva anual: cuánto cobran o pagan en un año.</dd><dt>Tasa M.V.</dt><dd>Mes vencido: cuánto cobran cada mes. 2% M.V. es mucho más que 2% E.A.</dd><dt>Cuota</dt><dd>Cada pago en que divides una deuda.</dd><dt>Pago mínimo</dt><dd>Lo menos que pagas en el mes para no quedar atrasado.</dd><dt>Capital</dt><dd>La plata que te prestaron, sin intereses.</dd><dt>Cupo</dt><dd>Lo máximo que puedes deber en una tarjeta.</dd><dt>Cuota de manejo</dt><dd>Lo que cobra el banco cada mes por la tarjeta.</dd><dt>Abono a capital</dt><dd>Pago extra que baja directo lo que debes.</dd><dt>Retención en la fuente</dt><dd>Lo que se descuenta de las ganancias de un CDT (suele ser 4%).</dd></dl>`},
 {id:"privacidad", t:"Privacidad y tus datos", h:`<p>Entras con Google y nadie más que use la app ve tu información. En Ajustes, Tus datos puedes descargar una copia o borrar todo.</p><p><button class="btn small" data-act="privacidad">Leer el aviso completo</button></p>`},
];
const renderHelp = () => renderModal();
// ---------- Ajustes ----------
const NOMBRE_TEMA = () => temaActual()==="dark" ? "Oscuro" : "Claro";
function vAjustes(){
  const u=S.user||{}, osc=temaActual()==="dark";
  const pal=(window.PALETAS||{})[(window.paletaActual&&window.paletaActual())||"tinta"]||{nombre:"Tinta y oro"};
  const fila=(act,icn,t,s,extra="")=>`<button class="aj-f" data-act="${act}" ${extra}>${ic(icn)}<span>${t}${s?`<small>${s}</small>`:""}</span>${ic("derecha","chev")}</button>`;
  return `<section class="aj-g">
      <h2>Ajustes</h2>
      <p class="subtle" style="margin-bottom:8px">${esc(u.displayName||"Tu cuenta")}${u.email?`, ${esc(u.email)}`:""}</p>
      ${fila("apariencia","paleta","Colores y modo oscuro",junto(esc(pal.nombre), osc?"oscuro":"claro"))}
      ${fila("presupuesto","grafica","Presupuesto","Ahorro del mes, pagos y secciones")}
      ${fila("recordatorios","candado","Clave y recordatorios",junto(S.perfil.pin?"Clave activada":"Sin clave", "calendario", estaInstalada()?"":"instalar"))}
      ${fila("compartir","personas","Compartir",enLibroAjeno()?`Estás en el libro de ${esc(S.libroNombre||"otra persona")}`:"Con tu pareja o tu familia")}
      ${fila("datos","copia","Tus datos","Copia, Excel, privacidad y sesión")}
      ${fila("ayudas","ayuda","Ayuda","Guía, preguntas y novedades")}
    </section>
    <p class="subtle" style="text-align:center;margin-top:18px">Pecuniae Ratio ${VERSION_APP}</p>`;
}
// ---------- Libra: la guía en cada pantalla ----------
const LIBRA_AYUDA={hoy:["hoy","anotar"],ingresos:["ingresos","repetidos"],gastos:["topes","repetidos"],hormiga:["hormiga","topes"],historial:["resumen","meses","borrarMes"],tarjetas:["plan","tarjetas"],creditos:["plan","creditos"],prestamos:["prestamos","pagoabono"],ahorros:["ahorros","emergencia"],metas:["emergencia","metas"],ajustes:["clave","copia"]};
const LIBRA_SALUDO={hoy:"Te digo cuánto puedes gastar hoy y qué te toca pagar.",ingresos:"Aquí va lo que te entra cada mes.",gastos:"Aquí ves todo lo que sale y en qué se va.",hormiga:"Los gastos chiquitos que suman mucho.",historial:"Así te fue mes a mes.",tarjetas:"Te ayudo a salir de deudas pagando menos.",creditos:"Te ayudo a salir de deudas pagando menos.",prestamos:"Lo que le debes a alguien y lo que te deben.",ahorros:"Tu plata guardada y cuánto rinde.",metas:"Para qué ahorras y cuándo llegas.",ajustes:"Tu clave, tus colores y tus datos."};
function libraUrgente(m,c){ return c.atrasos.length>0 || alertasTopes(m).some(a=>a.nivel==="bad"); }
function libraTips(tab,m,c){
  const T=[], add=(n,t,a,v,b)=>T.push({n,t,a,v,b});
  const topes=alertasTopes(m), tb=topes.find(a=>a.nivel==="bad"), tw=topes.find(a=>a.nivel==="warn");
  if(tab==="hoy"){
    if(c.atrasos.length) add("bad",`Tienes ${c.atrasos.length===1?"un pago atrasado":c.atrasos.length+" pagos atrasados"}: ${esc(c.atrasos.map(o=>o.n).join(", "))}. Ponte al día primero.`);
    if(tb) add("bad",`Te pasaste del tope de ${esc(tb.cat)}: llevas ${money(tb.v)} de ${money(tb.t)}.`,"goTab","gastos","Ver topes");
    else if(tw) add("warn",`Vas por el ${Math.round(tw.v/tw.t*100)}% de tu tope de ${esc(tw.cat)}.`,"goTab","gastos","Ver topes");
    if(c.ingresos<=0.5) add("warn","Este mes no tienes ingresos anotados. Agrégalos para saber cuánto puedes gastar.","goTab","ingresos","Agregar");
    else if(c.estado==="actual" && c.quedaHoy>=0) add("ok",`Hoy puedes gastar ${money(c.quedaHoy)}. Lo que no gastes se suma a mañana.`);
    else if(c.estado==="actual") add("warn","Tus compromisos superan lo que entra. Revisa tus gastos fijos o anota un ingreso.","deDonde","","¿De dónde sale?");
    const sinUso=Object.keys(S.months).filter(k=>k<thisMonth() && !(S.months[k].movs||[]).length).sort();
    if(sinUso.length && m.mes===thisMonth() && !enLibroAjeno()) add("",`No anotaste nada en ${sinUso.map(k=>MESES[+k.slice(5)-1]).join(", ")}. Si no lo usaste, puedes borrarlo.`,"mesSel","","Ver meses");
    const pk=mesAnterior(m.mes); if(pk && m.mes===thisMonth()) add("",`¿Quieres ver cómo cerró ${MESES[+pk.slice(5)-1]}?`,"verResumen",pk,"Ver resumen");
  }else if(tab==="ingresos"){
    add("",`Este mes te entran ${money(c.ingresos)}.`);
    if(!(S.perfil.repetidos||[]).some(r=>r.tipo==="ingreso")) add("","¿Te pagan por día, como en Didi? Agrégalo en «Se anotan solos» y lo anoto cada día.");
  }else if(tab==="gastos"||tab==="hormiga"){
    const f=filasGasto(m,c); if(f.length) add("",`Lo que más se lleva tu plata: ${esc(f[0][0].toLowerCase())}, ${money(f[0][1])}.`);
    if(tb||tw) add(tb?"bad":"warn",`${tb?"Te pasaste del":"Vas por el "+Math.round(tw.v/tw.t*100)+"% de tu"} tope de ${esc((tb||tw).cat)}.`);
    else if(!Object.keys(S.perfil.topes||{}).length) add("","Ponle un tope a lo que más gastas en «Topes del día a día». Te aviso al 80%.");
  }else if(tab==="historial"){
    add("",fraseResumen(m,c,S.months[mesAnterior(m.mes)]||null,mesAnterior(m.mes)?calc(S.months[mesAnterior(m.mes)]):null));
  }else if(tab==="tarjetas"||tab==="creditos"){
    const d=datosPlan();
    if(d){ const p=d.tuyo.orden[0]; add(d.hayPlan?"ok":"", d.hayPlan?`Con tu plan sales de deudas en ${cuandoTxt(d.tuyo.fin,d.cur)}.`:`Pagando solo el mínimo sales de deudas en ${cuandoTxt(d.solo.fin,d.cur)}.`,"verPlan","","Ver mi plan");
      if(p) add("",`Si te sobra plata, abónala a ${esc(p.n)}.`); }
    else add("","Cuando agregues una tarjeta o un crédito, te armo un plan para salir de deudas.");
  }else if(tab==="prestamos"){
    if(c.lesDebo>0.5) add("",`Le debes ${money(c.lesDebo)} a amigos o familia.`);
    if(c.teDeben>0.5) add("",`Te deben ${money(c.teDeben)}.`);
    if(!T.length) add("","Anota aquí lo que te prestan o prestas, y te recuerdo cuándo se paga.");
  }else if(tab==="ahorros"||tab==="metas"){
    const f=S.perfil.metas.find(x=>x.tipo==="Fondo de emergencia"), g=gastoMensual(calc(S.months[thisMonth()]||m));
    if(f && g>0){ const e=metaEstado(f,S.perfil.ahorros,fcOf(thisMonth())); add(e.ahorrado>=g*3?"ok":"",`Tu fondo de emergencia cubre ${(e.ahorrado/g).toFixed(1).replace(".",",")} meses de gastos. Lo ideal es 3 a 6.`); }
    else if(g>0) add("",`Te recomiendo un fondo de emergencia de 3 meses de gastos: ${money(Math.round(g*3/10000)*10000)}.`,"crearFondo","","Crearlo");
    if(tab==="ahorros") add("",`Tienes ${money(c.ahorroTotal)} ahorrados.`);
  }else if(tab==="ajustes"){
    if(!S.perfil.pin) add("warn","Tu app no tiene clave. Ponle una de 4 o 6 números.","clave","","Poner clave");
    else add("ok","Tu clave está activada. La cambias o la quitas en «Clave y recordatorios».","recordatorios","","Ver");
  }
  return T;
}
// Libra explica: las palabras de cada pantalla, en simple
const GLOSARIO={
  hoy:[["Hoy puedes gastar","Lo libre del mes dividido entre los días que faltan, menos lo que ya gastaste hoy. Si no gastas, mañana tienes más."],["Disponible","La plata que te queda para pagar lo que falta del mes."],["Falta o Queda","Lo que entra menos todo lo que sale este mes. Si dice Falta, no te alcanza con lo anotado."],["Gasto hormiga","Gastos chiquitos que se repiten (tinto, gaseosa, domicilio) y que juntos pesan mucho."]],
  ingresos:[["Fijo","Lo que te entra igual cada mes, como el sueldo."],["Variable","Lo que cambia: comisiones, domicilios, ventas. Pon un valor prudente."]],
  gastos:[["Gasto fijo","Lo que pagas cada mes casi igual: arriendo, servicios, plan del celular."],["Tope","El máximo que quieres gastar en una categoría. Te aviso al 80 %."],["Cada 6 o 12 meses","Lo que pagas pocas veces al año (SOAT, matrícula). Lo reparto mes a mes para que no te sorprenda."]],
  hormiga:[["Gasto hormiga","Gastos chiquitos del día a día. Uno no se nota; treinta en el mes, sí."]],
  historial:[["Te sobró","Lo que entró menos lo que salió ese mes."],["Compromisos","Lo que ya estaba comprometido: fijos, cuotas y tarjetas."]],
  tarjetas:[["Cupo","El máximo que el banco te deja deber en la tarjeta."],["Pago mínimo","Lo menos que puedes pagar sin quedar en mora. Pagar solo eso sale muy caro por los intereses."],["Pago total","Todo lo que debes en la tarjeta. Si lo pagas, no pagas intereses de ese mes."],["Cuota de manejo","Lo que cobra el banco cada mes por tener la tarjeta, la uses o no."],["Tasa E.A. y M.V.","E.A. es el interés de un año; M.V. es el de un mes. 26,8 % E.A. es más o menos 2 % M.V."]],
  creditos:[["Cuota fija","Pagas lo mismo cada mes; al principio casi todo es interés."],["Capital fijo","Abonas lo mismo a la deuda cada mes y la cuota baja con el tiempo."],["Abono a capital","Plata extra que va directo a la deuda: baja los intereses y acorta el crédito."],["Seguro y otros cargos","Lo que el banco suma a la cuota aparte del interés, como el seguro de vida."],["Tasa de usura","El máximo legal de interés en Colombia. Nadie puede cobrarte más."]],
  prestamos:[["Préstamo entre personas","Plata que te prestaron o que prestaste a alguien conocido, sin banco."],["Abono","Un pago parcial que baja lo que se debe."]],
  ahorros:[["Rendimiento E.A.","Lo que te paga el banco por guardar la plata, en un año."],["CDT","Ahorro a un plazo fijo: no la sacas hasta que vence y te paga más."],["Retención en la fuente","Una parte del rendimiento que el banco le pasa a la DIAN."]],
  metas:[["Fondo de emergencia","Plata para una urgencia. Lo ideal: de 3 a 6 meses de tus gastos."],["Avance","Cuánto llevas de la meta en porcentaje."]],
  ajustes:[["Libro","Tus cuentas. Si compartes, otra persona anota en el mismo libro."],["Copia de seguridad","Un archivo con todos tus datos para volver atrás si algo sale mal."]],
};
function dlgLibra(){
  const m=M(), c=calc(m), tab=S.tab;
  let tips=libraTips(tab,m,c); const conBoton=tips.filter(x=>x.a); if(conBoton.length>1){ let n=0; tips=tips.filter(x=>!x.a||++n<=1); }
  tips=tips.slice(0,3);
  const animo=tips.some(x=>x.n==="bad")?"alerta":tips.some(x=>x.n==="ok")?"fiesta":"feliz";
  const ids=(LIBRA_AYUDA[tab]||["inicio"]).filter(id=>AYUDA.some(a=>a.id===id)).slice(0,2);
  const guia=!S.perfil.guia||guiaPendiente();
  return `<div class="lb-top">${libra(76,animo,"vivo")}<div><b class="lb-nom">Hola, soy Libra</b><p class="subtle">${LIBRA_SALUDO[tab]||"Te ayudo con lo que veas aquí."}</p></div></div>
    ${tips.length?`<div class="lb-tips">${tips.map(x=>`<div class="lb-tip ${x.n||""}"><p>${x.t}</p>${x.a?`<button class="btn small" data-act="${x.a}"${x.v?` data-v="${x.v}"`:""}>${x.b}</button>`:""}</div>`).join("")}</div>`:""}
    <details class="hq-item lb-explica"><summary>${ic("ayuda")} Libra te explica esta pantalla</summary><div class="hq-b">
      ${ids.map(id=>{ const a=AYUDA.find(x=>x.id===id); return `<h4>${a.t}</h4>${a.h.replace(/<p><button[^]*?<\/button><\/p>/g,"")}`; }).join("")}
      ${(GLOSARIO[tab]||[]).length?`<h4>Palabras que ves aquí</h4><dl class="glosa">${GLOSARIO[tab].map(([t,d])=>`<dt>${t}</dt><dd>${d}</dd>`).join("")}</dl>`:""}</div></details>
    <button class="pita-b" data-act="pita" data-v="${["tarjetas","creditos","prestamos"].includes(tab)?"cuotas":["ahorros","metas"].includes(tab)?"ahorro":"alcanza"}">${pita(46,"feliz","vivo")}<span><b>Pita hace la cuenta</b><small>${["tarjetas","creditos","prestamos"].includes(tab)?"¿Cuánto pagarías comprando a cuotas?":["ahorros","metas"].includes(tab)?"¿Cuánto ahorrar al mes para tu meta?":"¿Me alcanza? Dividir una cuenta, calculadora…"}</small></span></button>
    <div class="gbtns lb-pie"><button class="btn ghost" data-act="${guia?"gAbrir":"help"}">${guia?"Armar mi presupuesto conmigo":"Todas las preguntas"}</button></div>`;
}
function dlgApariencia(){
  const act=(window.paletaActual&&window.paletaActual())||"tinta", modo=temaActual()==="dark"?"oscuro":"claro";
  const P=window.PALETAS||{}, grupos=["Neutras","Cálidas","Frías","Vivas"];
  const tile=([id,p])=>{ const v=p[modo]; return `<button class="pal" data-act="paleta" data-v="${id}" aria-pressed="${id===act}" title="${esc(p.desc||"")}"><span class="pal-m" aria-hidden="true"><i style="background:${v["--bg"]}"></i><i style="background:${v["--accent"]}"></i><i style="background:${v["--support"]}"></i><i style="background:${v["--ingreso"]}"></i></span><b>${esc(p.nombre)}</b></button>`; };
  const osc=temaActual()==="dark";
  return `<button class="aj-f" data-act="tema" aria-pressed="${osc}">${ic("luna")}<span>Modo oscuro</span><i class="interruptor" aria-hidden="true"></i></button>
    <div class="paletas-g" role="group" aria-label="Paletas" data-un-control>${grupos.map(g=>{ const xs=Object.entries(P).filter(([,p])=>(p.grupo||"Cálidas")===g); return xs.length?`<p class="pal-gt">${g}</p><div class="paletas">${xs.map(tile).join("")}</div>`:""; }).join("")}</div>`;
}
function dlgPresupuesto(){
  const m=M(), oc=ocultas();
  return `<div class="gq"><label class="glab" for="ajPct">Ahorro extra cada mes</label>
      <div class="aj-pct"><input id="ajPct" inputmode="decimal" data-b="meta|-|metaAhorroPct|num" value="${esc(m.metaAhorroPct||"")}" placeholder="0"><span>% de lo que entra</span></div>
      <p class="ghint">La app lo aparta y no lo cuenta como plata para gastar.</p></div>
    <div class="gq" style="margin-top:18px"><label class="glab" for="inicioMes">Revisar pagos desde</label>
      <div class="aj-pct"><input type="month" id="inicioMes" value="${esc(S.perfil.inicio)}"><button class="btn" data-act="setInicio">Guardar</button></div>
      <p class="ghint">Los meses anteriores se dan por pagados.</p></div>
    ${oc.length?`<div class="gq" style="margin-top:18px"><span class="glab">Secciones escondidas</span>${oc.map(t=>`<button class="aj-f" data-act="mostrarTab" data-v="${t}">${ic("lista")}<span>${TAB_N[t]}<small>Toca para mostrarla</small></span></button>`).join("")}</div>`:""}`;
}
function dlgRecordatorios(){
  const p=S.perfil.pin;
  return `${p?`<div class="clave-on">${ic("candado")}<div><b>Tu clave está activada</b><br><span class="subtle">${p.len} números${p.fecha?`, desde el ${fechaCorta(p.fecha)}`:""}</span></div></div>
    <div class="gbtns clave-acc"><button class="btn" data-act="claveCambiar">Cambiar clave</button><button class="btn ghost" data-act="claveQuitar" style="color:var(--bad)">Quitar clave</button></div>`
    :`<button class="aj-f" data-act="clave">${ic("candado")}<span>Poner clave<small>De 4 o 6 números, como la del celular</small></span></button>`}
    ${NATIVA&&hayAvisos()?(()=>{ const a=leerAjusteAvisos(); return `<label class="aj-sw"><span>${ic("reloj")}<span><b>Avisos de pagos</b><small>El día antes y el mismo día de cada pago</small></span></span><input type="checkbox" id="avisosOn" ${a.activos?"checked":""}></label>
      ${a.activos?`<div class="aj-horas"><label>Día antes, a las<select id="avisoAntes">${[17,18,19,20,21].map(h=>`<option value="${h}" ${a.antes===h?"selected":""}>${h-12} p. m.</option>`).join("")}</select></label><label>El mismo día, a las<select id="avisoDia">${[6,7,8,9,10].map(h=>`<option value="${h}" ${a.dia===h?"selected":""}>${h} a. m.</option>`).join("")}</select></label></div>`:""}`; })():""}
    ${NATIVA&&p?`<label class="aj-sw"><span>${ic("candado")}<span><b>Abrir con huella o rostro</b><small>La clave sigue funcionando</small></span></span><input type="checkbox" id="huellaOn" ${huellaActiva()?"checked":""}></label>`:""}
    <button class="aj-f" data-act="cal">${ic("calendario")}<span>Pagos a mi calendario<small>Tu celular te avisa el día anterior</small></span></button>
    ${estaInstalada()?"":`<button class="aj-f" data-act="instalar">${ic("instalar")}<span>Instalar en mi celular<small>Ábrela con un toque, sin escribir el enlace</small></span></button>`}`;
}
function dlgDatos(){
  return `<button class="aj-f" data-act="exportXlsx">${ic("tabla")}<span>Exportar a Excel<small>Tus movimientos, fijos, tarjetas y meses</small></span></button>
    <button class="aj-f" data-act="importar">${ic("restaurar")}<span>Importar datos<small>Desde Excel, CSV o una copia de la app</small></span></button>
    <button class="aj-f" data-act="copias">${ic("copia")}<span>Copias de seguridad<small>${copiasAuto().length?`Automáticas: ${copiasAuto().length}, la última del ${fechaCorta(copiasAuto()[0].fecha)}`:"Descargar o volver a una copia"}</small></span></button>
    <button class="aj-f" data-act="privacidad">${ic("privacidad")}<span>Aviso de privacidad</span></button>
    <button class="aj-f" data-act="logout">${ic("salir")}<span>Cerrar sesión<small>Borra tus datos de este dispositivo; siguen en tu cuenta</small></span></button>
    ${S.verBorrar
      ? `${enLibroAjeno()?"":`<button class="aj-f peligro" data-act="delAll">${ic("borrar")}<span>${S.confirmAll?"Toca otra vez: se borra todo":"Borrar todos mis datos"}<small>Empiezas de cero; tu cuenta sigue. No se puede deshacer</small></span></button>`}
    <button class="aj-f peligro" data-act="delCuenta">${ic("borrar")}<span>${S.confirmCuenta?"Toca otra vez: confirma con Google":"Borrar mi cuenta"}<small>Borra tus datos y tu cuenta. No se puede deshacer</small></span></button>`
      : `<button class="aj-f peligro" data-act="verBorrar" aria-expanded="false">${ic("borrar")}<span>Borrar datos o cuenta<small>Empezar de cero o borrar tu cuenta</small></span></button>`}`;
}
function dlgAyudas(){
  const n=pasoGuardado();
  return `<button class="aj-f" data-act="gAbrir">${ic("guia")}<span>${n?"Seguir la guía":"Guía paso a paso"}<small>${n?`Vas en ${PASO_L[PASOS[n]]}`:"Arma tu presupuesto en 5 minutos"}</small></span></button>
    <button class="aj-f" data-act="help">${ic("ayuda")}<span>Preguntas frecuentes</span></button>
    <button class="aj-f" data-act="novVer">${ic("novedades")}<span>Novedades</span></button>`;
}
function dlgMes(){
  const ks=Object.keys(S.months).sort().reverse(), sig=nextMonth(Object.keys(S.months).sort().pop());
  return `${ks.map(k=>`<button class="aj-f" data-act="elegirMes" data-v="${k}" ${k===S.cur?'aria-current="true"':""}>${ic(k===S.cur?"check":"calendario")}<span>${cap(monthName(k))}${k===thisMonth()?"<small>Este mes</small>":""}</span></button>`).join("")}
    <div class="acciones"><button class="btn" data-act="newMonth">${ic("sumar")} Crear ${monthName(sig)}</button></div>
    ${(()=>{ const viejos=Object.keys(S.months).filter(k=>k<thisMonth()).sort(); if(!viejos.length || enLibroAjeno()) return "";
      return `<div class="mes-borrar"><h3 class="cmp-h">${ic("borrar")} Borrar meses que no usas</h3>
        <p class="hint">Tus tarjetas, créditos, ahorros y metas no se tocan. Hoy queda una copia por si te arrepientes.</p>
        <div class="mb-lista">${viejos.map(k=>`<div class="mb-f"><span>${cap(monthName(k))}<small>${(S.months[k].movs||[]).length} movimiento${(S.months[k].movs||[]).length===1?"":"s"}</small></span><button class="btn small peligro" data-act="borrarEsteMes" data-v="${k}">${S.confirmMes===k?"Toca otra vez":"Borrar"}</button></div>`).join("")}</div>
        ${viejos.length>1?`<button class="btn ghost peligro-t" data-act="borrarMesesViejos">${S.confirmViejos?`Toca otra vez para borrar los ${viejos.length}`:`Borrar los ${viejos.length} meses anteriores`}</button>`:""}</div>`; })()}`;
}
function dlgMovs(){
  const m=M(), movs=[...m.movs].sort((a,b)=>(b.fecha||"").localeCompare(a.fecha||""));
  return `${movs.length?`<div class="listhead"><span class="subtle">${movs.length} movimiento${movs.length===1?"":"s"}</span><button class="btn small" data-act="movEditar" aria-pressed="${!!S.movEditar}">${S.movEditar?`${ic("check")} Listo`:`${ic("editar")} Editar`}</button></div>`:""}${movList(m,movs,{borrar:!!S.movEditar})}`;
}
function dlgNovedades(){
  const lista=novedadesPendientes()?novedadesSinVer():NOVEDADES_V[0].items, hechas=lista.filter(n=>novHecha(n.k)).length;
  return `${hechas?`<div class="nov-prog"><div class="bar"><span style="width:${(hechas/lista.length*100).toFixed(0)}%"></span></div><small>${hechas} de ${lista.length} probadas</small></div>`:""}
    <div class="nov-list">${filasNovedades(ordenNov(lista))}</div>
    ${novedadesPendientes()?`<div class="acciones"><button class="btn primary" data-act="novOk">Entendido</button></div>`:""}`;
}
function renderHelpSheet(el,quieto){
  el.innerHTML = `<div class="modal ${quieto?"quieto":""}"><div class="sheet" role="dialog" aria-modal="true" aria-label="Preguntas frecuentes">
    <div class="sheet-h"><h2>Preguntas</h2><button class="icon-btn" data-act="helpClose" aria-label="Cerrar">${ic("cerrar")}</button></div>
    <div class="sheet-b">
      ${(()=>{ const it=a=>`<details class="hq-item" id="h-${a.id}" ${a.id===S.help?"open":""}><summary>${a.t}</summary><div class="hq-b">${a.h}</div></details>`;
        const P=AYUDA.slice(0,5), R=AYUDA.slice(5), enR=R.some(a=>a.id===S.help);
        return P.map(it).join("")+`<details class="plegable" ${enR?"open":""}><summary>Más preguntas <span class="total">${R.length}</span></summary>${R.map(it).join("")}</details>`; })()}
    </div></div></div>`;
  if(S.help!=="todas" && !quieto) setTimeout(()=>{ const d=$("#h-"+S.help); if(d) d.scrollIntoView({block:"start"}); },0);
}
// ---------- Ventanas (privacidad, copia, calendario) ----------
function renderModal(){
  const el=$("#modal"); if(!el) return;
  if(S.user && S.perfil && !S.perfil.privacidad){ S.help=null; S.dlg={kind:"privAcepta"}; }
  const abierto = !!(S.help || S.dlg);
  document.body.classList.toggle("modal-open", abierto);
  if(!abierto){ el.innerHTML=""; el.dataset.k=""; return; }
  const k = S.help ? "help" : S.dlg.kind, quieto = el.dataset.k===k;
  if(!quieto) ocultarToast();
  const sb=el.querySelector(".sheet-b"), top=quieto&&sb?sb.scrollTop:0;
  el.dataset.k=k;
  if(S.help){ renderHelpSheet(el,quieto); return; }
  const d=S.dlg, m=S.cur?M():null;
  const titulo={anotar:"Anotar",dedonde:"¿De dónde sale?",movs:m?`Movimientos de ${MESES[+m.mes.slice(5)-1]}`:"Movimientos",mes:"Elige el mes",apariencia:"Colores",presupuesto:"Presupuesto",
    recordatorios:"Clave y recordatorios",libra:"Libra",nuevaVersion:"Novedades",datos:"Tus datos",importar:"Importar datos",copias:"Copias de seguridad",ayudas:"Ayuda",instalar:"Instalar en el celular",novedades:"Novedades",clave:"Clave de acceso",
    privAcepta:"Antes de seguir: tu privacidad",anio:"Tu año",pita:"Pita",compartir:"Compartir",factura:"Escanear factura",privacidad:"Aviso de privacidad",restaurar:"Restaurar una copia",calendario:"Agregar a mi calendario"}[k]||"";
  const cuerpo={anotar:()=>dimelo(M()),dedonde:()=>{ const mm=M(); return deDondeSale(mm,calc(mm)); },movs:dlgMovs,mes:dlgMes,apariencia:dlgApariencia,presupuesto:dlgPresupuesto,recordatorios:dlgRecordatorios,libra:dlgLibra,nuevaVersion:dlgNuevaVersion,
    datos:dlgDatos,importar:dlgImportar,copias:dlgCopias,ayudas:dlgAyudas,instalar:dlgInstalar,novedades:dlgNovedades,clave:dlgClave,privAcepta:dlgPrivAcepta,anio:dlgAnio,pita:dlgPita,compartir:dlgCompartir,factura:dlgFactura,privacidad:()=>PRIVACIDAD_HTML,restaurar:dlgRestaurar,calendario:dlgCalendario}[k];
  el.innerHTML = `<div class="modal ${quieto?"quieto":""}"><div class="sheet" role="dialog" aria-modal="true" aria-label="${titulo}">
    <div class="sheet-h"><h2>${titulo}</h2>${k==="privAcepta"?"":`<button class="icon-btn" data-act="helpClose" aria-label="Cerrar">${ic("cerrar")}</button>`}</div>
    <div class="sheet-b">${cuerpo?cuerpo(d):""}</div></div></div>`;
  if(top){ const nb=el.querySelector(".sheet-b"); if(nb) nb.scrollTop=top; }
}
// Aviso de privacidad (Ley 1581 de 2012): primero el resumen, el texto completo se despliega
const PRIVACIDAD_RES = `<ul class="hq-b"><li>Se guarda tu nombre, correo y foto de Google, y lo que escribes en la app.</li><li>Solo sirve para mostrarte tu presupuesto. No se vende ni se comparte.</li><li>Puedes descargar una copia, borrar todo o borrar tu cuenta en Ajustes.</li></ul>`;
const PRIVACIDAD_HTML0 = `<div class="hq-b">
  <p><b>Qué datos se guardan.</b> Tu nombre, correo y foto de tu cuenta de Google (para que entres) y la información que tú escribes en la app: ingresos, gastos, deudas, préstamos, ahorros y metas.</p>
  <p><b>Para qué.</b> Solo para que la app te muestre tu presupuesto en cualquier dispositivo. No se venden, no se comparten con terceros y no se usan para publicidad.</p>
  <p><b>Dónde se guardan.</b> En Firebase, el servicio de bases de datos de Google, con conexión cifrada; sus servidores pueden estar fuera de Colombia. Las reglas de seguridad impiden que otra persona que use la app vea tus datos.</p>
  <p><b>Quién puede verlos.</b> Tú. Quien administra Pecuniae Ratio tiene acceso técnico a la base de datos, como pasa en cualquier app, y se compromete a no consultar ni compartir tu información. Si prefieres, puedes usar valores aproximados: la app funciona igual.</p>
  <p><b>Tus derechos.</b> Según la Ley 1581 de 2012 puedes conocer, actualizar, corregir y borrar tus datos. Todo lo puedes hacer tú mismo en la app: editar cualquier dato, <b>descargar una copia</b>, <b>borrar todos tus datos</b> o <b>borrar tu cuenta</b> desde el menú de tu foto.</p>
  <p><b>Si dejas de usarla.</b> Tus datos quedan guardados hasta que los borres o borres tu cuenta.</p>
  <p><a href="https://jhonjeff07.github.io/pecuniae-ratio/privacidad.html" target="_blank" rel="noopener">Leer la política completa y el correo de contacto</a></p>
  <p class="subtle">Al entrar con Google aceptas este aviso.</p>
</div>`.replace(/desde el menú de tu foto/g,"en Ajustes, Tus datos");
const PRIVACIDAD_HTML = PRIVACIDAD_RES + `<details class="mas"><summary>Leer el aviso completo</summary>${PRIVACIDAD_HTML0}</details>`;

// ---------- Instalar como ícono ----------
const LUEGO_KEY="pr:instalarLuego";
function instalarCard(){
  if(!esCelular() || yaLaInstalo() || S.guia) return "";
  try{ const t=+localStorage.getItem(LUEGO_KEY)||0; if(Date.now()-t < 7*86400000) return ""; }catch(_){}
  return `<div class="aviso inst" role="note">${ic("instalar")}<p>Tenla como app en tu celular.</p>
    <button class="btn small" data-act="instalar">Cómo</button><button class="icon-btn" data-act="instLuego" aria-label="Ahora no">${ic("cerrar")}</button></div>`;
}
function dlgInstalar(d){
  const actual=navegadorActual(), yo=NAVEGADORES.find(n=>n.id===actual), cel=esCelular();
  const pasos = n => `<ol class="nav-pasos">${n.pasos.map((p,i)=>`<li><span class="nav-num">${i+1}</span><span>${p}</span></li>`).join("")}</ol>${n.nota?`<p class="subtle nav-nota">${n.nota}</p>`:""}`;
  const otros=NAVEGADORES.filter(n=>!(cel&&yo&&n.id===yo.id));
  return `${puedeUnToque()?`<button class="btn primary big inst-uno" data-act="instUnToque">${ic("instalar")} Instalar con un toque</button><p class="subtle" style="text-align:center;margin:8px 0 14px">O sigue estos pasos:</p>`:""}
    ${cel&&yo?`<p class="subtle" style="margin-bottom:10px">En <b>${yo.nombre}</b>:</p>${pasos(yo)}`:`<p class="hint">En el computador, con Chrome o Edge, toca el ícono de instalar a la derecha de la dirección.</p>`}
    <details class="mas" style="margin-top:16px"><summary>${cel&&yo?"¿Usas otro navegador?":"En el celular"}</summary>
      <div class="navs">${otros.map(n=>`<details class="nav-d"><summary><span class="nav-logo" aria-hidden="true">${n.logo}</span>${n.nombre}</summary>${pasos(n)}</details>`).join("")}</div>
    </details>
    <p class="subtle" style="margin-top:14px">Después ábrela desde el ícono de la moneda.</p>`;
}
document.addEventListener("pr-instalable",()=>{ if(S.dlg && S.dlg.kind==="instalar") renderModal(); });
document.addEventListener("pr-instalada",()=>{ if(S.dlg && S.dlg.kind==="instalar"){ S.dlg=null; renderModal(); } if(S.user) render(); toast("Listo: ya tienes la app en tu celular."); });

// ---------- Clave de acceso ----------
// Huella o rostro (solo app nativa). Es un ajuste de este celular, no de la cuenta.
const huellaActiva = () => { try{ return NATIVA && localStorage.getItem("pr:huella")==="1"; }catch(_){ return false; } };
async function probarHuella(motivo){
  const B=Nativo("BiometricAuthNative"); if(!B) return {ok:false, motivo:"Este celular no tiene huella disponible."};
  try{ const c=await B.checkBiometry(); if(!c.isAvailable) return {ok:false, motivo:c.reason||"Este celular no tiene huella ni rostro registrados."};
    await B.internalAuthenticate({reason:motivo, androidTitle:"Pecuniae Ratio", androidSubtitle:motivo, cancelTitle:"Usar mi clave", allowDeviceCredential:false, androidConfirmationRequired:false});
    return {ok:true}; }catch(e){ return {ok:false, cancelado:true, motivo:(e&&e.message)||""}; }
}
async function activarHuella(){
  const r=await probarHuella("Confirma para abrir con tu huella");
  if(r.ok){ try{ localStorage.setItem("pr:huella","1"); }catch(_){} toast("Listo: la próxima vez se abre con tu huella o rostro."); return true; }
  if(!r.cancelado) toast(r.motivo); return false;
}
function pedirClave(){
  const nombre=((S.user&&S.user.displayName)||"").split(" ")[0];
  if(huellaActiva()) setTimeout(async()=>{ const r=await probarHuella("Abre tu presupuesto"); if(r.ok && tecladoAbierto && tecladoAbierto()){ cerrarTeclado(); limpiarFallos(); } }, 350);
  abrirTeclado({ titulo:"Ingresa tu clave", sub:nombre?`Hola, ${esc(nombre)}`:"", len:S.perfil.pin.len, logo:LOGO, olvide:true, contarFallos:true,
    alCompletar: async c => (await pinCorrecto(c,S.perfil.pin)) ? true : false,
    alOlvidar: olvideClave });
}
function olvideClave(){
  mensajeTeclado("Confirma con tu cuenta de Google…");
  // Se llama directo desde el toque, para que el navegador no bloquee la ventana de Google
  confirmarConGoogle().then(()=>{
    limpiarFallos();
    flujoCrear(S.perfil.pin?S.perfil.pin.len:4, {obligatorio:true, titulo:"Crea tu nueva clave", listo:"Listo, tu clave nueva quedó activada."});
  }).catch(e=>{
    const cod=(e&&e.code)||"";
    mensajeTeclado(cod.includes("mismatch") ? "Esa no es la cuenta con la que entraste. Usa la misma." :
      cod.includes("popup-blocked") ? "Tu navegador bloqueó la ventana de Google. Permite ventanas emergentes e intenta de nuevo." :
      "No se confirmó tu cuenta. Toca “¿La olvidaste?” para intentar de nuevo.", true);
  });
}
function flujoCrear(len, o={}){
  let primero=null;
  const base={ titulo:o.titulo||"Crea tu clave", sub:`Elige ${len} números que recuerdes` };
  abrirTeclado({ ...base, len, logo:LOGO, cancelable:!o.obligatorio,
    alCompletar: async c => {
      if(!primero){ primero=c; return {titulo:"Repite tu clave", sub:"Escríbela otra vez para confirmar", err:false}; }
      if(c!==primero){ primero=null; return {...base, sub:"No coincidían. Empecemos de nuevo.", err:true}; }
      S.perfil.pin=await crearPin(c); savePerfil(); limpiarFallos();
      setTimeout(()=>{ S.menu=false; render(); toast(o.listo||"Clave activada. Te la pido cada vez que abras la app."); },260);
      return true; },
    alCancelar: ()=>{ if(o.alCancelar) o.alCancelar(); } });
}
function verificarYLuego(titulo, luego){
  abrirTeclado({ titulo, sub:"", len:S.perfil.pin.len, logo:LOGO, cancelable:true, olvide:true, contarFallos:true,
    alCompletar: async c => { if(!(await pinCorrecto(c,S.perfil.pin))) return false; setTimeout(luego,230); return true; },
    alOlvidar: olvideClave });
}
function dlgClave(d){
  const p=S.perfil.pin;
  const elegir = `<div class="lenpick">
      <button class="lenopt" data-act="claveLen" data-v="4"><span class="ldots"><i></i><i></i><i></i><i></i></span><b>4 números</b><small>Rápida</small></button>
      <button class="lenopt" data-act="claveLen" data-v="6"><span class="ldots"><i></i><i></i><i></i><i></i><i></i><i></i></span><b>6 números</b><small>Más segura</small></button></div>`;
  if(!p || d.cambiando) return `<p>${d.cambiando?"¿De cuántos números quieres tu clave nueva?":"Ponle una clave a la app, como la del celular. Te la pido cada vez que la abras y si la dejas más de "+MIN_FUERA+" minutos sin usar."}</p>
    ${elegir}
    <p class="subtle" style="margin-top:12px">Es opcional. Si la olvidas, la cambias confirmando con tu cuenta de Google y tus datos quedan intactos. La clave no se guarda: solo un código cifrado que nadie puede leer.</p>`;
  return `<div class="clave-on">${ic("candado")}<div><b>Tu clave está activada</b><br><span class="subtle">${p.len} números${p.fecha?`, desde el ${fechaCorta(p.fecha)}`:""}</span></div></div>
    <p class="subtle">Te la pido cada vez que abres la app y si la dejas más de ${MIN_FUERA} minutos sin usar.</p>
    <div class="gbtns" style="margin:12px 0 0;flex-direction:column;align-items:stretch">
      <button class="btn" data-act="claveCambiar">Cambiar clave</button>
      <button class="btn ghost" data-act="claveQuitar" style="color:var(--bad)">Quitar clave</button></div>`;
}

function dlgPrivAcepta(){
  return `<p>Pecuniae Ratio estrenó su <b>aviso de privacidad</b>. Como entraste antes de que existiera, te lo muestro una sola vez. En resumen:</p>
    <ul class="hq-b">
      <li>Se guarda tu nombre, correo y foto de Google, y lo que escribes en la app.</li>
      <li>Solo sirve para mostrarte tu presupuesto. No se vende ni se comparte, y no se usa para publicidad.</li>
      <li>Otras personas que usan la app no pueden ver tus datos. Quien administra la app tiene acceso técnico y se compromete a no consultarlos.</li>
      <li>Puedes descargar una copia o borrar todo cuando quieras, en Ajustes.</li>
    </ul>
    <details class="hq-item"><summary>Leer el aviso completo</summary>${PRIVACIDAD_HTML0}</details>
    <div class="gbtns" style="margin:14px 0 0;flex-direction:column;align-items:stretch">
      <button class="btn primary big" data-act="privAcepto">Entendido, acepto</button>
      <button class="btn ghost" data-act="privNo">No acepto, cerrar sesión</button></div>
    <p class="subtle" style="margin-top:8px">Si no aceptas, tus datos siguen guardados y no se usan. Puedes volver a entrar y aceptar, o entrar para borrarlos.</p>`;
}

// 3. Copia de seguridad y restaurar
function descargarArchivo(nombre, contenido, tipo){
  const blob=new Blob([contenido],{type:tipo}); const a=document.createElement("a");
  a.href=URL.createObjectURL(blob); a.download=nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
// ---------- Importar y exportar (Excel, CSV, copia) ----------
function descargarArchivoBlob(nombre, blob){ const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),2000); }
const FREQ_L = f => f==="unico" ? "Una sola vez" : (FREQ[f]||FREQ.mensual).l;
function hojasExport(plantilla){
  const mk=S.months[thisMonth()]?thisMonth():S.cur, m=S.months[mk];
  const movs=[], ks=Object.keys(S.months).sort();
  const tnom = id => { const t=S.perfil.tarjetas.find(x=>x.id===id); return t?(t.nombre||"Tarjeta"):"efectivo"; };
  if(plantilla) movs.push(["2027-01-05","gasto","Ejemplo: almuerzo (borra esta fila)","Comida",15000,"efectivo"],["2027-01-06","ingreso","Ejemplo: Didi del día","Trabajo extra",80000,""]);
  else ks.forEach(k=>S.months[k].movs.slice().sort((a,b)=>(a.fecha||"").localeCompare(b.fecha||"")).forEach(x=>movs.push([x.fecha||"",x.tipo,x.desc||"",x.cat||"",Math.round(+x.monto||0),x.tipo==="ingreso"?"":tnom(x.medio)])));
  const ing = plantilla ? [["Ejemplo: sueldo",2000000,"Mensual","fijo"]] : m.ingresos.map(x=>[x.nombre||"",Math.round(+x.monto||0),FREQ_L(x.frec),x.tipo||"fijo"]);
  const gas = plantilla ? [["Ejemplo: arriendo",520000,"Mensual","Vivienda",5]] : m.gastos.map(x=>[x.nombre||"",Math.round(+x.monto||0),FREQ_L(x.frec),x.cat||"",+x.dia||""]);
  const c=calc(m);
  const tar = plantilla ? [["Ejemplo: Davivienda",1200000,28.32,3000000,15]] : S.perfil.tarjetas.map((t,i)=>[t.nombre||"",Math.round(c.tc[i]?c.tc[i].deuda:0),t.tasa===""?"":+t.tasa,+t.cupo||"",+t.diaPago||""]);
  const H=[{nombre:"Movimientos",anchos:[12,10,34,16,14,14],filas:[["Fecha","Tipo","Descripción","Categoría","Valor","Pagado con"],...movs]},
    {nombre:"Ingresos fijos",anchos:[28,14,14,12],filas:[["Nombre","Valor","Cada cuánto","Tipo"],...ing]},
    {nombre:"Gastos fijos",anchos:[28,14,14,16,14],filas:[["Nombre","Valor","Cada cuánto","Categoría","Día de cobro"],...gas]},
    {nombre:"Tarjetas",anchos:[24,14,14,14,12],filas:[["Nombre","Debes hoy","Tasa E.A. %","Cupo","Día de pago"],...tar]}];
  if(!plantilla) H.push({nombre:"Resumen por mes",anchos:[16,14,14,14,14,14,14,14],filas:[["Mes","Entra","Compromisos","Gasto del día","Hormiga","Te sobró","Ahorrado","Deuda total"],...ks.map(k=>{ const x=calc(S.months[k]); return [cap(monthName(k)),...[x.ingresos,x.compromisos,x.gastado,x.hormiga,x.ahorroReal,x.ahorroTotal,x.deudaTotal].map(v=>Math.round(v))]; })]});
  return H;
}
const parecido = (a,b) => { a=norm(a); b=norm(b); return !!a && !!b && (a===b || (a.length>=4 && b.includes(a)) || (b.length>=4 && a.includes(b))); };
async function prepararImportacion(file){
  if(/\.pdf$/i.test(file.name||"") || file.type==="application/pdf") return prepararPDF(file);
  let r; try{ r=await leerArchivo(file); }catch(e){ console.error(e); toast(`No pude leer ese archivo: ${e.message||"formato desconocido"}.`); return; }
  if(r.tipo==="json"){ S.dlg=null; renderModal(); leerCopiaTexto(r.texto); return; }
  const R=reconocer(r.hojas); R.creditos=[]; const mk=thisMonth(), mm=S.months[mk]||{ingresos:[],gastos:[],movs:[]};
  R.movs.forEach(x=>{ const md=S.months[x.fecha.slice(0,7)]; x.dup=!!md && md.movs.some(y=>y.fecha===x.fecha && Math.round(+y.monto)===x.monto && norm(y.desc)===norm(x.desc)); });
  R.ingresos.forEach(x=>{ x.dup=mm.ingresos.some(y=>parecido(y.nombre,x.nombre)); });
  R.gastos.forEach(x=>{ x.dup=mm.gastos.some(y=>parecido(y.nombre,x.nombre)); });
  R.tarjetas.forEach(x=>{ x.dup=S.perfil.tarjetas.some(y=>parecido(y.nombre,x.nombre)); });
  const n=g=>R[g].filter(x=>!x.dup&&!x.nota).length;
  S.imp={nombre:file.name, R, sel:{movs:n("movs")>0, ingresos:n("ingresos")>0, gastos:n("gastos")>0, tarjetas:n("tarjetas")>0}};
  renderModal();
}
// ---------- Leer el PDF de un crédito ----------
async function prepararPDF(file){
  if((file.size||0) > 25*1024*1024){ toast("Ese PDF es muy grande (más de 25 MB)."); return; }
  S.imp={leyendo:true}; S.dlg={kind:"importar"}; renderModal();
  let res=null;
  try{ const m=await import("./pdfcredito.js"); res=m.reconocerCredito(await m.textoPDF(await file.arrayBuffer())); }
  catch(e){ console.error(e); S.imp=null; renderModal(); toast(`No pude leer ese PDF: ${e.message||"formato desconocido"}.`); return; }
  if(!res){ S.imp=null; renderModal(); toast("No encontré un crédito en ese PDF. Sirve el resumen o el plan de pagos, con valor, cuotas y fechas."); return; }
  const cr=res.credito, dup=S.perfil.creditos.some(y=>Math.round(+y.valor)===cr.valor && y.primerPago===cr.primerPago);
  S.imp={nombre:file.name, R:{movs:[],ingresos:[],gastos:[],tarjetas:[],creditos:[{...cr,dup,det:res.detalle}],omitidas:[]}, sel:{creditos:!dup}};
  S.dlg={kind:"importar"}; renderModal();
}
function dlgImportar(){
  if(S.imp&&S.imp.leyendo) return `<div class="imp-leyendo" role="status">${libra(64,"pensando","vivo")}<p><b>Leyendo el PDF…</b><br><span class="subtle">La primera vez tarda unos segundos.</span></p></div>`;
  if(!S.imp) return `<p class="hint">Acepto el <b>PDF de un crédito</b> (el resumen o el plan de pagos), <b>Excel (.xlsx)</b> o <b>CSV</b>. Busco tablas con encabezados como <b>Fecha, Descripción, Valor</b> (movimientos), <b>Nombre, Valor, Cada cuánto</b> (ingresos o gastos fijos) y tarjetas con <b>Saldo y Tasa</b>. También restauro una copia de la app (.json).</p>
    <input type="file" id="impFile" accept=".pdf,.xlsx,.csv,.json,.txt,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,application/json" hidden>
    <div class="acciones"><button class="btn primary big" data-act="importarElegir">${ic("restaurar")} Elegir archivo</button></div>
    <p class="subtle" style="margin-top:14px">¿No sabes cómo organizarlo? Descarga la plantilla, llénala y súbela.</p>
    <div class="acciones"><button class="btn" data-act="plantillaXlsx">${ic("tabla")} Descargar plantilla</button></div>`;
  const {R,sel,nombre}=S.imp;
  const G=[["movs","movimiento","movimientos",x=>`${fechaMini(x.fecha)}, ${esc(x.desc)}: ${x.tipo==="ingreso"?"+":"−"}${money(x.monto)}`],
    ["ingresos","ingreso fijo","ingresos fijos",x=>`${esc(x.nombre)}: ${money(x.monto)} ${FREQ_TXT(x.frec)}`],
    ["gastos","gasto fijo","gastos fijos",x=>`${esc(x.nombre)}: ${money(x.monto)} ${x.frec==="unico"?"una vez":FREQ_TXT(x.frec)}${x.dia?`, el ${x.dia}`:""}`],
    ["tarjetas","tarjeta","tarjetas",x=>`${esc(x.nombre)}: debes ${money(x.deuda)}${x.tasa!==""?`, ${String(x.tasa).replace(".",",")}% E.A.`:""}`],
    ["creditos","crédito","créditos",x=>`<b>${esc(x.nombre)}</b>: ${money(x.valor)} en ${x.cuotas} cuotas de ${money(x.cuotaReal)}, la primera el ${fechaCorta(x.primerPago)}${x.tasa!==""?`, ${String(x.tasa).replace(".",",")}% ${x.tipoTasa==="MV"?"mensual":"E.A."}`:""}.${x.det&&x.det.totalPagar?` En total pagas ${money(x.det.totalPagar)}: ${money(x.det.costo)} más de lo que te prestaron${x.otros?`, con ${money(x.otros)} de aval, seguro o IVA en cada cuota`:""}.`:""}`]];
  const bloques=G.filter(([g])=>R[g].length).map(([g,s,p,fmt])=>{ const nuevos=R[g].filter(x=>!x.dup&&!x.nota);
    if(!nuevos.length) return `<div class="imp-g subtle">${ic("check")} Lo de este archivo (${R[g].length} ${R[g].length===1?s:p}) ya está en la app.</div>`;
    return `<div class="imp-g"><label class="gcheck"><input type="checkbox" data-imp="${g}" ${sel[g]?"checked":""} ${nuevos.length?"":"disabled"}> <b>${nuevos.length} ${nuevos.length===1?s:p}</b>${R[g].length>nuevos.length?` <span class="subtle">(${R[g].length-nuevos.length} se omiten)</span>`:""}</label>
      <ul class="imp-l">${R[g].slice(0,8).map(x=>`<li class="${x.dup||x.nota?"omit":""}">${fmt(x)}${x.dup?` <small>ya lo tienes</small>`:x.nota?` <small>${x.nota}</small>`:""}</li>`).join("")}${R[g].length>8?`<li class="subtle">y ${R[g].length-8} más</li>`:""}</ul></div>`; }).join("");
  const omit=R.omitidas.length?`<details class="mas"><summary>Hojas que no importo <small>${R.omitidas.length}</small></summary><ul class="imp-l">${R.omitidas.map(o=>`<li><b>${esc(o.hoja)}</b>: ${o.por}.</li>`).join("")}</ul></details>`:"";
  const hay=G.some(([g])=>R[g].some(x=>!x.dup&&!x.nota));
  return `<p class="subtle" style="margin-bottom:8px">De <b>${esc(nombre)}</b> encontré:</p>
    ${bloques||`<p class="hint">No encontré datos nuevos para importar.</p>`}
    ${omit}
    <p class="subtle" style="margin-top:10px">Se agrega a lo que ya tienes; no se borra nada.</p>
    <input type="file" id="impFile" accept=".pdf,.xlsx,.csv,.json,.txt,application/pdf" hidden>
    <div class="acciones">${hay?`<button class="btn primary" data-act="importarOk">${ic("check")} Importar</button>`:""}<button class="btn" data-act="importarElegir">Elegir otro</button></div>`;
}
function crearMesPara(k){
  if(S.months[k]) return S.months[k];
  const prev=Object.keys(S.months).filter(x=>x<k).sort().pop(), n=blankMonth(k);
  if(prev){ const s=S.months[prev]; n.metaAhorroPct=s.metaAhorroPct; n.ingresos=s.ingresos.filter(x=>x.frec!=="unico").map(x=>({...x})); n.gastos=s.gastos.filter(x=>x.frec!=="unico").map(x=>({...x})); }
  S.months[k]=n; save(k); return n;
}
function aplicarImportacion(){
  const {R,sel}=S.imp, mk=thisMonth(), hechos=[]; const nuevo=g=>sel[g]?R[g].filter(x=>!x.dup&&!x.nota):[];
  const tarjPorNombre = n => { const t=S.perfil.tarjetas.find(y=>n && parecido(y.nombre,n)); return t?t.id:"efectivo"; };
  const ms=nuevo("movs");
  { const porMes={}; ms.forEach(x=>{ const k=x.fecha.slice(0,7); porMes[k]=(porMes[k]||0)+tamDoc({id:"x".repeat(9),...x})+40; });
    const lleno=Object.entries(porMes).find(([k,b])=>b+(S.months[k]?tamDoc(S.months[k]):2000)>LIMITE_DOC);
    if(lleno){ toast(`${cap(monthName(lleno[0]))} quedaría con demasiados movimientos para guardarse. Divide el archivo o quita filas y vuelve a intentarlo.`); return; } }
  ms.forEach(x=>{ const k=x.fecha.slice(0,7), md=crearMesPara(k);
    const cat = x.tipo==="ingreso" ? (CAT_ING.includes(x.cat)?x.cat:"Otro") : x.tipo==="hormiga" ? (CAT_HORMIGA.includes(x.cat)?x.cat:"Otro") : (CAT_MOV.includes(x.cat)?x.cat:(CAT_MOV.find(c=>norm(c)===norm(x.cat))||"Otros"));
    md.movs.push({id:uid(),fecha:x.fecha,tipo:x.tipo,monto:x.monto,desc:x.desc,cat,medio:x.tipo==="ingreso"?"efectivo":tarjPorNombre(x.medio)}); save(k); });
  if(ms.length) hechos.push(`${ms.length} movimiento${ms.length===1?"":"s"}`);
  const destinos = () => Object.keys(S.months).filter(k=>k>=mk);
  for(const [g,coll] of [["ingresos","ingresos"],["gastos","gastos"]]){ const xs=nuevo(g); if(!xs.length) continue; crearMesPara(mk);
    xs.forEach(x=>{ const base = coll==="ingresos" ? {nombre:x.nombre,monto:x.monto,frec:x.frec==="unico"?"unico":x.frec,tipo:"fijo"} : {nombre:x.nombre,monto:x.monto,frec:x.frec,cat:CAT_GASTO.includes(x.cat)?x.cat:"Otros",tipo:"fijo",medio:"efectivo",dia:x.dia||""};
      const ks = x.frec==="unico" ? [x.vence?x.vence.slice(0,7):mk] : destinos();
      ks.forEach(k=>{ const md=crearMesPara(k); if(md[coll].some(y=>parecido(y.nombre,x.nombre))) return; md[coll].push({id:uid(),...base}); save(k); }); });
    hechos.push(`${xs.length} ${g==="ingresos"?"ingreso":"gasto"}${xs.length===1?"":"s"} fijo${xs.length===1?"":"s"}`); }
  const ts=nuevo("tarjetas");
  ts.forEach(x=>{ const card={id:uid(),nombre:x.nombre,clase:"Tarjeta de crédito",franquicia:"Otra",cupo:x.cupo||0,tasa:x.tasa,tipoTasa:"EA",sistema:"capital",manejo:0,cobraSiempre:true,planExtra:0,diaPago:x.dia||"",compras:[],minReal:{}};
    if(x.deuda>0){ const cuotas = x.cuotas>0 ? x.cuotas : (x.pago>0 ? Math.max(1,Math.ceil(x.deuda/x.pago)) : 1); card.compras.push({id:uid(),fecha:lastDayPrev(),desc:"Lo que debía al importar",valor:x.deuda,cuotas,primerCobro:thisMonth()}); }
    S.perfil.tarjetas.push(card); });
  if(ts.length){ savePerfil(); hechos.push(`${ts.length} tarjeta${ts.length===1?"":"s"}`); }
  const cs=(R.creditos||[]).length?nuevo("creditos"):[];
  cs.forEach(x=>{ const {dup,det,...cr}=x; S.perfil.creditos.push({id:uid(),...cr}); });
  if(cs.length){ savePerfil(); hechos.push(`${cs.length} crédito${cs.length===1?"":"s"}`); }
  S.imp=null; S.dlg=null; render();
  confirmSaved(hechos.length?`Importé ${hechos.join(", ")}`:"No había nada nuevo para importar");
}
// ---------- Copias automáticas: una por día, en este dispositivo, las últimas 7 ----------
const COPIAS_MAX = 7;
const copiasKey = () => `pr:copias:${S.user?S.user.uid:"x"}`;
function copiasAuto(){ try{ const l=JSON.parse(localStorage.getItem(copiasKey())||"[]"); return Array.isArray(l)?l:[]; }catch(_){ return []; } }
function copiaAuto(forzar){
  try{
    if(!S.user || !S.perfil || sinDatos()) return;            // nunca guarda una cuenta vacía encima de copias buenas
    const hoy=todayISO(); let l=copiasAuto();
    if(l[0] && l[0].fecha===hoy && !forzar) return;                        // la primera del día queda: guarda cómo estaba todo al abrir
    l.unshift({fecha:hoy, hora:new Date().toISOString(), datos:{app:"pecuniae-ratio",tipo:"copia",version:5,fecha:new Date().toISOString(),meses:S.months,perfil:{...S.perfil,pin:null}}});
    l=l.slice(0,COPIAS_MAX);
    for(;;){ try{ localStorage.setItem(copiasKey(), JSON.stringify(l)); break; }catch(e){ if(l.length<=1) break; l.pop(); } }
  }catch(e){ console.warn("copia automática", e); }
}
function resumenCopia(c){ const d=c.datos||{}, ms=Object.keys(d.meses||{}), p=d.perfil||{};
  const n=ms.reduce((s,k)=>{ const m=d.meses[k]||{}; return s+(m.ingresos||[]).length+(m.gastos||[]).length+(m.movs||[]).length; },0);
  return junto(`${ms.length} mes${ms.length===1?"":"es"}`, `${n} registros`, `${(p.tarjetas||[]).length+(p.creditos||[]).length} deudas`); }
function dlgCopias(){
  const l=copiasAuto();
  return `<button class="aj-f" data-act="copiaDescargar">${ic("copia")}<span>Descargar una copia ahora<small>${S.perfil.ultimaCopia?`La última descargada: ${fechaCorta(S.perfil.ultimaCopia)}`:"Guárdala en tu Drive o correo"}</small></span></button>
    <p class="subtle" style="margin:14px 0 4px">Copias automáticas en este dispositivo (una al día, las últimas ${COPIAS_MAX}). Toca una para ver qué trae y volver a ella:</p>
    ${l.length?l.map((c,i)=>`<button class="aj-f" data-act="copiaAutoUsar" data-v="${i}">${ic("reloj")}<span>${cap(fechaCorta(c.fecha))}${c.fecha===todayISO()?", hoy":""}<small>${resumenCopia(c)}</small></span></button>`).join(""):`<p class="hint">Aún no hay copias. Se crea una al abrir la app cada día.</p>`}`;
}
function descargarCopia(){
  flushAll();
  const copia={app:"pecuniae-ratio",tipo:"copia",version:5,fecha:new Date().toISOString(),meses:S.months,perfil:S.perfil};
  descargarArchivo(`pecuniae-ratio-copia-${todayISO()}.json`, JSON.stringify(copia,null,1), "application/json");
  S.perfil.ultimaCopia=todayISO(); savePerfil();
  toast("Copia descargada. Guárdala en tu Drive, correo o computador.");
}
function leerCopia(file){ const r=new FileReader(); r.onload=()=>leerCopiaTexto(r.result); r.readAsText(file); }
function leerCopiaTexto(texto){
  {
    let c; try{ c=JSON.parse(texto); }catch(_){ toast("Ese archivo no es una copia de Pecuniae Ratio."); return; }
    if(!c || c.app!=="pecuniae-ratio" || typeof c.meses!=="object" || typeof c.perfil!=="object"){ toast("Ese archivo no es una copia de Pecuniae Ratio."); return; }
    const meses=Object.keys(c.meses).filter(k=>/^\d{4}-\d{2}$/.test(k));
    if(!meses.length){ toast("La copia está vacía."); return; }
    S.dlg={kind:"restaurar",copia:c,meses}; renderModal();
  }
}
function dlgRestaurar(d){
  const c=d.copia, p=c.perfil||{}, f=c.fecha?new Date(c.fecha):null;
  const cnt=(a,s,pl)=>`${(a||[]).length} ${(a||[]).length===1?s:pl}`;
  return `<p>Vas a reemplazar <b>todos tus datos actuales</b> por esta copia${f?` del <b>${f.getDate()} de ${MESES[f.getMonth()]} de ${f.getFullYear()}</b>`:""}:</p>
    <ul class="hq-b"><li>${d.meses.length} mes${d.meses.length===1?"":"es"} (${monthName(d.meses.sort()[0])} a ${monthName(d.meses.sort().slice(-1)[0])})</li>
      <li>${cnt(p.tarjetas,"tarjeta","tarjetas")}, ${cnt(p.creditos,"crédito","créditos")}, ${cnt(p.prestamos,"préstamo","préstamos")}</li>
      <li>${cnt(p.ahorros,"ahorro","ahorros")}, ${cnt(p.metas,"meta","metas")}</li></ul>
    <p class="alerta">${ic("alerta")}<span>Lo que tengas ahora y no esté en la copia se pierde. Si no estás seguro, descarga primero una copia de lo actual.</span></p>
    <div class="gbtns" style="margin:12px 0 0;flex-direction:column;align-items:stretch">
      <button class="btn" data-act="copiaDescargar">Descargar primero una copia de lo actual</button>
      <button class="btn primary" data-act="copiaRestaurar">Sí, restaurar esta copia</button>
      <button class="btn ghost" data-act="helpClose">Cancelar</button></div>`;
}
async function restaurarCopia(){
  const c=S.dlg.copia, meses=S.dlg.meses;
  for(const k of Object.keys(S.months)){ if(!meses.includes(k)){ clearTimeout(pending.get(k)); pending.delete(k); try{ await deleteDoc(monthDoc(k)); }catch(e){ console.error(e); } } }
  S.months={}; for(const k of meses){ const mm=JSON.parse(JSON.stringify(c.meses[k])); mm.mes=k; S.months[k]=normalize(mm); save(k); }
  const priv=S.perfil.privacidad, pinActual=S.perfil.pin||null; S.perfil=normalizePerfil(JSON.parse(JSON.stringify(c.perfil))); if(!S.perfil.privacidad) S.perfil.privacidad=priv; S.perfil.pin=pinActual; if(!S.perfil.inicio) S.perfil.inicio=meses.sort()[0]; savePerfil();
  if(!S.months[thisMonth()] && meses.sort().slice(-1)[0] < thisMonth()) newMonth(true);
  S.autoMes=null; S.cur = S.months[thisMonth()] ? thisMonth() : Object.keys(S.months).sort().pop();
  S.dlg=null; S.open=new Set(); S.guia=null; S.tab="hoy"; renderModal(); render(); confirmSaved("Copia restaurada");
}

// 4. Calendario
function eventosCalendario(){
  const hoy=todayISO(), M0=mIdx(thisMonth()), c=calc(S.months[thisMonth()]), ev=[];
  const proxDia = d => { const dim=daysIn(thisMonth()); let f=`${thisMonth()}-${pad(Math.min(d,dim))}`; if(f<hoy){ const k=idxKey(M0+1); f=`${k}-${pad(Math.min(d,daysIn(k)))}`; } return f; };
  S.perfil.tarjetas.forEach((t,i)=>{ const d=Math.round(+t.diaPago||0); if(d>0 && (c.tc[i].deuda>0.5||c.tc[i].min>0.5)) ev.push({id:"t"+t.id,titulo:`Pagar tarjeta ${t.nombre||""}`.trim(),fecha:proxDia(d),dia:d,repite:true,desc:`Pago de la tarjeta ${t.nombre||""}. Revisa el valor en Pecuniae Ratio o en tu extracto.`,monto:c.tc[i].min}); });
  S.perfil.creditos.forEach((x,i)=>{ const st=c.cc[i], d=Math.round(+x.diaPago||0)||(x.primerPago&&x.primerPago.length>=10?+x.primerPago.slice(8,10):0); if(!(d>0) || st.deuda<=0.5) return;
    const f=proxDia(d), restantes=Math.max(1, st.item.fin - mIdx(f) + 1);
    ev.push({id:"c"+x.id,titulo:`Cuota ${x.nombre||"crédito"}`,fecha:f,dia:d,repite:true,veces:restantes,desc:`Cuota de ${money(+x.cuotaReal||st.min)} (${restantes} cuota${restantes===1?"":"s"} pendiente${restantes===1?"":"s"}).`,monto:st.min}); });
  (S.perfil.prestamos||[]).forEach(p=>{ const e=prestamoEstado(p,hoy); if(e.estado==="pagado") return; let acum=0;
    e.cal.forEach(q=>{ acum+=q.valor; if(acum-e.pagado<=0.5 || q.fecha<hoy) return;
      ev.push({id:`p${p.id}-${q.n}`,titulo:`${p.dir==="debo"?"Pagarle a":"Cobrarle a"} ${p.persona||"alguien"}`,fecha:q.fecha,desc:`${money(q.valor)}${q.de>1?` · cuota ${q.n} de ${q.de}`:""}${p.motivo?` · ${p.motivo}`:""}`,monto:q.valor}); }); });
  (S.months[thisMonth()]||{gastos:[]}).gastos.forEach(g=>{ const f=proximoCobro(g,hoy); if(!f) return; const n=MESES_FREC[g.frec]||1;
    ev.push({id:"g"+g.id,titulo:g.cat==="Suscripciones"?`Cobro de ${g.nombre||"suscripción"}`:`Pagar ${g.nombre||"gasto"}`,fecha:f,dia:+f.slice(8,10),repite:true,intervalo:n,desc:`${money(+g.monto||0)} ${FREQ_TXT(g.frec)}.`,monto:+g.monto||0}); });
  return ev.sort((a,b)=>a.fecha.localeCompare(b.fecha));
}
// Para los avisos: lo que ya pagaste este mes pasa al mes siguiente
function eventosParaAvisos(){
  const k=thisMonth(), m=S.months[k]||{pagados:{}}, ev=eventosCalendario();
  const pagado = e => { if(e.fecha.slice(0,7)!==k) return false;
    if(e.id[0]==="g") return !!(m.pagados||{})[e.id.slice(1)];
    if(e.id[0]==="t"||e.id[0]==="c") return S.perfil.pagos.some(p=>p.oblig===e.id.slice(1) && (p.fecha||"").slice(0,7)===k);
    return false; };
  return ev.map(e=>{ if(!pagado(e)) return e; if(!e.repite) return null; const [y,mm,d]=e.fecha.split("-").map(Number); const t=new Date(y,mm-1+(e.intervalo||1),1); const dim=new Date(t.getFullYear(),t.getMonth()+1,0).getDate();
    return {...e, fecha:`${t.getFullYear()}-${pad(t.getMonth()+1)}-${pad(Math.min(d,dim))}`}; }).filter(Boolean);
}
// Widget de Android: se actualiza cuando cambian tus datos. Con clave, no muestra valores en la pantalla de inicio.
let widgetTimer=null, widgetFirma="";
function actualizarWidget(){
  const W=Nativo("WidgetPR"); if(!W || !S.user || !S.perfil) return;
  clearTimeout(widgetTimer); widgetTimer=setTimeout(()=>{ try{
    const k=thisMonth(), m=S.months[k]; if(!m) return; const c=calc(m);
    const pend=itemsPago(m,c).filter(o=>!o.pagado && o.tipo!=="cobro").sort((a,b)=>(a.d==null?99:a.d)-(b.d==null?99:b.d));
    const queda=c.libre-c.gastado;
    const d={ titulo:"Hoy puedes gastar", valor:money(c.quedaHoy), oculto:!!S.perfil.pin,
      detalle: queda>=0 ? `Te quedan ${money(queda)} para ${c.rest} día${c.rest===1?"":"s"}` : `Te pasaste ${money(-queda)} este mes`,
      pagos: pend.length ? `${pend.length} pago${pend.length===1?"":"s"} pendiente${pend.length===1?"":"s"}: ${pend[0].nombre}${pend[0].d===0?" hoy":pend[0].d===1?" mañana":pend[0].d<0?" (vencido)":""}` : "Sin pagos pendientes" };
    const f=JSON.stringify(d); if(f===widgetFirma) return; widgetFirma=f; W.actualizar(d).catch(()=>{});
  }catch(e){ console.error(e); } }, 1200);
}
let avisoTimer=null;
function reprogramarAvisos(){ actualizarWidget(); if(!NATIVA || !hayAvisos()) return; clearTimeout(avisoTimer); avisoTimer=setTimeout(()=>{ try{ programarAvisos(eventosParaAvisos(), money); }catch(e){ console.error(e); } }, 2500); }
const ymd = f => f.replace(/-/g,"");
const diaSig = f => { const t=iso2t(f)+86400000; return new Date(t).toISOString().slice(0,10); };
const rrule = e => e.repite ? `RRULE:FREQ=MONTHLY;${e.intervalo>1?`INTERVAL=${e.intervalo};`:""}${e.dia>=29?"BYMONTHDAY=-1":`BYMONTHDAY=${e.dia}`}${e.veces?`;COUNT=${e.veces}`:""}` : "";
function linkGoogle(e){
  const q=new URLSearchParams({action:"TEMPLATE",text:e.titulo,dates:`${ymd(e.fecha)}/${ymd(diaSig(e.fecha))}`,details:e.desc+"\n\nAgregado desde Pecuniae Ratio."});
  if(e.repite) q.set("recur",rrule(e));
  return "https://calendar.google.com/calendar/render?"+q.toString();
}
function icsTexto(evs){
  const escI = s => String(s).replace(/\\/g,"\\\\").replace(/;/g,"\\;").replace(/,/g,"\\,").replace(/\n/g,"\\n");
  const now=new Date().toISOString().replace(/[-:]/g,"").slice(0,15)+"Z";
  const L=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Pecuniae Ratio//ES","CALSCALE:GREGORIAN","METHOD:PUBLISH"];
  for(const e of evs){
    L.push("BEGIN:VEVENT",`UID:${e.id}@pecuniae-ratio`,`DTSTAMP:${now}`,`DTSTART;VALUE=DATE:${ymd(e.fecha)}`,`DTEND;VALUE=DATE:${ymd(diaSig(e.fecha))}`,`SUMMARY:${escI(e.titulo)}`,`DESCRIPTION:${escI(e.desc)}`);
    if(e.repite) L.push(rrule(e));
    L.push("BEGIN:VALARM","ACTION:DISPLAY",`DESCRIPTION:${escI(e.titulo)}`,"TRIGGER:-PT15H","END:VALARM","END:VEVENT");
  }
  L.push("END:VCALENDAR"); return L.join("\r\n");
}
function dlgCalendario(){
  const evs=eventosCalendario();
  if(!evs.length) return `<p class="hint">Aún no hay fechas para agregar. Escribe el <b>día de pago</b> en tus tarjetas y créditos, o la <b>fecha de pago</b> en tus préstamos, y vuelve aquí.</p>`;
  const cuando = e => e.repite && e.intervalo===12 ? `cada año, el ${fechaCorta(e.fecha)}` : e.repite ? `${e.intervalo>1?`cada ${e.intervalo} meses`:"cada mes"} el ${e.dia>=29?"último día":e.dia}` : fechaCorta(e.fecha);
  return `<p class="hint">Tu celular te avisa el día anterior, aunque no abras la app.</p>
    <button class="btn primary big" data-act="calTodo" style="width:100%">${ic("calendario")} Descargar todos (${evs.length})</button>
    <p class="subtle" style="margin:8px 0 14px">Ábrelo con tu calendario. ¿Prefieres Google Calendar? Agrega cada uno:</p>
    <details class="mas"><summary>Uno por uno en Google Calendar</summary><div class="mov-list">${evs.map(e=>`<div class="mov sin-b"><span class="mov-i" aria-hidden="true">${ic("calendario")}</span><span class="mov-t"><span>${esc(e.titulo)}</span><span class="d">${junto(cuando(e), e.monto>0.5?money(e.monto):"")}</span></span><a class="btn small" href="${esc(linkGoogle(e))}" target="_blank" rel="noopener" aria-label="Agregar ${esc(e.titulo)} a Google Calendar">Agregar</a></div>`).join("")}</div></details>`;
}

// 5. ¿En qué se va tu plata? y topes por categoría
const CAT_TOPES = [...CAT_MOV, "Gastos hormiga"];
function gastoPorCategoria(m){
  const k=m.mes, out={};
  m.movs.filter(x=>x.tipo!=="ingreso" && !(+x.cuotas>1) && (x.fecha||"").slice(0,7)===k).forEach(x=>{ const cat=x.tipo==="hormiga"?"Gastos hormiga":(CAT_MOV.includes(x.cat)?x.cat:"Otros"); out[cat]=(out[cat]||0)+(+x.monto||0); });
  return out;
}
function alertasTopes(m){
  const topes=S.perfil.topes||{}, g=gastoPorCategoria(m), out=[];
  for(const cat of CAT_TOPES){ const t=+topes[cat]||0; if(!t) continue; const v=g[cat]||0;
    if(v>t+0.5) out.push({cat,v,t,nivel:"bad"}); else if(v>=t*0.8) out.push({cat,v,t,nivel:"warn"}); }
  return out;
}
function enQueSeVa(m,c){
  const k=m.mes, filas={};
  m.gastos.forEach(g=>{ const v=(+g.monto||0)*factor(g.frec,k); if(v>0) filas[g.cat||"Otros"]=(filas[g.cat||"Otros"]||0)+v; });
  const dia=gastoPorCategoria(m); Object.entries(dia).forEach(([cat,v])=>{ const n=cat==="Gastos hormiga"?cat:`${cat} (día a día)`; filas[n]=(filas[n]||0)+v; });
  const deudas=c.tarComp+c.creComp+c.prestComp; if(deudas>0.5) filas["Pagos de deudas"]=deudas;
  if(c.aportes>0.5) filas["Ahorro"]=c.aportes;
  const lista=Object.entries(filas).sort((a,b)=>b[1]-a[1]), total=sum(lista,x=>x[1]);
  const topes=S.perfil.topes||{};
  const barras = lista.length ? lista.map(([n,v])=>`<div class="cbar"><div class="cbar-h"><span>${esc(n)}</span><span class="num">${money(v)} <small>${Math.round(v/total*100)}%</small></span></div><div class="bar"><span class="${n==="Pagos de deudas"?"bad":n==="Ahorro"?"aho":"neu"}" style="width:${(v/lista[0][1]*100).toFixed(1)}%"></span></div></div>`).join("")
    : `<p class="subtle">Cuando tengas gastos, aquí verás en qué se va tu plata.</p>`;
  const filasTope = CAT_TOPES.map(cat=>{ const v=dia[cat]||0, t=+topes[cat]||0, p=t?v/t:0, cl=t&&v>t?"bad":t&&p>=0.8?"warn":"";
    return `<div class="trow"><span class="tcat">${esc(cat)}</span><span class="num tgast">${money(v)}</span>
      <label class="ttope">Tope<input inputmode="numeric" data-b="tope|-|${esc(cat)}|money" value="${t?numTxt(t):""}" placeholder="sin tope" aria-label="Tope de ${esc(cat)}"></label>
      ${t?`<div class="bar tbar"><span class="${cl}" style="width:${Math.min(100,p*100).toFixed(1)}%"></span></div><span class="tmsg ${cl}">${v>t?`te pasaste ${money(v-t)}`:`quedan ${money(t-v)}`}</span>`:""}</div>`; }).join("");
  const nTopes=Object.keys(topes).length;
  return `<details class="plegable" ${po("enqueseva")}><summary>¿En qué se va tu plata?</summary><div class="cbars">${barras}</div></details>
  <details class="plegable" ${po("topes")}><summary>Topes del día a día${nTopes?` <span class="total">${nTopes}</span>`:""}</summary>
    <p class="hint">Ponle un máximo al mes. Te aviso al 80% y cuando te pases.</p>
    <div class="trows">${filasTope}</div>
  </details>`;
}
// ---------- Guía paso a paso ----------
const PASOS=["hola","ingresos","gastos","deudas","ahorros","metas","fin"];
const PASO_L={ingresos:"Ingresos",gastos:"Gastos",deudas:"Deudas",ahorros:"Ahorros",metas:"Metas"};
const nombreCorto = () => esc(((S.user&&S.user.displayName)||"").trim().split(" ")[0]);
const bub = html => `<div class="bub"><span class="bav">${libra(36)}</span><div class="btxt">${html}</div></div>`;
// Más de tres opciones: lista desplegable (una sola acción). Hasta tres: fichas.
function gchips(f, items, sel){
  if(items.length>3) return `<select id="g-${f}">${items.map(([v,l])=>`<option value="${esc(v)}" ${String(sel)===String(v)?"selected":""}>${l}</option>`).join("")}</select>`;
  return `<div class="gchips">${items.map(([v,l])=>{ const on=String(sel)===String(v); return `<button type="button" class="gchip ${on?"on":""}" data-act="gPick" data-f="${f}" data-v="${esc(v)}" aria-pressed="${on}">${l}</button>`; }).join("")}</div>`; }
function gin(f, ph, o={}){ const v=S.guia.tmp[f]; return `<input id="g-${f}" class="${o.big?"gbig":""}" ${o.type?`type="${o.type}"`:""} ${o.money?'inputmode="numeric"':""} ${o.dec?'inputmode="decimal"':""} placeholder="${esc(ph)}" value="${esc(v==null?"":(o.money&&v!==""?numTxt(parseMoney(v)):v))}">`; }
const gq = (label, inner, hint) => { const id=(inner.match(/^\s*<(?:input|select)[^>]*id="(g-[^"]+)"/)||[])[1]; return `<div class="gq">${label?`<label class="glab"${id?` for="${id}"`:""}>${label}</label>`:""}${inner}${hint?`<p class="ghint">${hint}</p>`:""}</div>`; };
function gSync(){ if(!S.guia) return; document.querySelectorAll('[id^="g-"]').forEach(el=>{ S.guia.tmp[el.id.slice(2)] = el.type==="checkbox" ? el.checked : el.value; }); }
function preguntaAhorro(){
  const mm=S.months[thisMonth()]||{}, pct=+mm.metaAhorroPct||0, cc=mm.mes?calc(mm):{ingresos:0};
  const ops=[[0,"Por ahora no"],[5,"5%"],[10,"10%"],[15,"15%"],[20,"20%"]];
  return bub(`¡Ya casi! ¿Quieres apartar una parte de lo que te entra para <b>ahorrar cada mes</b>? La app la separa y no te la cuenta como plata para gastar.`)
    + `<div class="gchips" style="margin:0 0 6px 44px">${ops.map(([v,l])=>`<button type="button" class="gchip ${pct===v?"on":""}" data-act="gAhorroPct" data-v="${v}" aria-pressed="${pct===v}">${l}</button>`).join("")}</div>`
    + (pct>0 && cc.ingresos>0 ? `<p class="subtle" style="margin:0 0 10px 44px">Con ${pct}% apartas <b>${money(cc.ingresos*pct/100)}</b> al mes: <b>${money(cc.ingresos*pct/100*12)}</b> en un año.</p>` : pct===0 && mm.metaAhorroPct===0 ? `<p class="subtle" style="margin:0 0 10px 44px">Está bien. Lo cambias cuando quieras en Ajustes, Presupuesto.</p>` : "");
}
function ofrecerOcultar(tab){
  if(ocultas().includes(tab) || tieneDatos(tab)) return "";
  const n={ahorros:"Ahorros",metas:"Metas"}[tab]||tab;
  return bub(`¿Escondo la pestaña <b>${n}</b> para que no te ocupe espacio? Si luego la necesitas, está en Ajustes, Presupuesto.`)
    + `<div class="gbtns" style="margin-left:44px"><button class="btn small" data-act="gOcultar" data-v="${tab}">Sí, escóndela</button></div>`;
}
const gItem = (txt, coll, id) => `<div class="gitem"><span class="gok" aria-hidden="true">${ic("check")}</span><div class="gsum">${txt}</div><button class="icon-btn" data-act="gDel" data-c="${coll}" data-id="${id}" aria-label="Quitar ${txt.replace(/<[^>]+>/g,"").split(",")[0]}">${ic("cerrar")}</button></div>`;
const FREQ_ING=[["mensual","Mensual"],["quincenal","Quincenal"],["semanal","Semanal"],["diario","Diario"],["unico","Una sola vez"]];
const FREQ_GAS=[["mensual","Mensual"],["quincenal","Quincenal"],["semanal","Semanal"],["bimestral","Cada 2 meses"],["semestral","Cada 6 meses"],["anual","Una vez al año"],["unico","Solo este mes"]];
const G_ING=["Sueldo","Trabajo extra","Negocio propio","Ventas","Arriendo que recibo","Pensión","Mesada o ayuda","Otro"];
const G_GAS=[["Arriendo","Vivienda"],["Servicios públicos","Servicios"],["Internet y celular","Servicios"],["Mercado","Mercado"],["Transporte","Transporte"],["Estudio","Educación"],["Salud","Salud"],["Suscripciones","Ocio"],["Ayuda a la familia","Familia"],["Otro","Otros"]];
const lastDayPrev = () => { const k=idxKey(mIdx(thisMonth())-1); return `${k}-${pad(daysIn(k))}`; };
function autoForm(paso){ const m=S.months[thisMonth()]; return paso==="ingresos"&&!m.ingresos.length ? "ingreso" : paso==="gastos"&&!m.gastos.length ? "gasto" : null; }
function gDefaults(kind){
  return {ingreso:{frec:"mensual",tipo:"fijo"}, gasto:{frec:"mensual",cat:"Otros"}, tarjeta:{clase:"Tarjeta de crédito",cuotas:"1",pagado:"no"},
    credito:{tipo:"Libre inversión",pagado:"no",cargosSi:"no",tipoTasa:"EA"}, debo:{fecha:todayISO(),forma:"unico",cargoTipo:"no",presu:false}, medeben:{fecha:todayISO(),forma:"unico",cargoTipo:"no",presu:false},
    ahorro:{tipo:"Cuenta de ahorros",apertura:todayISO()}, meta:{tipo:"Carro o moto",pago:"contado",cuentas:[]}}[kind]||{};
}
function vGuia(){
  const g=S.guia, paso=PASOS[g.paso], m=S.months[thisMonth()], n=nombreCorto(), t=g.tmp;
  const c=calc(m);
  const prog = g.paso>0 && g.paso<PASOS.length-1 && !g.form ? `<div class="gpasos"><div class="gbarra" aria-hidden="true">${["ingresos","gastos","deudas","ahorros","metas"].map((x,i)=>`<i class="${i+1<g.paso?"done":i+1===g.paso?"on":""}"></i>`).join("")}</div>
    <label class="gir"><span>Paso ${g.paso} de 5</span><select id="gPaso" aria-label="Ir a otro paso de la guía">${["ingresos","gastos","deudas","ahorros","metas"].map((x,i)=>`<option value="${i+1}" ${i+1===g.paso?"selected":""}>${PASO_L[x]}</option>`).join("")}</select></label></div>` : "";
  const saltar = `<button class="linkbtn" data-act="gNext">Saltar este paso</button>`;
  const otro = (pregunta, kind, no) => `${bub(pregunta)}<div class="gbtns"><button class="btn primary" data-act="gForm" data-v="${kind}">Sí, agregar otro</button><button class="btn" data-act="gDone">${no}</button></div>`;
  const cont = label => `<div class="gbtns"><button class="btn primary big" data-act="gNext">${label}</button></div>`;
  const cancelar = `<button class="btn ghost" data-act="gCancel">Cancelar</button>`;
  const ok = g.justSaved ? "¡Guardado! " : "Esto es lo que ya tienes. ";
  let body="";
  if(paso==="hola"){
    body = bub(`¡Hola${n?", "+n:""}! Soy <b>Libra</b>, tu guía. Te hago unas preguntas cortas para armar tu presupuesto. Son unos 5 minutos y <b>todo se guarda solo</b>.`)
      + bub(`¿Empezamos?`)
      + `<div class="gbtns"><button class="btn primary big" data-act="gNext">¡Sí, empecemos!</button><button class="btn" data-act="gExit">Ahora no, lo hago después</button></div>`;
  } else if(paso==="ingresos"){
    const list = m.ingresos.length ? `<div class="glist">${m.ingresos.map(x=>gItem(`<b>${esc(x.nombre||"Ingreso")}</b>, ${money(x.monto)} ${FREQ_TXT(x.frec)}`,"ingresos",x.id)).join("")}</div>` : "";
    if(g.done) body = list + (m.ingresos.length ? bub(`¡Listo! Tus ingresos quedaron guardados.<br>En total te entran <b>${money(c.ingPlan)}</b> al mes.`) : bub(`Está bien. Puedes agregar tus ingresos después.`))
      + bub(`Si más adelante tienes otro, lo agregas en <b>Cuentas, Ingresos</b>.`) + cont("Seguir con mis gastos");
    else if(g.form){
      body = (m.ingresos.length ? list + bub("Perfecto. ¿Cuál es el otro ingreso?") : bub(`Empecemos por tus ingresos: tu sueldo o lo que más te entra.`))
      + `<div class="gform">
        ${gq("¿Qué es?", gchips("nombre",G_ING.map(x=>[x,x]),t.nombre))}
        ${t.nombre==="Otro"?gq("¿Cómo lo llamas?", gin("otro","Ej: Clases particulares")):""}
        ${gq("¿Cuánto recibes cada vez?", gin("valor","$ 0",{money:true,big:true}), "Si cambia cada mes, pon un valor aproximado.")}
        ${gq("¿Cada cuánto te llega?", gchips("frec",FREQ_ING,t.frec))}
        <div class="gbtns"><button class="btn primary big" data-act="gSave" data-v="ingreso">Guardar ingreso</button>${m.ingresos.length?cancelar:""}</div></div>` + (m.ingresos.length?"":saltar);
    } else body = list + otro(`${ok}¿Tienes otro ingreso? Por ejemplo, un trabajo extra o un arriendo.`,"ingreso","No, eso es todo");
  } else if(paso==="gastos"){
    const list = m.gastos.length ? `<div class="glist">${m.gastos.map(x=>gItem(`<b>${esc(x.nombre||"Gasto")}</b>, ${money(x.monto)} ${FREQ_TXT(x.frec)}`,"gastos",x.id)).join("")}</div>` : "";
    if(g.done) body = list + (m.gastos.length ? bub(`¡Listo! Tus gastos fijos quedaron guardados.<br>Suman <b>${money(c.gasTotal)}</b> al mes.`) : bub(`Está bien, los puedes agregar después.`))
      + bub(`Si después recuerdas otro, lo agregas en <b>Cuentas, Egresos</b>.`) + cont("Seguir con mis deudas");
    else if(g.form){
      body = (m.gastos.length ? list + bub("¿Cuál es el otro gasto?") : bub(`¡Muy bien! Ahora tus <b>gastos fijos</b>: lo que pagas siempre, como el arriendo o los servicios.`) + bub(`Empecemos por el más grande.`))
      + `<div class="gform">
        ${gq("¿Qué es?", gchips("nombre",G_GAS.map(([x])=>[x,x]),t.nombre))}
        ${t.nombre==="Otro"?gq("¿Cómo lo llamas?", gin("otro","Ej: Gimnasio")):""}
        ${gq("¿Cuánto pagas cada vez?", gin("valor","$ 0",{money:true,big:true}))}
        ${gq("¿Cada cuánto lo pagas?", gchips("frec",FREQ_GAS,t.frec), ["semestral","anual","bimestral"].includes(t.frec)?"La app lo reparte mes a mes para que vayas apartando.":"")}
        <div class="gbtns"><button class="btn primary big" data-act="gSave" data-v="gasto">Guardar gasto</button>${m.gastos.length?cancelar:""}</div></div>` + (m.gastos.length?"":saltar);
    } else body = list + otro(`${ok}¿Tienes otro gasto fijo?`,"gasto","No, eso es todo");
  } else if(paso==="deudas"){
    const items = [
      ...S.perfil.tarjetas.map(x=>gItem(`<b>${esc(x.nombre||"Tarjeta")}</b>, ${esc(x.clase||"Tarjeta de crédito")}`,"tarjetas",x.id)),
      ...S.perfil.creditos.map(x=>gItem(`<b>${esc(x.nombre||"Crédito")}</b>, ${(+x.cuotaReal)?`pagas ${money(x.cuotaReal)} al mes`:`${money(x.valor)}`}`,"creditos",x.id)),
      ...(S.perfil.prestamos||[]).map(x=>gItem(`${x.dir==="debo"?"Le debes a":"Te debe"} <b>${esc(x.persona||"alguien")}</b>, ${money(x.valor)}`,"prestamos",x.id))];
    const list = items.length ? `<div class="glist">${items.join("")}</div>` : "";
    if(g.done) body = list + (items.length ? bub(`¡Listo! Tus deudas quedaron guardadas.`) : bub(`¡Qué bien, sin deudas!`))
      + bub(`Si más adelante tienes una deuda o le prestas plata a alguien, la agregas en <b>Deudas</b>.`) + cont("Seguir con mis ahorros");
    else if(g.form==="tarjeta") body = list + bub(`Cuéntame de tu tarjeta. Si tienes el extracto a la mano, mejor; si no, pon valores aproximados.`) + `<div class="gform">
        ${gq("¿Cómo la identificas?", gin("nombre","Ej: Visa Bancolombia"))}
        ${gq("¿Qué es?", gchips("clase",[["Tarjeta de crédito","Tarjeta de crédito"],["Cupo en almacén o app","Cupo de almacén o app"],["Crédito rotativo","Crédito rotativo"]],t.clase))}
        ${gq("¿Cuánto debes hoy en total?", gin("debe","$ 0",{money:true,big:true}), "Si no debes nada, déjalo vacío.")}
        ${gq("¿En cuántas cuotas lo estás pagando?", gin("cuotas","1",{money:true}), "Si son varias compras, pon un promedio. Luego anotas cada compra en Deudas, Tarjetas.")}
        ${gq("¿Qué tasa de interés cobra? (% E.A.)", gin("tasa","Ej: 28,5",{dec:true}), "Sale en tu extracto como “tasa E.A.”. Si no la sabes, déjala vacía y la completas después.")}
        ${gq("¿Cuánto es el cupo total?", gin("cupo","$ 0",{money:true}), "Opcional. Sirve para saber cuánto cupo te queda.")}
        ${gq("¿Cuánto te cobran de cuota de manejo al mes?", gin("manejo","$ 0",{money:true}), "Opcional.")}
        ${gq("¿Qué día del mes la pagas?", gin("diaPago","Ej: 15",{money:true}), "Opcional. Te lo recuerdo en Hoy.")}
        ${gq("¿Ya hiciste el pago de este mes?", gchips("pagado",[["no","Todavía no"],["si","Sí, ya pagué"]],t.pagado))}
        <div class="gbtns"><button class="btn primary big" data-act="gSave" data-v="tarjeta">Guardar tarjeta</button>${cancelar}</div></div>`;
    else if(g.form==="credito"){
      const q=parseMoney(t.cuota), V=parseMoney(t.valor), nn=parseMoney(t.cuotas), car=t.cargosSi==="si"?parseMoney(t.seguro)+parseMoney(t.otros):0;
      const iInf = (t.tasa||"").trim()==="" && q>0 ? tasaDesdeCuota(V, nn, Math.max(0,q-car)) : null;
      body = list + bub(`Cuéntame de tu crédito. Si tienes el contrato o un extracto a la mano, mejor.`) + `<div class="gform">
        ${gq("¿Con quién es?", gin("nombre","Ej: Bancolombia, Davivienda, Claro…"))}
        ${gq("¿Qué tipo de crédito es?", gchips("tipo",[["Libre inversión","Libre inversión"],["Libre inversión con garantía de vivienda","Libre inversión con garantía de casa"],["Libre inversión con garantía de vehículo","Libre inversión con garantía de vehículo"],["Libranza","Libranza"],["Vehículo","Para comprar carro o moto"],["Vivienda (hipotecario o leasing)","Vivienda"],["Estudio","Estudio"],["Celular o equipo financiado","Celular o equipo"],["Compra a cuotas en almacén","Compra en almacén"],["Otro","Otro"]],t.tipo))}
        ${gq("¿Cuánto te prestaron?", gin("valor","$ 0",{money:true,big:true}), "El valor del crédito cuando te lo dieron.")}
        ${gq("¿En cuántas cuotas en total?", gin("cuotas","Ej: 60",{money:true}), "Todas, no solo las que faltan. Si no sabes, déjalo vacío y lo calculo con tu cuota y tu tasa.")}
        ${gq("¿Cuándo fue (o será) tu primera cuota?", gin("primerPago","",{type:"date"}), "Sale en tu contrato o en tu primer extracto. Con esta fecha sé en qué cuota vas.")}
        ${gq("¿Cuánto pagas cada mes en total?", gin("cuota","$ 0",{money:true}), "Lo que te sale en el extracto para pagar.")}
        ${gq("¿Dentro de ese pago te cobran seguro u otros cargos?", gchips("cargosSi",[["no","No"],["si","Sí"],["nose","No sé"]],t.cargosSi))}
        ${t.cargosSi==="si"?gq("¿Cuánto es el seguro al mes?", gin("seguro","$ 0",{money:true}), "Si tienes varios créditos con el mismo banco y el seguro se cobra en uno solo, ponlo solo en ese.")+gq("¿Algún otro cargo al mes? (comisión, administración…)", gin("otros","$ 0",{money:true}), "Opcional."):""}
        ${gq("¿Qué tasa de interés tiene?", gin("tasa","Ej: 26,67",{dec:true})+gchips("tipoTasa",[["EA","Efectiva anual (E.A.)"],["MV","Mensual (M.V.)"]],t.tipoTasa), iInf!==null?`Si no la sabes, déjala vacía: con lo que pagas, la tasa sería de unos <b>${pctTxt((Math.pow(1+iInf,12)-1)*100)}% E.A.</b> (${pctTxt(iInf*100)}% mensual).`:"Si no la sabes, déjala vacía y la calculo con lo que pagas.")}
        ${gq("¿Ya pagaste la cuota de este mes?", gchips("pagado",[["no","Todavía no"],["si","Sí, ya pagué"]],t.pagado))}
        <div class="gbtns"><button class="btn primary big" data-act="gSave" data-v="credito">Guardar crédito</button>${cancelar}</div></div>`;
    }
    else if(g.form==="debo"||g.form==="medeben"){
      const debo=g.form==="debo";
      body = list + bub(debo?`Cuéntame del préstamo. ¿A quién le debes y cómo quedaron de pagarle?`:`Anotemos quién te debe, para que no se te olvide cobrar.`) + `<div class="gform">
        ${gq(debo?"¿A quién le debes?":"¿Quién te debe?", gin("persona","Nombre"))}
        ${gq("¿Cuánto?", gin("valor","$ 0",{money:true,big:true}))}
        ${gq("¿Cuándo fue el préstamo?", gin("fecha","",{type:"date"}))}
        ${gq("¿Cómo se va a pagar?", gchips("forma",[["unico","Todo en una fecha"],["cuotas","En cuotas mensuales"],["libre","Sin fecha fija"]],t.forma))}
        ${t.forma==="unico"?gq("¿Qué día hay que pagar?", gin("fechaPago","",{type:"date"})):""}
        ${t.forma==="cuotas"?gq("¿En cuántas cuotas?", gin("cuotas","Ej: 3",{money:true}))+gq("¿Cuándo es la primera cuota?", gin("fechaPago","",{type:"date"}), "Las demás quedan cada mes, el mismo día."):""}
        ${gq(debo?"¿Te cobra algo adicional?":"¿Le cobras algo adicional?", gchips("cargoTipo",[["no","No, nada"],["fijo","Un valor fijo"],["pct","Un % cada mes"]],t.cargoTipo))}
        ${t.cargoTipo==="fijo"?gq("¿Cuánto adicional?", gin("cargo","$ 0",{money:true}), "Por ejemplo: te prestó 500.000 y le devuelves 550.000: pon 50.000."):""}
        ${t.cargoTipo==="pct"?gq("¿Qué porcentaje al mes?", gin("cargo","Ej: 5",{dec:true}), "Se calcula como interés simple sobre lo prestado, por cada mes."):""}
        ${gq("", `<label class="gcheck"><input type="checkbox" id="g-presu" ${t.presu?"checked":""}> ${debo?"Esta plata la voy a usar este mes (súmala a lo que me entra)":"Esta plata salió de mi presupuesto de este mes"}</label>`)}
        <div class="gbtns"><button class="btn primary big" data-act="gSave" data-v="${g.form}">Guardar</button>${cancelar}</div></div>`;
    } else body = list + (items.length ? bub(`${ok}¿Tienes otra deuda?`) : bub(`Ahora hablemos de deudas. ¿Tienes alguna? Elige el tipo y te pregunto lo necesario.`) + bub(`También puedes anotar si alguien te debe plata a ti.`))
      + `<div class="gchoices">
        <button class="gchoice" data-act="gForm" data-v="tarjeta">${ic("tarjeta")}<b>Tarjeta de crédito o cupo</b><small>Visa, Mastercard, cupos de almacén o apps</small></button>
        <button class="gchoice" data-act="gForm" data-v="credito">${ic("credito")}<b>Crédito en cuotas</b><small>Banco, libranza, carro, celular, estudio</small></button>
        <button class="gchoice" data-act="gForm" data-v="debo">${ic("prestamo")}<b>Le debo plata a alguien</b><small>Un amigo, un familiar, un compañero</small></button>
        <button class="gchoice" data-act="gForm" data-v="medeben">${ic("efectivo")}<b>Alguien me debe plata</b><small>Para acordarte de cobrar</small></button>
      </div><div class="gbtns"><button class="btn" data-act="gDone">${items.length?"Ya terminé con mis deudas":"No tengo deudas"}</button></div>`;
  } else if(paso==="ahorros"){
    const list = S.perfil.ahorros.length ? `<div class="glist">${S.perfil.ahorros.map(x=>gItem(`<b>${esc(x.nombre||x.tipo)}</b>, ${money(x.inicial)}`,"ahorros",x.id)).join("")}</div>` : "";
    const cdt=t.tipo==="CDT", efe=t.tipo==="Efectivo";
    if(g.done) body = list + (S.perfil.ahorros.length ? bub(`¡Listo! Tus ahorros quedaron guardados.`) : bub(`Está bien. Cuando empieces a ahorrar, lo agregas en <b>Ahorro</b>.`) + ofrecerOcultar("ahorros"))
      + (S.perfil.ahorros.length ? bub(`Cuando metas o saques plata, regístralo en <b>Ahorro</b> y la app calcula cuánto has ganado.`) : "") + cont("Seguir con mis metas");
    else if(g.form) body = list + bub(`Cuéntame de ese ahorro.`) + `<div class="gform">
        ${gq("¿Qué tipo de ahorro es?", gchips("tipo",[["Cuenta de ahorros","Cuenta de ahorros"],["Cajita o bolsillo","Cajita o bolsillo"],["CDT","CDT"],["Fondo o inversión","Fondo o inversión"],["Efectivo","Efectivo guardado"]],t.tipo))}
        ${gq("¿Cómo lo llamas?", gin("nombre", cdt?"Ej: CDT Davivienda":"Ej: Cajita del viaje"))}
        ${efe?"":gq("¿En qué banco o app?", gin("entidad","Ej: Nu, Nequi, Bancolombia"), "Opcional.")}
        ${gq(cdt?"¿De cuánto es el CDT?":"¿Cuánto tienes hoy ahí?", gin("valor","$ 0",{money:true,big:true}))}
        ${cdt?gq("¿Cuándo lo abriste?", gin("apertura","",{type:"date"}))+gq("¿A cuántos meses?", gin("plazo","Ej: 6",{money:true})):""}
        ${efe?"":gq("¿Cuánto rinde al año? (% E.A.)", gin("tasa","Ej: 9",{dec:true}), "Lo ves en tu banco o app. Si no sabes o no rinde, déjalo vacío.")}
        ${cdt?"":gq("¿Cuánto le piensas meter cada mes?", gin("aporte","$ 0",{money:true}), "Opcional. Se aparta de tu presupuesto como un compromiso.")}
        <div class="gbtns"><button class="btn primary big" data-act="gSave" data-v="ahorro">Guardar ahorro</button>${cancelar}</div></div>`;
    else body = list + (S.perfil.ahorros.length ? otro(`${ok}¿Tienes otro ahorro?`,"ahorro","No, eso es todo")
      : preguntaAhorro() + bub(`¿Y ya tienes plata ahorrada? Una cuenta de ahorros, una cajita en Nu o Nequi, un CDT…`) + `<div class="gbtns"><button class="btn primary" data-act="gForm" data-v="ahorro">Sí, agregar un ahorro</button><button class="btn" data-act="gDone">No tengo ahorros por ahora</button></div>`);
  } else if(paso==="metas"){
    const fc=fcOf(thisMonth());
    const list = S.perfil.metas.length ? `<div class="glist">${S.perfil.metas.map(x=>gItem(`<b>${esc(x.nombre||x.tipo)}</b>, ${money((+x.valor||0)*((+x.porcentaje||100)/100))}`,"metas",x.id)).join("")}</div>` : "";
    const viv=t.tipo==="Cuota inicial de vivienda", car=t.tipo==="Carro o moto", eme=t.tipo==="Fondo de emergencia";
    const sug = Math.round((c.gasTotal+c.tarComp+c.creComp+c.prestComp)*6/1000)*1000;
    if(g.done) body = list + (S.perfil.metas.length ? bub(`¡Listo! Tus metas quedaron guardadas. En <b>Ahorro, Metas</b> verás tu avance.`) : bub(`Está bien. Cuando tengas una meta, la agregas en <b>Ahorro, Metas</b>.`) + ofrecerOcultar("metas")) + cont("Ver mi presupuesto");
    else if(g.form) body = list + bub(`¡Me encanta! Cuéntame de tu meta.`) + `<div class="gform">
        ${gq("¿Para qué estás ahorrando?", gchips("tipo",TIPOS_META.map(x=>[x,x]),t.tipo))}
        ${gq("Ponle un nombre", gin("nombre", car?"Ej: Mi primera moto":viv?"Ej: Mi apartamento":"Ej: Viaje a Cartagena"))}
        ${gq(viv?"¿Cuánto vale la vivienda?":car?"¿Cuánto cuesta el vehículo?":"¿Cuánto necesitas?", gin("valor","$ 0",{money:true,big:true}), eme&&sug>0?`Te sugiero <b>${money(sug)}</b>: 6 meses de tus gastos fijos y deudas. <button class="btn small" data-act="gSug" data-v="${sug}">Usar este valor</button>`:"")}
        ${viv?gq("¿Qué porcentaje necesitas de cuota inicial?", gin("pct","30",{money:true}), "En Colombia suele ser el 30% (20% en vivienda de interés social)."):""}
        ${car?gq("¿Cómo lo vas a pagar?", gchips("pago",[["contado","De contado (todo)"],["fin","Financiado (solo la cuota inicial)"]],t.pago))+(t.pago==="fin"?gq("¿Qué porcentaje de cuota inicial?", gin("pct","30",{money:true}), "Los bancos suelen pedir entre 20% y 30%."):""):""}
        ${gq("¿Para cuándo la quieres?", gin("fecha","",{type:"month"}), "Opcional, pero te ayuda a saber cuánto ahorrar al mes.")}
        ${S.perfil.ahorros.length?gq("¿Qué ahorros son para esta meta?", `<div class="gchips">${S.perfil.ahorros.map(a=>{ const on=(t.cuentas||[]).includes(a.id); return `<button type="button" class="gchip ${on?"on":""}" data-act="gAcc" data-v="${a.id}" aria-pressed="${on}">${on?ic("check")+" ":""}${esc(a.nombre||a.tipo)}</button>`; }).join("")}</div>`, "Opcional. Así la app mide tu avance."):""}
        <div class="gbtns"><button class="btn primary big" data-act="gSave" data-v="meta">Guardar meta</button>${cancelar}</div></div>`;
    else body = list + (S.perfil.metas.length ? otro(`${g.justSaved?"¡Meta guardada! ":"Esto es lo que ya tienes. "}¿Tienes otra meta?`,"meta","No, eso es todo")
      : bub(`Por último: ¿estás ahorrando para algo en especial? Un carro, la cuota inicial de una casa, un viaje, un fondo para emergencias…`) + `<div class="gbtns"><button class="btn primary" data-act="gForm" data-v="meta">Sí, tengo una meta</button><button class="btn" data-act="gDone">Ahora no</button></div>`);
  } else {
    body = bub(`¡Listo${n?", "+n:""}! Ya armamos tu presupuesto.`)
      + `<div class="gfinal"><p>Hoy puedes gastar</p><div class="big num ${c.quedaHoy<0?"neg":""}">${money(c.quedaHoy)}</div><p class="subtle">Te quedan ${money(Math.max(0,c.libre-c.gastado))} libres para los ${c.rest} días que faltan del mes.</p>
        <div class="stats" style="margin-top:12px;text-align:left">
          <div class="stat"><div class="k">Te entra al mes</div><div class="v num ok">${money(c.ingresos)}</div></div>
          <div class="stat"><div class="k">Gastos fijos</div><div class="v num">${money(c.gasTotal)}</div></div>
          <div class="stat"><div class="k">Pagos de deudas este mes</div><div class="v num">${money(c.tarComp+c.creComp+c.prestComp)}</div></div>
          <div class="stat"><div class="k">Ahorrado</div><div class="v num ok">${money(c.ahorroTotal)}</div></div>
        </div></div>`
      + (c.libre<0 ? bub(`Ojo: tus compromisos superan lo que te entra por <b>${money(-c.libre)}</b>. Revisa tus gastos o deudas; en Hoy te lo recuerdo.`) : "")
      + bub(`Desde ahora solo tienes que <b>anotar lo que gastas</b>: en Hoy, toca Anotar.`)
      + bub(`¿Te faltó algo? Toca cualquier paso de arriba. La guía y las preguntas frecuentes están en Ajustes, Ayuda.`)
      + `<div class="gbtns"><button class="btn primary big" data-act="gFin">Ir a mi presupuesto</button></div>`;
  }
  return `<section class="panel guia">
    <div class="ghead">${g.paso>1&&g.paso<PASOS.length-1?`<button class="btn small" data-act="gIr" data-v="${g.paso-1}">${ic("izquierda")} Paso anterior</button>`:`<b>Guía paso a paso</b>`}<button class="btn small ghost" data-act="gExit">Salir de la guía</button></div>
    ${prog}<div class="gbody">${body}</div></section>`;
}
// Estado de la guía en el perfil: null = nunca la vio · {hecho:true} = terminada · {descartada:true} = no la quiere
// {hecho:false, paso:N} = la dejó a medias en el paso N (1 a 5)
const guiaPendiente = () => { const g=S.perfil.guia; return !!g && !g.hecho && !g.descartada; };
const pasoGuardado = () => { const g=S.perfil.guia; return guiaPendiente() && g.paso>=1 && g.paso<=5 ? g.paso : 0; };
function marcarPaso(n){
  const g=S.perfil.guia; if(g && g.hecho) return;
  if(n>=PASOS.length-1){ S.perfil.guia={hecho:true,fecha:todayISO()}; savePerfil(); return; }
  if(g && !g.descartada && g.paso===n) return;
  S.perfil.guia={hecho:false,paso:n}; savePerfil();
}
// ---------- Novedades: se muestran una vez por versión ----------
// Para anunciar mejoras nuevas: cambia NOVEDADES_ID y la lista. Quien ya usaba la app las ve una vez en Hoy.
// La más nueva va primero. Quien ya vio una versión, solo ve las que vinieron después.
const NOVEDADES_V = [
  {id:"2026-12-libra", items:[
    {k:"libra", i:"guia", t:"Conoce a Libra", d:"Tu guía: toca su carita arriba en cualquier pantalla.", a:"libra", b:"Abrir"},
    {k:"plan", i:"tarjeta", t:"Plan para salir de deudas", d:"Qué pagar primero y cuándo terminas.", a:"verPlan", b:"Ver"},
    {k:"repetidos", i:"repetir", t:"Lo que se anota solo", d:"Como lo de Didi cada día.", a:"goTab", v:"ingresos", b:"Ver"},
    {k:"fondo", i:"meta", t:"Fondo de emergencia", d:"3 meses de tus gastos, calculado por Libra.", a:"goTab", v:"metas", b:"Ver"},
    {k:"clave2", i:"candado", t:"Tu clave, a la vista", d:"En Ajustes, Clave y recordatorios: ponla, cámbiala o quítala.", a:"recordatorios", b:"Ver"}]},
  {id:"2026-12-libro", items:[
    {k:"paleta", i:"paleta", t:"Nueva cara: cuentas claras", d:"Colores de libro de cuentas, tu modo oscuro y cinco paletas más.", a:"apariencia", b:"Elegir"},
    {k:"nav", i:"cuentas", t:"Todo abajo, a un toque", d:"Hoy, Cuentas, Deudas, Ahorro y Ajustes. También puedes deslizar.", a:"goTab", v:"ingresos", b:"Ver"},
    {k:"anotar", i:"sumar", t:"Anotar, en un botón", d:"En Hoy toca Anotar: dilo o escríbelo y listo.", a:"vozFoco", b:"Probar"}]},
  {id:"2026-11-pagos", items:[
    {k:"pagar", i:"check", t:"Pagos del mes", d:"Desliza cada pago a la izquierda cuando lo hagas y mira cuánto te queda.", a:"verPagos", b:"Ver"},
    {k:"dedonde", i:"tabla", t:"¿De dónde sale “Hoy puedes gastar”?", d:"La cuenta paso a paso con tus números.", a:"novDeDonde", b:"Ver"},
    {k:"ocultar", i:"lista", t:"Esconde lo que no usas", d:"Si no tienes ahorros, metas o préstamos, esconde esas pestañas.", a:"help", v:"secciones", b:"Ver cómo"}]},
  {id:"2026-11-hoy", items:[
    {k:"resumen", i:"hoy", t:"Hoy, más claro", d:"Cuánto entra, cuánto sale y cuánto te queda en el mes.", a:"novArriba", b:"Ver"},
    {k:"totales", i:"grafica", t:"Egresos en un solo lugar", d:"Gastos fijos, tarjetas, créditos, préstamos y hormiga juntos.", a:"goTab", v:"gastos", b:"Ver"},
    {k:"desliza", i:"desliza", t:"Desliza entre pestañas", d:"Desliza el dedo a un lado para pasar a la siguiente.", a:"help", v:"desliza", b:"Ver cómo"}]},
  {id:"2026-11-tema", items:[
    {k:"bolita", i:"nube", t:"El puntito de guardado", d:"Arriba a la derecha: titila mientras guardo y queda quieto cuando todo está guardado.", a:"estado", b:"Ver"},
    {k:"tema", i:"luna", t:"Modo claro u oscuro", d:"Cámbialo en Ajustes.", a:"tema", b:"Cambiar"},
    {k:"instalar", i:"instalar", t:"La app como ícono", d:"Te muestro el paso a paso de tu navegador.", a:"instalar", b:"Ver cómo"}]},
  {id:"2026-11-voz", items:[
    {i:"microfono", t:"Dímelo y lo anoto", d:"Di “almuerzo 15 mil con la Nu” y entiendo el valor, la categoría y cómo pagaste.", k:"voz", a:"vozFoco", b:"Probar"},
    {i:"repetir", t:"Suscripciones", d:"Cuánto pagas al año y aviso antes de cada cobro.", k:"subs", a:"subVer", b:"Ver"},
    {i:"calendario", t:"Día de cobro en tus gastos fijos", d:"Ponles fecha y te aviso en Por pagar y en tu calendario.", a:"help", k:"dia", v:"gastos", b:"Ver cómo"}]},
  {id:"2026-11-clave", items:[
    {i:"candado", t:"Ponle clave a tu app", d:"De 4 o 6 números.", k:"clave", a:"clave", b:"Activar"},
    {i:"guia", t:"Guía más fácil", d:"Toca cualquier paso para volver a él.", k:"guia", a:"gAbrir", b:"Abrir guía"},
    {i:"tarjeta", t:"Compras a cuotas desde Hoy", d:"Di “tenis de 250 mil con la Nu a 6 cuotas”.", a:"help", k:"cuotas", v:"anotar", b:"Ver cómo"},
    {i:"grafica", t:"¿En qué se va tu plata?", d:"Por categoría, con topes que avisan al 80%.", k:"topes", a:"goTab", v:"gastos", b:"Ver"},
    {i:"calendario", t:"Tus pagos en el calendario", d:"Para que el celular te avise.", k:"cal", a:"cal", b:"Agregar"},
    {i:"copia", t:"Copia de seguridad", d:"Descarga tus datos y restáuralos si algo se borra.", a:"help", k:"copia", v:"copia", b:"Ver cómo"}]}
];
const NOVEDADES_ID = NOVEDADES_V[0].id;
function novedadesSinVer(){
  const visto = S.perfil && S.perfil.novedades, ix = NOVEDADES_V.findIndex(v=>v.id===visto);
  return (ix<0 ? NOVEDADES_V : NOVEDADES_V.slice(0,ix)).flatMap(v=>v.items);
}
const novedadesPendientes = () => !!S.perfil && S.perfil.novedades!==NOVEDADES_ID && !S.guia;
// ¿Ya usó esta novedad? Se marca sola como hecha
function novHecha(k){
  const p=S.perfil||{}, meses=Object.values(S.months), act=S.months[thisMonth()]||{gastos:[]};
  switch(k){
    case "clave": return !!p.pin;
    case "libra": return !!p.libraVisto;
    case "plan": try{ return +(p.planDeudas||{}).extra>0 || !!localStorage.getItem("pr:vioPlan"); }catch(_){ return false; }
    case "repetidos": return (p.repetidos||[]).length>0;
    case "fondo": return (p.metas||[]).some(x=>x.tipo==="Fondo de emergencia");
    case "clave2": return !!p.pin || !!p.vioClave;
    case "guia": return !!(p.guia && p.guia.hecho);
    case "cuotas": return meses.some(mm=>(mm.movs||[]).some(x=>+x.cuotas>1));
    case "topes": return Object.keys(p.topes||{}).length>0;
    case "cal": return !!p.calUsado;
    case "copia": return !!p.ultimaCopia;
    case "voz": return !!p.vozUsada;
    case "subs": return act.gastos.some(g=>g.cat==="Suscripciones" && +g.monto>0);
    case "dia": return act.gastos.some(g=>+g.dia>0 || g.proximo);
    case "tema": try{ return !!localStorage.getItem("pr:temaUsado"); }catch(_){ return false; }
    case "pagar": return Object.values(S.months).some(mm=>Object.keys(mm.pagados||{}).length) || S.perfil.pagos.some(x=>x.auto) || (S.perfil.prestamos||[]).some(p=>(p.pagos||[]).some(x=>x.auto));
    case "dedonde": try{ return !!localStorage.getItem("pr:vioDeDonde"); }catch(_){ return false; }
    case "ocultar": return (p.ocultas||[]).length>0 || ["prestamos","ahorros","metas"].every(t=>tieneDatos(t));
    case "resumen": try{ return !!localStorage.getItem("pr:vioResumen"); }catch(_){ return false; }
    case "anotar": return !!p.vozUsada;
    case "totales": try{ return !!localStorage.getItem("pr:vioTotales"); }catch(_){ return false; }
    case "desliza": try{ return !!localStorage.getItem("pr:deslizo") || !esCelular(); }catch(_){ return false; }
    case "bolita": try{ return !!localStorage.getItem("pr:bolita"); }catch(_){ return false; }
    case "instalar": return yaLaInstalo() || !esCelular();
    case "paleta": try{ return !!localStorage.getItem("pr:paleta"); }catch(_){ return false; }
    case "nav": try{ return !!localStorage.getItem("pr:vioNav") || !!localStorage.getItem("pr:deslizo"); }catch(_){ return false; }
  }
  return false;
}
const ordenNov = lista => { const r=[...lista.filter(n=>!novHecha(n.k)), ...lista.filter(n=>novHecha(n.k))]; r._ord=true; return r; };
const filasNovedades = (lista=NOVEDADES_V[0].items) => (lista._ord?lista:ordenNov(lista)).map((n,i)=>{ const h=novHecha(n.k);
  return `<div class="nov-it ${h?"hecha":""}"><span class="nov-i" aria-hidden="true">${ic(h?"check":n.i)}</span>
  <span class="nov-tx"><b>${n.t}</b><small>${h?"Ya lo usaste.":n.d}</small></span>
  ${h?`<span class="nov-ok">Hecho</span>`:`<button class="btn small" data-act="${n.a}"${n.v?` data-v="${n.v}"`:""} aria-label="${n.b}: ${n.t.replace(/[“”"]/g,"")}">${n.b}</button>`}</div>`; }).join("");
function novedadesCard(){
  if(!novedadesPendientes()) return "";
  const lista=novedadesSinVer(), hechas=lista.filter(n=>novHecha(n.k)).length;
  if(lista.length && hechas===lista.length){ S.perfil.novedades=NOVEDADES_ID; savePerfil(); setTimeout(()=>toast("Probaste todas las novedades."),300); return ""; }
  return `<div class="aviso nov" role="note">${ic("novedades")}<p>Hay ${lista.length-hechas} cosa${lista.length-hechas===1?"":"s"} nueva${lista.length-hechas===1?"":"s"}.</p>
    <button class="btn small" data-act="novVer">Ver</button><button class="icon-btn" data-act="novOk" aria-label="Cerrar novedades">${ic("cerrar")}</button></div>`;
}
function guiaBanner(){
  const av=(txt,btn,no)=>`<div class="aviso" role="note">${libra(30)}<p>${txt}</p>${btn}${no}</div>`;
  if(!S.perfil.guia) return av("¿Primera vez? Te guío para armar tu presupuesto.",`<button class="btn primary small" data-act="gStart">Empezar</button>`,`<button class="icon-btn" data-act="gNo" aria-label="No necesito la guía">${ic("cerrar")}</button>`);
  if(!guiaPendiente()) return "";
  const n=pasoGuardado();
  return av(n?`Te quedaste en <b>${PASO_L[PASOS[n]]}</b>. ¿Seguimos?`:"¿Terminamos de armar tu presupuesto?",`<button class="btn primary small" data-act="${n?"gSeguir":"gStart"}">Seguir</button>`,`<button class="icon-btn" data-act="gNo" aria-label="Ya no necesito la guía">${ic("cerrar")}</button>`);
}
// Un solo aviso a la vez en Hoy
function bannerUnico(){ return guiaBanner() || resumenCard() || novedadesCard() || instalarCard(); }
function guardarGuia(kind){
  const t=S.guia.tmp, m=S.months[thisMonth()], id=uid(), dia=Math.max(0,Math.min(31,parseMoney(t.diaPago)))||"";
  const nombreDe = def => (t.nombre==="Otro" ? (t.otro||"").trim() : (t.nombre||"").trim()) || def;
  if(kind==="ingreso"){
    const v=parseMoney(t.valor); if(!v) return "Escribe cuánto recibes.";
    m.ingresos.push({id,nombre:nombreDe("Ingreso"),monto:v,frec:t.frec||"mensual",tipo:t.varia===true?"variable":(t.tipo||"fijo")}); save(thisMonth()); return {ok:"Ingreso guardado"};
  }
  if(kind==="gasto"){
    const v=parseMoney(t.valor); if(!v) return "Escribe cuánto pagas.";
    const cat=(G_GAS.find(([x])=>x===t.nombre)||[0,"Otros"])[1];
    m.gastos.push({id,nombre:nombreDe("Gasto"),monto:v,frec:t.frec||"mensual",cat,tipo:"fijo",medio:"efectivo"}); save(thisMonth()); return {ok:"Gasto guardado"};
  }
  if(kind==="tarjeta"){
    const debe=parseMoney(t.debe), cuotas=Math.max(1,Math.round(parseMoney(t.cuotas)||1));
    const card={id,nombre:(t.nombre||"").trim()||t.clase||"Tarjeta",clase:t.clase||"Tarjeta de crédito",franquicia:"Otra",cupo:parseMoney(t.cupo),tasa:(t.tasa||"").trim()===""?"":parseNum(t.tasa),tipoTasa:"EA",sistema:"capital",manejo:parseMoney(t.manejo),cobraSiempre:true,planExtra:0,diaPago:dia,compras:[],minReal:{}};
    if(debe>0) card.compras.push({id:uid(),fecha:lastDayPrev(),desc:"Lo que debía al empezar",valor:debe,cuotas,primerCobro:t.pagado==="si"?nextMonth(thisMonth()):thisMonth()});
    S.perfil.tarjetas.push(card);
    if(t.pagado==="si"){ const st=cardState(card,ctx(),mIdx(thisMonth())); if(st.min>0.5) S.perfil.pagos.push({id:uid(),oblig:card.id,tipo:"pago",fecha:todayISO(),valor:Math.round(st.min)}); }
    savePerfil(); return {ok:"Tarjeta guardada"};
  }
  if(kind==="credito"){
    const valor=parseMoney(t.valor); if(!valor) return "Escribe cuánto te prestaron.";
    if(!t.primerPago) return "Escribe la fecha de tu primera cuota.";
    const q=parseMoney(t.cuota), n=parseMoney(t.cuotas)||"";
    if(!n && !q) return "Escribe en cuántas cuotas es, o cuánto pagas cada mes.";
    const cargos = t.cargosSi==="si";
    const cr={id,nombre:(t.nombre||"").trim()||t.tipo||"Crédito",tipo:t.tipo||"Libre inversión",valor,cuotas:n,tasa:(t.tasa||"").trim()===""?"":parseNum(t.tasa),tipoTasa:t.tipoTasa||"EA",sistema:"fija",
      primerPago:t.primerPago,cuotaReal:q,seguro:cargos?parseMoney(t.seguro):0,otros:cargos?parseMoney(t.otros):0,segIncl:true,planExtra:0,diaPago:dia||+t.primerPago.slice(8,10)};
    S.perfil.creditos.push(cr);
    const M0=mIdx(thisMonth()), st=creditState(cr,ctx(),M0);
    if(t.pagado==="si" && st.min>0.5) S.perfil.pagos.push({id:uid(),oblig:id,tipo:"pago",fecha:todayISO(),valor:Math.round(st.min)});
    savePerfil();
    const it=st.item, extras=[];
    if(it.inferida) extras.push(`Por lo que pagas, la tasa es de unos ${pctTxt(it.eaUsada)}% E.A.`);
    if(it.nCalc) extras.push(`Te faltan unas ${Math.max(0,it.fin-M0+1)} cuotas.`);
    if(t.cargosSi==="nose") extras.push("Si después ves seguro u otros cargos en tu extracto, agrégalos en Deudas, Créditos.");
    return {ok:"Crédito guardado", extra:extras.join(" ")};
  }
  if(kind==="debo"||kind==="medeben"){
    const valor=parseMoney(t.valor); if(!valor) return "Escribe cuánto fue el préstamo.";
    const forma=t.forma||"unico";
    if(forma!=="libre" && !t.fechaPago) return forma==="cuotas" ? "Escribe la fecha de la primera cuota." : "Escribe la fecha de pago.";
    const persona=(t.persona||"").trim()||"Alguien";
    const p={id,dir:kind,persona,motivo:"",valor,fecha:t.fecha||todayISO(),forma,fechaPago:forma==="libre"?"":t.fechaPago,cuotas:forma==="cuotas"?Math.max(1,Math.round(parseMoney(t.cuotas)||1)):1,
      cargoTipo:t.cargoTipo||"no",cargo:t.cargoTipo==="pct"?parseNum(t.cargo):parseMoney(t.cargo),pagos:[]};
    if(t.presu){ const mk=p.fecha.slice(0,7), md=S.months[mk]; if(md){ const mv={id:uid(),fecha:p.fecha,tipo:kind==="debo"?"ingreso":"gasto",monto:valor,desc:(kind==="debo"?"Préstamo de ":"Préstamo a ")+persona,cat:kind==="debo"?"Otro":"Otros",medio:"efectivo"}; md.movs.push(mv); p.movId=mv.id; save(mk); } }
    S.perfil.prestamos.push(p); savePerfil(); return {ok:"Préstamo guardado"};
  }
  if(kind==="ahorro"){
    const v=parseMoney(t.valor), cdt=t.tipo==="CDT"; if(!v) return cdt?"Escribe el valor del CDT.":"Escribe cuánto tienes.";
    if(cdt && !(parseMoney(t.plazo)>0)) return "Escribe a cuántos meses es el CDT.";
    S.perfil.ahorros.push({id,nombre:(t.nombre||"").trim()||t.tipo,tipo:t.tipo||"Cuenta de ahorros",entidad:(t.entidad||"").trim(),apertura:cdt?(t.apertura||todayISO()):todayISO(),inicial:v,
      tasa:(t.tasa||"").trim()===""?"":parseNum(t.tasa),aporte:cdt?0:parseMoney(t.aporte),plazo:cdt?parseMoney(t.plazo):"",retencion:cdt?4:0,saldoReal:0,fechaReal:"",meta:"",movs:[]});
    savePerfil(); return {ok:"Ahorro guardado"};
  }
  if(kind==="meta"){
    const v=parseMoney(t.valor); if(!v) return "Escribe cuánto cuesta lo que quieres.";
    const pct = t.tipo==="Cuota inicial de vivienda" ? (parseMoney(t.pct)||30) : (t.tipo==="Carro o moto" && t.pago==="fin" ? (parseMoney(t.pct)||30) : 100);
    S.perfil.metas.push({id,nombre:(t.nombre||"").trim()||t.tipo,tipo:t.tipo||"Otro",valor:v,porcentaje:pct,fecha:t.fecha||"",extra:0});
    (t.cuentas||[]).forEach(aid=>{ const a=S.perfil.ahorros.find(x=>x.id===aid); if(a) a.meta=id; });
    savePerfil(); return {ok:"Meta guardada"};
  }
  return "";
}
async function accionesNuevas(act,b,e,m){
  const g=S.guia;
  switch(act){
    case "unfold": ocultarToast(); S.open.add(b.dataset.id); render(); setTimeout(()=>{ const el=document.querySelector(`[data-fold="${CSS.escape(b.dataset.id)}"]`); if(el) el.scrollIntoView({block:"nearest"}); },0); return true;
    case "fold": S.open.delete(b.dataset.id); if(b.dataset.id.startsWith("r:")) generarRepetidos(); render(); if(S.repAviso){ toast(S.repAviso); S.repAviso=null; } else confirmSaved(b.dataset.l||"Guardado"); return true;
    case "recargar": location.reload(); return true;
    case "nvOk": versionVista(); S.dlg=null; if(S.perfil){ S.perfil.novedades=NOVEDADES_ID; savePerfil(); } render(); toast("¡Disfrútala! Libra te espera arriba si necesitas algo."); return true;
    case "libra": { const sv=b.querySelector(".libra"); if(sv){ sv.classList.remove("salta"); void sv.getBoundingClientRect(); sv.classList.add("salta"); } } S.help=null; S.dlg={kind:"libra"}; if(!S.perfil.libraVisto){ S.perfil.libraVisto=todayISO(); savePerfil(); } renderModal(); return true;
    case "estrategia": S.perfil.planDeudas={...(S.perfil.planDeudas||{}), estrategia:b.dataset.v==="bola"?"bola":"avalancha"}; S.pleg.plan=true; savePerfil(); render(); return true;
    case "verPlan": try{ localStorage.setItem("pr:vioPlan","1"); }catch(_){} S.dlg=null; S.help=null; renderModal(); S.pleg.plan=true; irATab(S.perfil.tarjetas.length||!S.perfil.creditos.length?"tarjetas":"creditos"); setTimeout(()=>{ const p=document.querySelector('[data-k="plan"]'); if(p) p.scrollIntoView({block:"start"}); },120); return true;
    case "verResumen": { const pk=b.dataset.v; S.perfil.resumenVisto=pk; savePerfil(); S.dlg=null; S.help=null; renderModal(); if(S.months[pk]) S.cur=pk; irATab("historial"); return true; }
    case "fijoSi": { const d=volverFijo(b.dataset.k); if(!d){ toast("Ya no encuentro ese cobro."); render(); return true; } render(); toast(`${d.nombre} quedó como gasto fijo de ${money(d.monto)} el día ${d.dia}.`); return true; }
    case "fijoNo": { S.perfil.noFijos=[...new Set([...(S.perfil.noFijos||[]), b.dataset.k])].slice(-200); savePerfil(); render(); toast("Listo, no te lo vuelvo a sugerir."); return true; }
    case "facHoy": { const f=$("#facFile"); if(f){ f.value=""; f.click(); } return true; }
    case "facAbrir": { const f=$("#facFile"); if(f){ f.value=""; f.click(); } return true; }
    case "facGuardar": {
      const monto=parseMoney($("#fac-monto").value); if(!monto){ $("#fac-monto").focus(); toast("Escribe el valor."); return true; }
      let fecha=$("#fac-fecha").value||todayISO(); let m=S.months[fecha.slice(0,7)], nota="";
      if(!m){ fecha=todayISO(); m=S.months[thisMonth()]; nota=" La fecha era de un mes que no tienes; la dejé hoy."; }
      const desc=$("#fac-desc").value.trim(), cat=$("#fac-cat").value, medio=($("#fac-medio")||{}).value||"efectivo";
      registrarMov(m,{fecha,tipo:"gasto",monto,desc,cat,medio,cuotas:1});
      S.dlg=null; renderModal(); render(); toast(`Guardé ${money(monto)}${desc?" en "+desc:""}.${nota}`); return true;
    }
    case "compartir": case "codigoCrear": case "codigoCopiar": case "codigoUnir": case "libroAbrir": case "libroSalir": case "miembroQuitar": return accionCompartir(act,b);
    case "pita": S.help=null; S.dlg={kind:"pita",h:b.dataset.v||"alcanza"}; renderModal(); return true;
    case "pitaK": { const d=S.dlg, k=b.dataset.v; let x=d.expr||"";
      if(k==="⌫") x=x.slice(0,-1); else if(k==="="){ const v=calcular(x); if(v!=null) x=String(v).replace(".",","); } else x=(x==="0"?"":x)+k;
      d.expr=x.slice(0,60); const p=$("#pi-pant"); if(p) p.textContent=d.expr||"0"; const r=$("#pitaRes"); if(r) r.innerHTML=pitaResultado(d); return true; }
    case "pitaAnotar": { const d=S.dlg; const v = d.h==="calc" ? calcular(d.expr||"") : parseMoney(d.a); if(!(v>0)){ toast("Primero haz la cuenta."); return true; }
      if(S.cur!==thisMonth()){ S.cur=thisMonth(); render(); }
      S.voz={texto:String(Math.round(v)),over:{},prev:{},abierto:"",modo:"gasto"}; S.dlg={kind:"anotar"}; renderModal(); setTimeout(()=>{ const i=$("#vozTxt"); if(i){ i.focus(); i.setSelectionRange(0,0); } },80); return true; }
    case "pitaMeta": { const d=S.dlg, A=parseMoney(d.a), B=Math.round(parseNum(d.b)); if(!(A>0)) return true;
      const f=new Date(); f.setMonth(f.getMonth()+Math.max(1,B||1)); const id=uid();
      S.perfil.metas.push({id,nombre:"Mi meta",tipo:"Otro",valor:A,porcentaje:100,fecha:`${f.getFullYear()}-${pad(f.getMonth()+1)}`,extra:0}); savePerfil();
      S.dlg=null; renderModal(); S.open.add("m:"+id); irATab("metas"); toast("Meta creada. Ponle nombre en Metas."); return true; }
    case "anioVer": S.dlg={kind:"anio",v:b.dataset.v}; renderModal(); return true;
    case "anio": S.help=null; S.dlg={kind:"anio",v:"12"}; renderModal(); return true;
    case "crearFondo": { const c0=calc(S.months[thisMonth()]||M()), v=Math.round(gastoMensual(c0)*3/10000)*10000; if(!v){ toast("Primero anota tus gastos fijos para calcularlo."); return true; }
      const id=uid(); S.perfil.metas.push({id,nombre:"Fondo de emergencia",tipo:"Fondo de emergencia",valor:v,porcentaje:100,fecha:idxKey(mIdx(thisMonth())+12),extra:0}); S.open.add("m:"+id); savePerfil(); S.dlg=null; renderModal();
      if(S.tab!=="metas") irATab("metas"); else render(); toast(`Creé tu fondo de emergencia: ${money(v)}, 3 meses de tus gastos. Elige qué ahorros suman.`); return true; }
    case "addRep": { const lado=b.dataset.v==="ingreso"?"ingreso":"egreso", id=uid();
      S.perfil.repetidos.push({id,nombre:"",monto:0,frec:"diario",tipo:lado==="ingreso"?"ingreso":"gasto",cat:lado==="ingreso"?"Trabajo extra":"Transporte",medio:"efectivo",desde:todayISO(),activo:true,ultimo:null});
      S.open.add("r:"+id); S.pleg["rep-"+lado]=true; savePerfil(); render(); const i=document.querySelector(`[data-b="repetidos|${id}|nombre|text"]`); if(i){ i.focus(); i.scrollIntoView({block:"center"}); } return true; }
    case "help": S.dlg=null; S.help=b.dataset.v||"todas"; renderModal(); return true;
    case "helpClose": if(S.dlg&&S.dlg.kind==="nuevaVersion") versionVista(); if(rec&&S.voz&&S.voz.escuchando) rec.stop(); S.help=null; S.dlg=null; S.confirmAll=false; S.confirmViejos=false; renderModal(); return true;
    case "anotar": S.help=null; S.dlg={kind:"anotar"}; renderModal(); setTimeout(()=>{ const i=$("#vozTxt"); if(i) i.focus({preventScroll:true}); },60); return true;
    case "deDonde": try{ localStorage.setItem("pr:vioDeDonde","1"); }catch(_){} S.dlg={kind:"dedonde"}; renderModal(); return true;
    case "verTodosMovs": S.movEditar=false; S.dlg={kind:"movs"}; renderModal(); return true;
    case "movEditar": S.movEditar=!S.movEditar; renderModal(); return true;
    case "mesSel": S.help=null; S.dlg={kind:"mes"}; renderModal(); return true;
    case "elegirMes": S.cur=b.dataset.v; S.confirmDel=false; S.dlg=null; render(); return true;
    case "verTodosPagos": S.verTodosPagos=!S.verTodosPagos; render(); return true;
    case "apariencia": case "presupuesto": case "recordatorios": case "datos": case "ayudas": S.help=null; S.confirmAll=false; S.confirmCuenta=false; S.verBorrar=false; S.dlg={kind:act}; renderModal(); return true;
    case "paleta": if(window.aplicarPaleta) window.aplicarPaleta(b.dataset.v); render(); return true;
    case "subAdd": { const m=S.months[S.cur]; const id=uid(); m.gastos.push({id,nombre:b.dataset.v||"",monto:0,frec:"mensual",cat:"Suscripciones",tipo:"fijo",medio:"efectivo",dia:""});
      S.open.add("g:"+id); save(); S.verSubs=true; render(); setTimeout(()=>{ const el=document.querySelector(`[data-fold="g:${id}"]`); if(el){ el.scrollIntoView({behavior:"smooth",block:"center"}); const i=el.querySelector(b.dataset.v?'[data-b$="|monto|money"]':'[data-b$="|nombre|text"]'); if(i){ i.focus({preventScroll:true}); if(i.select) i.select(); } } },60); return true; }
    case "subEditar": { const id=b.dataset.id; S.open.add("g:"+id); render(); setTimeout(()=>{ const el=document.querySelector(`[data-fold="g:${id}"]`); if(el) el.scrollIntoView({behavior:"smooth",block:"center"}); },60); return true; }
    case "vozFoco": S.tab="hoy"; S.dlg={kind:"anotar"}; render(); setTimeout(()=>{ const i=$("#vozTxt"); if(i) i.focus({preventScroll:true}); },60); return true;
    case "subVer": S.dlg=null; S.tab="gastos"; S.verSubs=true; render(); setTimeout(()=>{ const h=$(".susc-det"); if(h) h.scrollIntoView({behavior:"smooth",block:"start"}); },60); return true;
    case "tema": cambiarTema(); try{ localStorage.setItem("pr:temaUsado","1"); }catch(_){} render(); if(S.dlg&&S.dlg.kind==="apariencia") renderModal(); return true;
    case "estado": { const el=$("#status"), c=el?el.className:""; toast(c.includes("st-saving") ? "Estoy guardando tus cambios. El puntito queda quieto cuando termino." : c.includes("st-bad") ? estadoTxt : c.includes("st-warn") ? estadoTxt : "Todo guardado en tu cuenta. Cuando el puntito titila, estoy guardando.");
      try{ if(!localStorage.getItem("pr:bolita")){ localStorage.setItem("pr:bolita","1"); if(S.tab==="hoy" && $(".nov")) render(); } }catch(_){} return true; }
    case "instalar": S.menu=false; renderMenu(); S.help=null; S.dlg={kind:"instalar"}; renderModal(); return true;
    case "instLuego": try{ localStorage.setItem(LUEGO_KEY,String(Date.now())); }catch(_){} render(); toast("Está bien. Lo encuentras en Ajustes, Recordatorios y seguridad."); return true;
    case "instUnToque": { const ok=await instalarUnToque(); if(ok){ S.dlg=null; renderModal(); render(); toast("Listo: ya tienes la app en tu celular."); } else renderModal(); return true; }
    case "instNav": { const id=b.dataset.v; if(S.dlg) S.dlg.abierto=id;
      document.querySelectorAll(".nav-it").forEach(el=>{ const on = el.dataset.nav===id && !el.classList.contains("open"); el.classList.toggle("open", on); const h=el.querySelector(".nav-h"); if(h) h.setAttribute("aria-expanded", on); });
      const el=document.querySelector(`.nav-it[data-nav="${id}"]`); if(el && el.classList.contains("open")) setTimeout(()=>el.scrollIntoView({behavior:"smooth",block:"nearest"}),220);
      return true; }
    case "vozMic": vozEscuchar(); return true;
    case "vozTipo": { const v=vozEstado(), r=vozInterpretar(); if(r.tipo==="ingreso"){ v.abierto= v.abierto==="cat"?"":"cat"; vozPintar(); return true; } v.over.tipo = r.tipo==="hormiga"?"gasto":"hormiga"; delete v.over.cat; v.abierto=""; vozPintar(); return true; }
    case "vozModo": { const v=vozEstado(); v.modo=b.dataset.v; v.modoFijo=true; delete v.over.tipo; delete v.over.cat; v.abierto=""; const sec=$(".voz"); const m=S.months[thisMonth()]; if(sec&&m){ sec.outerHTML=dimelo(m); } const i=$("#vozTxt"); if(i) i.focus({preventScroll:true}); return true; }
    case "presupuestoPct": S.dlg={kind:"presupuesto"}; renderModal(); return true;
    case "vozTodos": { const v=vozEstado(); v.todos=true; vozPintar(); return true; }
    case "copias": S.help=null; S.dlg={kind:"copias"}; renderModal(); return true;
    case "copiaAutoUsar": { const l=copiasAuto(), c=l[+b.dataset.v]; if(!c){ toast("No encontré esa copia."); return true; } S.dlg=null; leerCopiaTexto(JSON.stringify(c.datos)); return true; }
    case "vozRapido": { const v=vozEstado(); v.texto=b.dataset.v+(/\d$/.test(b.dataset.v)?"":" "); v.over={}; if(b.dataset.cat){ v.over.tipo="hormiga"; v.over.cat=b.dataset.cat; } const i=$("#vozTxt"); if(i){ i.value=v.texto; } vozPintar();
      if(!/\d$/.test(b.dataset.v) && i){ i.focus(); i.setSelectionRange(i.value.length,i.value.length); } else { const ok=$('[data-act="vozOk"]'); if(ok) ok.focus({preventScroll:true}); } return true; }
    case "vozFecha": { const v=vozEstado(); v.abierto = v.abierto==="fecha"?"":"fecha"; vozPintar(); return true; }
    case "vozFechaOk": { const v=vozEstado(), f=($("#vozFechaIn")||{}).value; if(f && f.slice(0,7)===thisMonth() && f<=todayISO()) v.over.fecha=f; v.abierto=""; vozPintar(); return true; }
    case "vozMoneda": { const v=vozEstado(); v.abierto = v.abierto==="moneda"?"":"moneda"; vozPintar(); return true; }
    case "vozMonSel": { const v=vozEstado(), c=b.dataset.v; v.over.moneda=c; delete v.over.tasa; delete v.over.monto;
      if(c!=="COP" && !v.over.montoOrig){ const r0=vozInterpretar(); v.over.montoOrig=r0.montoOrig||r0.monto||0; }
      if(c==="COP"){ delete v.over.montoOrig; v.abierto=""; } vozPintar(); return true; }
    case "vozMonOk": { const v=vozEstado(), r0=vozInterpretar();
      const val=parseTasa(($("#vozMonVal")||{}).value), tasa=parseTasa(($("#vozMonTasa")||{}).value);
      if(val>0) v.over.montoOrig=val; if(tasa>0){ v.over.tasa=tasa; guardarTasaManual(r0.moneda,tasa); }
      delete v.over.monto; v.abierto=""; vozPintar(); return true; }
    case "vozCuotas": { const v=vozEstado(); v.abierto = v.abierto==="cuotas"?"":"cuotas"; vozPintar(); return true; }
    case "vozCuotasOk": { const v=vozEstado(), n=Math.round(parseNum(($("#vozCuotasIn")||{}).value)); if(n>=1&&n<=120) v.over.cuotas=n; v.abierto=""; vozPintar(); return true; }
    case "vozCat": { const v=vozEstado(); v.abierto = v.abierto==="cat"?"":"cat"; vozPintar(); return true; }
    case "vozCatSel": { const v=vozEstado(); v.over.cat=b.dataset.v; v.abierto=""; vozPintar(); return true; }
    case "vozMonto": { const v=vozEstado(); v.abierto = v.abierto==="monto"?"":"monto"; vozPintar(); return true; }
    case "vozMontoOk": { const v=vozEstado(), n=parseMoney(($("#vozMontoIn")||{}).value); if(n>0) v.over.monto=n; else delete v.over.monto; v.abierto=""; vozPintar(); return true; }
    case "vozDesc": { const v=vozEstado(); v.abierto = v.abierto==="desc"?"":"desc"; vozPintar(); return true; }
    case "vozDescOk": { const v=vozEstado(); v.over.desc=(($("#vozDescIn")||{}).value||"").trim(); v.abierto=""; vozPintar(); return true; }
    case "vozMedio": { const v=vozEstado(); v.abierto = v.abierto==="medio"?"":"medio"; vozPintar(); return true; }
    case "vozMedioSel": { const v=vozEstado(); v.over.medio=b.dataset.v; v.abierto=""; vozPintar(); return true; }
    case "vozBorrar": { if(rec&&S.voz&&S.voz.escuchando) rec.stop(); S.voz={texto:"",over:{},prev:{},abierto:"",modo:(S.voz&&S.voz.modo)||"gasto"}; const i=$("#vozTxt"); if(i){ i.value=""; i.focus(); } vozPintar(); return true; }
    case "vozOk": { const r=vozInterpretar(); if(!r.monto) return true; const m=S.months[thisMonth()]; if(!m) return true;
      const fecha = r.fecha && r.fecha.slice(0,7)===thisMonth() ? r.fecha : todayISO();
      S.voz={texto:"",over:{},prev:{},abierto:"",modo:S.voz.modo||"gasto"};
      if(S.dlg && S.dlg.kind==="anotar") S.dlg=null;
      if(!S.perfil.vozUsada){ S.perfil.vozUsada=todayISO(); savePerfil(); }
      registrarMov(m,{fecha,tipo:r.tipo,monto:r.monto,desc:r.desc,cat:r.cat,medio:r.medio,cuotas:r.cuotas,orig:r.moneda?{moneda:r.moneda,valor:r.montoOrig,tasa:r.tasa}:null}); return true; }
    case "novOk": S.perfil.novedades=NOVEDADES_ID; savePerfil(); S.dlg=null; { const el=$(".nov"); if(el){ el.classList.add("nov-sale"); setTimeout(render,230); } else render(); } toast("Puedes volver a verlas en Ajustes, Ayuda."); return true;
    case "novDeDonde": try{ localStorage.setItem("pr:vioDeDonde","1"); }catch(_){} S.tab="hoy"; S.dlg={kind:"dedonde"}; render(); return true;
    case "ocultarTab": ocultarTab(b.dataset.v); return true;
    case "mostrarTab": S.perfil.ocultas=(S.perfil.ocultas||[]).filter(t=>t!==b.dataset.v); savePerfil(); render(); toast("Listo, vuelve a verse."); return true;
    case "pgPagar": { const f=b.closest(".pg-it"); if(f){ f.classList.add("hecho"); const fg=f.querySelector(".pg-fg"); if(fg){ fg.style.transition="transform .22s ease"; fg.style.transform="translateX(-110%)"; } } setTimeout(()=>pagarItem(b.dataset.v,false),200); return true; }
    case "pgDeshacer": pagarItem(b.dataset.v,true); return true;
    case "verPagos": { if(S.dlg){ S.dlg=null; } if(S.tab!=="hoy"){ S.tab="hoy"; } render(); setTimeout(()=>{ const p=$(".pagos"); if(p){ p.scrollIntoView({behavior:"smooth",block:"start"}); p.classList.add("brilla"); setTimeout(()=>p.classList.remove("brilla"),1600); } },60); return true; }
    case "ahorroPct": S.dlg={kind:"presupuesto"}; renderModal(); setTimeout(()=>{ const i=$("#ajPct"); if(i) i.focus({preventScroll:true}); },80); return true;
    case "gAhorroPct": { const mm=S.months[thisMonth()]; if(mm){ mm.metaAhorroPct=+b.dataset.v||0; save(thisMonth()); } render(); return true; }
    case "gOcultar": ocultarTab(b.dataset.v,true); render(); toast("Listo, la escondí. Para verla otra vez: Ajustes, Presupuesto."); return true;
    case "novArriba": try{ localStorage.setItem("pr:vioResumen","1"); }catch(_){} S.dlg=null; S.tab="hoy"; render(); setTimeout(()=>{ const r=$(".libro")||$(".hero"); if(r){ r.scrollIntoView({behavior:"smooth",block:"center"}); r.classList.add("brilla"); setTimeout(()=>r.classList.remove("brilla"),1600); } },80); return true;
    case "novVer": S.help=null; S.dlg={kind:"novedades"}; renderModal(); return true;
    case "clave": S.help=null; S.dlg={kind:"clave"}; renderModal(); return true;
    case "claveLen": { const n=+b.dataset.v===6?6:4; S.dlg=null; renderModal(); flujoCrear(n,{alCancelar:()=>{ S.dlg={kind:"clave"}; renderModal(); }}); return true; }
    case "claveCambiar": S.dlg=null; renderModal(); verificarYLuego("Ingresa tu clave actual", ()=>{ S.dlg={kind:"clave",cambiando:true}; renderModal(); }); return true;
    case "claveQuitar": S.dlg=null; renderModal(); verificarYLuego("Ingresa tu clave para quitarla", ()=>{ S.perfil.pin=null; savePerfil(); render(); toast("Quitaste la clave. La app abre sin pedirla."); }); return true;
    case "privAcepto": S.perfil.privacidad={acepto:true,fecha:todayISO(),version:1,como:"aviso"}; savePerfil(); S.dlg=null; renderModal(); toast("Gracias. El aviso está en Ajustes, Tus datos."); return true;
    case "privNo": S.dlg=null; S.menu=false; await cerrarSesionSegura(); return true;
    case "privacidad": S.help=null; S.dlg={kind:"privacidad"}; renderModal(); return true;
    case "cal": S.help=null; S.dlg={kind:"calendario"}; renderModal(); return true;
    case "calTodo": { const evs=eventosCalendario(); if(!evs.length) return true; if(!S.perfil.calUsado){ S.perfil.calUsado=todayISO(); savePerfil(); } descargarArchivo("pagos-pecuniae-ratio.ics", icsTexto(evs), "text/calendar;charset=utf-8"); toast(`Descargaste ${evs.length} fecha${evs.length===1?"":"s"}. Ábrelo para agregarlas a tu calendario.`); return true; }
    case "copiaDescargar": descargarCopia(); if(S.dlg) renderModal(); return true;
    case "leerPDF": S.imp=null; S.dlg={kind:"importar"}; renderModal(); setTimeout(()=>{ const f=$("#impFile"); if(f){ f.value=""; f.click(); } },60); return true;
    case "copiaElegir": case "importarElegir": { const f=$("#impFile"); if(f){ f.value=""; f.click(); } return true; }
    case "importar": S.imp=null; S.help=null; S.dlg={kind:"importar"}; renderModal(); return true;
    case "importarOtro": S.imp=null; renderModal(); return true;
    case "importarOk": aplicarImportacion(); return true;
    case "plantillaXlsx": descargarArchivoBlob("plantilla-pecuniae-ratio.xlsx", escribirXLSX(hojasExport(true))); toast("Plantilla descargada. Llénala en Excel y luego impórtala aquí."); return true;
    case "exportXlsx": descargarArchivoBlob(`pecuniae-ratio-${todayISO()}.xlsx`, escribirXLSX(hojasExport(false))); toast("Descargaste tus datos en Excel. Puedes editarlos e importarlos otra vez."); return true;
    case "copiaRestaurar": if(S.dlg && S.dlg.kind==="restaurar") await restaurarCopia(); return true;
    case "gStart": S.help=null; S.menu=false; S.guia={paso:0,form:null,done:false,tmp:{}}; render(); window.scrollTo({top:0}); return true;
    case "gAbrir": { if(S.guia) return true; S.help=null; S.dlg=null; renderModal();
      const n = pasoGuardado() || (S.perfil.guia && S.perfil.guia.hecho ? 1 : 0);
      const g2={paso:n,form:n?autoForm(PASOS[n]):null,done:false,tmp:{}}; if(g2.form) g2.tmp=gDefaults(g2.form); S.guia=g2; S.tab="hoy"; render(); window.scrollTo({top:0}); return true; }
    case "gSeguir": { S.help=null; S.menu=false; const n=pasoGuardado()||1; const g2={paso:n,form:autoForm(PASOS[n]),done:false,tmp:{}}; if(g2.form) g2.tmp=gDefaults(g2.form); S.guia=g2; S.tab="hoy"; render(); window.scrollTo({top:0}); return true; }
    case "gNo": S.perfil.guia={hecho:false,descartada:true}; savePerfil(); render(); toast("Listo. La guía queda en Ajustes, Ayuda."); return true;
    case "gExit": { const ap=S.guia?S.guia.paso:0; S.guia=null; if(!S.perfil.guia) S.perfil.guia={hecho:false,paso:ap}; savePerfil(); S.tab="hoy"; render();
      if(!sinDatos()) toast(guiaPendiente()&&pasoGuardado() ? `Quedó guardado. Sigues en ${PASO_L[PASOS[pasoGuardado()]]} desde Ajustes, Ayuda.` : "Quedó guardado. Vuelve a la guía desde Ajustes, Ayuda."); return true; }
    case "addPPago": {
      const p=S.perfil.prestamos.find(x=>x.id===b.dataset.id); if(!p) return true;
      const v=parseMoney($(`#pp-${p.id}-valor`).value), fecha=$(`#pp-${p.id}-fecha`).value||todayISO(), chk=$(`#pp-${p.id}-presu`);
      if(!v){ $(`#pp-${p.id}-valor`).focus(); toast("Escribe el valor."); return true; }
      const pago={id:uid(),fecha,valor:v};
      if(chk && chk.checked){ const mk=fecha.slice(0,7), md=S.months[mk]; if(md){ const cobro=p.dir==="medeben"; const mv={id:uid(),fecha,tipo:cobro?"ingreso":"gasto",monto:v,desc:(cobro?"Cobro a ":"Pago a ")+(p.persona||"alguien"),cat:cobro?"Otro":"Otros",medio:"efectivo"}; md.movs.push(mv); pago.movId=mv.id; save(mk); } }
      p.pagos.push(pago); savePerfil(); render(); confirmSaved(`${p.dir==="medeben"?"Cobro":"Pago"} de ${money(v)} registrado`); return true;
    }
    case "gFin": S.perfil.guia={hecho:true,fecha:todayISO()}; savePerfil(); S.guia=null; S.tab="hoy"; try{localStorage.setItem("pd:tab","hoy");}catch(_){} render(); window.scrollTo({top:0}); return true;
  }
  if(!g || !act.startsWith("g")) return false;
  gSync(); g.justSaved=false;
  switch(act){
    case "gIr": { const n=Math.max(1,Math.min(PASOS.length-2,+b.dataset.v||1)); g.paso=n; g.done=false; g.tmp={}; g.form=autoForm(PASOS[n]); if(g.form) g.tmp=gDefaults(g.form); marcarPaso(n); break; }
    case "gNext": g.paso=Math.min(PASOS.length-1,g.paso+1); g.done=false; g.tmp={}; g.form=autoForm(PASOS[g.paso]); if(g.form) g.tmp=gDefaults(g.form); marcarPaso(g.paso); break;
    case "gDone": g.done=true; g.form=null; g.tmp={}; break;
    case "gForm": g.form=b.dataset.v; g.tmp=gDefaults(g.form); break;
    case "gCancel": g.form=null; g.tmp={}; break;
    case "gPick": g.tmp[b.dataset.f]=b.dataset.v; break;
    case "gAcc": { const l=g.tmp.cuentas||(g.tmp.cuentas=[]); const i=l.indexOf(b.dataset.v); if(i>=0) l.splice(i,1); else l.push(b.dataset.v); break; }
    case "gSug": g.tmp.valor=b.dataset.v; break;
    case "gSave": { const r=guardarGuia(b.dataset.v); if(typeof r==="string"){ if(r) toast(r); return true; } g.form=null; g.tmp={}; g.justSaved=true; render(); confirmSaved(r.ok, r.extra||""); window.scrollTo({top:0}); return true; }
    case "gDel": { const coll=b.dataset.c, id=b.dataset.id; const arr=PERFIL_COLLS.includes(coll)?S.perfil[coll]:S.months[thisMonth()][coll]; const i=arr.findIndex(x=>x.id===id); if(i>=0) arr.splice(i,1);
      if(coll==="tarjetas"||coll==="creditos") S.perfil.pagos=S.perfil.pagos.filter(p=>p.oblig!==id);
      if(coll==="metas") S.perfil.ahorros.forEach(a=>{ if(a.meta===id) a.meta=""; });
      saveFor(coll); toast("Quitado."); break; }
    default: return false;
  }
  render(); if(["gNext","gIr","gDone","gForm","gCancel"].includes(act)) window.scrollTo({top:0});
  return true;
}

// ---------- Acciones ----------
function ocultarToast(){ const el=$("#toast"); if(el){ el.hidden=true; } S.undo=null; clearTimeout(toast.t); }
function toast(msg,undoFn){
  const el=$("#toast"); el.innerHTML = `<span>${esc(msg)}</span>`+(undoFn?`<button data-act="undo">Deshacer</button>`:""); el.hidden=false;
  S.undo = undoFn||null; clearTimeout(toast.t); toast.t=setTimeout(()=>{el.hidden=true;S.undo=null;},5000);
}
const PERFIL_COLLS = ["tarjetas","creditos","pagos","tcompra","minReal","ahorros","metas","amov","prestamos","ppago","repetidos"];
function findColl(m,coll,id){
  if(coll==="ppago"){ const [pid,mid]=id.split(":"); const p=S.perfil.prestamos.find(x=>x.id===pid); return p?{arr:p.pagos,obj:p.pagos.find(x=>x.id===mid)}:{}; }
  if(coll==="amov"){ const [aid,mid]=id.split(":"); const a=S.perfil.ahorros.find(x=>x.id===aid); return a?{arr:a.movs,obj:a.movs.find(x=>x.id===mid)}:{}; }
  if(coll==="tcompra"){ const [tid,cid]=id.split(":"); const t=S.perfil.tarjetas.find(x=>x.id===tid); return t?{arr:t.compras,obj:t.compras.find(x=>x.id===cid)}:{}; }
  const arr = PERFIL_COLLS.includes(coll) ? S.perfil[coll] : m[coll]; return {arr, obj: arr ? arr.find(x=>x.id===id) : null};
}
const saveFor = coll => PERFIL_COLLS.includes(coll) ? savePerfil() : save();
function newMonth(auto){
  const ks = Object.keys(S.months).sort(); const last = ks[ks.length-1];
  let k = nextMonth(last);
  if(!S.months[thisMonth()] && thisMonth()>last) k = thisMonth();
  const src = S.months[last];
  const n = blankMonth(k);
  n.metaAhorroPct = src.metaAhorroPct;
  n.ingresos = src.ingresos.filter(x=>x.frec!=="unico").map(x=>({...x}));
  n.gastos = src.gastos.filter(x=>x.frec!=="unico").map(x=>({...x}));
  S.months[k]=n; S.cur=k; save(k);
  if(auto){ S.autoMes=k; return; }
  S.dlg=null; render(); toast(`Creaste ${monthName(k)}. Tus tarjetas, créditos y ahorros siguen solos.`);
}
function exportCSV(){
  const ks=Object.keys(S.months).sort();
  const lines=[["Mes","Ingresos","Compromisos en efectivo","Gasto del día","Gastos hormiga","Te sobró","Ahorrado","Deuda total","Intereses del mes"].join(";")];
  ks.forEach(k=>{ const x=calc(S.months[k]); lines.push([monthName(k),x.ingresos,x.compromisos,x.gastado,x.hormiga,x.ahorroReal,x.ahorroTotal,x.deudaTotal,x.interesesMes].map(v=>typeof v==="number"?Math.round(v):v).join(";")); });
  lines.push(""); lines.push(["Mes","Fecha","Tipo","Descripción","Categoría","Valor"].join(";"));
  ks.forEach(k=>S.months[k].movs.forEach(x=>lines.push([monthName(k),x.fecha,x.tipo,(x.desc||"").replace(/;/g,","),x.cat,x.monto].join(";"))));
  const blob = new Blob(["\ufeff"+lines.join("\n")],{type:"text/csv;charset=utf-8"});
  const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="mi-presupuesto.csv"; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}

document.addEventListener("click",e=>{ if(S.perfil && !S.perfil.calUsado && e.target.closest && e.target.closest('a[href*="calendar.google.com"]')){ S.perfil.calUsado=todayISO(); savePerfil(); } },true);
document.addEventListener("click",async e=>{
  if(e.target.classList && e.target.classList.contains("modal")){ if(S.dlg&&S.dlg.kind==="privAcepta") return; if(rec&&S.voz&&S.voz.escuchando) rec.stop(); S.help=null; S.dlg=null; S.confirmAll=false; renderModal(); return; }
  if(!S.user){ if(e.target.closest('[data-act="helpClose"]')){ S.dlg=null; renderModal(); } return; }
  const tabBtn = e.target.closest("button[data-tab]");
  if(tabBtn && !S.guia){ irATab(tabBtn.dataset.tab); return; }
  const b = e.target.closest("[data-act]"); if(!b) return;
  const act=b.dataset.act, m=M();
  if(act==="logout"){ await cerrarSesionSegura(); return; }
  if(act==="verBorrar"){ S.verBorrar=true; renderModal(); const d=$('[data-act="delAll"]'); if(d) d.scrollIntoView({block:"nearest"}); return; }
  if(act==="delCuenta"){
    if(!S.confirmCuenta){ S.confirmCuenta=true; renderModal(); return; }
    S.confirmCuenta=false;
    if(!navigator.onLine){ renderModal(); toast("Conéctate a internet para borrar tu cuenta."); return; }
    await borrarCuenta(); return;
  }
  if(act==="delAll"){
    if(enLibroAjeno()) return;
    if(!S.confirmAll){ S.confirmAll=true; renderModal(); return; }
    for(const k of [...Object.keys(S.months),"perfil"]){ clearTimeout(pending.get(k)); pending.delete(k); try{ await deleteDoc(monthDoc(k)); }catch(err){ console.error(err); } }
    const k=thisMonth(); S.months={[k]:blankMonth(k)}; S.perfil=blankPerfil(); S.perfil.privacidad={acepto:true,fecha:todayISO(),version:1,como:"borrado"}; S.cur=k; S.dlg=null; S.confirmAll=false; save(k); savePerfil(); S.tab="hoy"; render(); toast("Borraste todos tus datos."); return;
  }
  if(await accionesNuevas(act,b,e,m)) return;
  if(act==="movTipo"){ S.movTipo=b.dataset.v; render(); return; }
  if(act==="hchip"){ const v=b.dataset.v; S.hcat = S.hcat===v ? "" : v; S.hval = S.hcat ? ultimoValor(v) : 0; render(); const i=$("#hq-monto"); if(i){ i.focus(); try{ i.select(); }catch(_){} } return; }
  if(act==="goTab"){ if(S.dlg||S.help){ S.dlg=null; S.help=null; renderModal(); } if(b.dataset.v===S.tab){ window.scrollTo({top:0,behavior:"smooth"}); return; } irATab(b.dataset.v); return; }
  if(act==="chip"){ const f=b.dataset.f; $("#"+f+"-desc").value=b.dataset.v; const sel=$("#"+f+"-cat"); if([...sel.options].some(o=>o.value===b.dataset.v)) sel.value=b.dataset.v; $("#"+f+"-monto").focus(); return; }
  if(act==="addMov"){
    const f=b.dataset.f, form=document.querySelector(`[data-form="${f}"]`), tipo=form.dataset.tipo;
    const monto=parseMoney($("#"+f+"-monto").value);
    if(!monto){ $("#"+f+"-monto").focus(); toast("Escribe el valor."); return; }
    const fecha = ($("#"+f+"-fecha")||{}).value || defDate(m);
    if(fecha.slice(0,7)!==m.mes){ toast(`La fecha debe ser de ${monthName(m.mes)}.`); return; }
    const medio = ($("#"+f+"-medio")||{}).value || "efectivo";
    const tarj = medio!=="efectivo" ? S.perfil.tarjetas.find(x=>x.id===medio) : null;
    const cw=$("#"+f+"-cuotasWrap"), cuotas = tipo==="gasto" && tarj && cw && !cw.hidden ? Math.max(1,Math.min(120,Math.round(parseNum($("#"+f+"-cuotas").value)||1))) : 1;
    if(f==="hq"){ S.hcat=""; S.hval=0; }
    registrarMov(m,{fecha,tipo,monto,desc:$("#"+f+"-desc").value.trim(),cat:$("#"+f+"-cat").value,medio,cuotas});
    const nf=$("#"+f+"-monto"); if(nf) nf.focus();
    return;
  }
  if(act==="add"){
    const c=b.dataset.c, id=uid();
    const d = { ingresos:{id,nombre:"",monto:0,frec:"mensual",tipo:"fijo"},
      gastos:{id,nombre:"",monto:0,frec:"mensual",cat:"Vivienda",tipo:"fijo",medio:"efectivo"},
      tarjetas:{id,nombre:"",clase:"Tarjeta de crédito",franquicia:"Visa",cupo:0,tasa:"",tipoTasa:"EA",sistema:"capital",manejo:0,cobraSiempre:true,planExtra:0,compras:[],minReal:{}},
      creditos:{id,nombre:"",tipo:"Libre inversión",valor:0,cuotas:12,tasa:"",tipoTasa:"EA",sistema:"fija",primerPago:"",cuotaReal:0,seguro:0,otros:0,segIncl:true,planExtra:0},
      ahorros:{id,nombre:"",tipo:"Cuenta de ahorros",entidad:"",apertura:todayISO(),inicial:0,tasa:"",aporte:0,plazo:"",retencion:0,saldoReal:0,fechaReal:"",meta:"",movs:[]},
      metas:{id,nombre:"",tipo:"Carro o moto",valor:0,porcentaje:100,fecha:"",extra:0},
      prestamos:{id,dir:b.dataset.v||"debo",persona:"",motivo:"",valor:0,fecha:todayISO(),forma:"unico",fechaPago:"",cuotas:2,cargoTipo:"no",cargo:0,pagos:[]} }[c];
    (PERFIL_COLLS.includes(c)?S.perfil:m)[c].push(d); S.open.add(({ingresos:"i",gastos:"g",tarjetas:"t",creditos:"c",ahorros:"a",metas:"m",prestamos:"p"})[c]+":"+id); saveFor(c); render();
    const inp=document.querySelector(`[data-b^="${c}|${id}|nombre"],[data-b^="${c}|${id}|persona"]`); if(inp){ inp.focus(); inp.scrollIntoView({block:"center"}); }
    return;
  }
  if(act==="addCompra"){
    const id=b.dataset.id, t=S.perfil.tarjetas.find(x=>x.id===id); if(!t) return;
    const valor=parseMoney($(`#nc-${id}-valor`).value), fecha=$(`#nc-${id}-fecha`).value, cuotas=Math.max(1,Math.round(parseNum($(`#nc-${id}-cuotas`).value)||1));
    if(!valor){ $(`#nc-${id}-valor`).focus(); toast("Escribe el valor de la compra."); return; }
    if(!fecha){ toast("Escribe la fecha de la compra."); return; }
    t.compras.push({id:uid(),fecha,desc:$(`#nc-${id}-desc`).value.trim(),valor,cuotas,primerCobro:""}); savePerfil(); render();
    toast(`Compra de ${money(valor)} a ${cuotas} cuota${cuotas===1?"":"s"} agregada.`); return;
  }
  if(act==="del"){
    const {arr,obj}=findColl(m,b.dataset.c,b.dataset.id); if(!arr||!obj) return;
    const c=b.dataset.c, ix=arr.indexOf(obj); arr.splice(ix,1);
    let quitados=[];
    if(c==="tarjetas"||c==="creditos"){ quitados=S.perfil.pagos.filter(p=>p.oblig===obj.id); S.perfil.pagos=S.perfil.pagos.filter(p=>p.oblig!==obj.id); }
    if(c==="metas"){ quitados=S.perfil.ahorros.filter(a=>a.meta===obj.id); quitados.forEach(a=>a.meta=""); }
    if(c==="ppago" && obj.movId) quitarMov(obj.movId);
    let ligado=null;
    if(c==="movs" && obj.compraId){ for(const t of S.perfil.tarjetas){ const i=t.compras.findIndex(x=>x.id===obj.compraId); if(i>=0){ ligado={arr:t.compras,ix:i,obj:t.compras[i]}; t.compras.splice(i,1); savePerfil(); break; } } }
    if(c==="tcompra" && obj.movId){ for(const k of Object.keys(S.months)){ const a2=S.months[k].movs, i=a2.findIndex(x=>x.id===obj.movId); if(i>=0){ ligado={arr:a2,ix:i,obj:a2[i],k}; a2.splice(i,1); save(k); break; } } }
    saveFor(c); render();
    toast(ligado?(c==="movs"?"Borrado, también de la tarjeta.":"Compra borrada, también de tus movimientos."):"Borrado.",()=>{ arr.splice(ix,0,obj); if(c==="metas") quitados.forEach(a=>a.meta=obj.id); else S.perfil.pagos.push(...quitados);
      if(ligado){ ligado.arr.splice(ligado.ix,0,ligado.obj); if(ligado.k) save(ligado.k); else savePerfil(); } saveFor(c); render(); });
    return;
  }
  if(act==="addPago"){
    const id=b.dataset.id, v=parseMoney($(`#pg-${id}-valor`).value), tipo=$(`#pg-${id}-tipo`).value, fecha=$(`#pg-${id}-fecha`).value||defDate(m);
    if(!v){ $(`#pg-${id}-valor`).focus(); toast("Escribe el valor del pago."); return; }
    S.perfil.pagos.push({id:uid(),oblig:id,tipo,fecha,valor:v}); savePerfil(); render();
    toast(`${tipo==="abono"?"Abono":"Pago"} de ${money(v)} registrado${fecha.slice(0,7)!==m.mes?` en ${monthName(fecha.slice(0,7))}`:""}.`); return;
  }
  if(act==="addAmov"){
    const id=b.dataset.id, a=S.perfil.ahorros.find(x=>x.id===id); if(!a) return;
    const v=parseMoney($(`#am-${id}-valor`).value), tipo=$(`#am-${id}-tipo`).value, fecha=$(`#am-${id}-fecha`).value||todayISO();
    if(!v){ $(`#am-${id}-valor`).focus(); toast("Escribe el valor."); return; }
    if(a.apertura && fecha<a.apertura){ toast("La fecha es anterior a la apertura de la cuenta."); return; }
    a.movs.push({id:uid(),fecha,tipo,valor:v}); savePerfil(); render(); toast(`${tipo==="retiro"?"Retiro":"Aporte"} de ${money(v)} registrado.`); return;
  }
  if(act==="assign"){
    const a=S.perfil.ahorros.find(x=>x.id===b.dataset.acc); if(!a) return;
    a.meta = a.meta===b.dataset.meta ? "" : b.dataset.meta; savePerfil(); render(); return;
  }
  if(act==="sugerirEmergencia"){
    const mt=S.perfil.metas.find(x=>x.id===b.dataset.id); if(!mt) return; const c=calc(M());
    mt.valor=Math.round(gastoMensual(c)*3/10000)*10000; mt.porcentaje=100; savePerfil(); render(); toast(`Meta: 3 meses de tus gastos (${money(mt.valor)}). Lo ideal es llegar a 6.`); return;
  }
  if(act==="setInicio"){ const v=$("#inicioMes").value; if(/^\d{4}-\d{2}$/.test(v)){ S.perfil.inicio=v; savePerfil(); render(); toast(`Se revisan tus pagos desde ${monthName(v)}.`); } return; }
  if(act==="undo"){ if(S.undo){ S.undo(); S.undo=null; } $("#toast").hidden=true; return; }
  if(act==="newMonth"){ newMonth(); return; }
  if(act==="goMonth"){ S.cur=b.dataset.v; S.tab="hoy"; render(); return; }
  if(act==="borrarMesesViejos"){
    const viejos=Object.keys(S.months).filter(k=>k<thisMonth());
    if(!viejos.length) return;
    if(!S.confirmViejos){ S.confirmViejos=true; renderModal(); return; }
    S.confirmViejos=false; copiaAuto(true);
    for(const k of viejos){ clearTimeout(pending.get(k)); pending.delete(k); delete S.months[k]; try{ await deleteDoc(monthDoc(k)); }catch(err){ console.error(err); } }
    if(S.perfil.inicio<thisMonth()){ S.perfil.inicio=thisMonth(); savePerfil(); }
    S.cur=thisMonth(); S.dlg=null; render();
    toast(`Borraste ${viejos.length===1?monthName(viejos[0]):viejos.length+" meses"}. Empiezas limpio en ${monthName(thisMonth())}.`); return;
  }
  if(act==="borrarEsteMes"){
    const k=b.dataset.v; if(!k || k>=thisMonth() || !S.months[k] || enLibroAjeno()) return;
    if(S.confirmMes!==k){ S.confirmMes=k; renderModal(); return; }
    S.confirmMes=null; copiaAuto(true); clearTimeout(pending.get(k)); pending.delete(k); delete S.months[k];
    try{ await deleteDoc(monthDoc(k)); }catch(err){ console.error(err); setStatus("No se pudo borrar el mes"); }
    const quedan=Object.keys(S.months).sort(); if(S.perfil.inicio<quedan[0]){ S.perfil.inicio=quedan[0]; savePerfil(); }
    if(S.cur===k) S.cur=S.months[thisMonth()]?thisMonth():quedan[quedan.length-1];
    render(); toast(`Borraste ${monthName(k)}.`); return;
  }
  if(act==="delMonth"){
    if(Object.keys(S.months).length<=1){ toast("Necesitas al menos un mes."); return; }
    if(!S.confirmDel){ S.confirmDel=true; render(); return; }
    const k=S.cur; if(k===thisMonth()){ toast("El mes actual no se puede borrar."); S.confirmDel=false; render(); return; } clearTimeout(pending.get(k)); pending.delete(k); delete S.months[k];
    deleteDoc(monthDoc(k)).catch(()=>setStatus("No se pudo borrar el mes"));
    S.confirmDel=false; const ks=Object.keys(S.months).sort(); S.cur=ks[ks.length-1]; render(); toast(`Borraste ${monthName(k)}.`); return;
  }
  if(act==="export"){ exportCSV(); return; }
});
document.addEventListener("change",async e=>{
  if(!S.user) return;
  if(S.guia && e.target.id==="gPaso"){ const n=Math.max(1,Math.min(PASOS.length-2,+e.target.value||1)), g=S.guia; gSync(); g.paso=n; g.done=false; g.tmp={}; g.form=autoForm(PASOS[n]); if(g.form) g.tmp=gDefaults(g.form); marcarPaso(n); render(); window.scrollTo({top:0}); return; }
  if(S.guia && e.target.id && e.target.id.startsWith("g-")){ gSync(); scheduleRender(); return; }
  if(e.target.id==="monthSel"){ S.cur=e.target.value; S.confirmDel=false; render(); return; }
  if(e.target.id==="avisosOn"){ const a=leerAjusteAvisos(); if(e.target.checked){ const ok=await pedirPermisoAvisos(); if(!ok){ e.target.checked=false; toast("Sin permiso de notificaciones no puedo avisarte. Actívalo en los ajustes del celular."); return; } }
    a.activos=e.target.checked; guardarAjusteAvisos(a); renderModal(); clearTimeout(avisoTimer); const r=await programarAvisos(eventosParaAvisos(), money); toast(a.activos?(r.n?`Listo: ${r.n} avisos programados.`:"Listo. Cuando tengas pagos con fecha, te aviso."):"Avisos apagados."); return; }
  if(e.target.id==="avisoAntes"||e.target.id==="avisoDia"){ const a=leerAjusteAvisos(); a[e.target.id==="avisoAntes"?"antes":"dia"]=+e.target.value; guardarAjusteAvisos(a); await programarAvisos(eventosParaAvisos(), money); toast("Hora de los avisos cambiada."); return; }
  if(e.target.id==="huellaOn"){ if(e.target.checked){ const ok=await activarHuella(); e.target.checked=ok; } else { try{ localStorage.removeItem("pr:huella"); }catch(_){} toast("Ya no se abre con huella."); } return; }
  if(e.target.id==="pitaHerr"){ const d=S.dlg; if(d&&d.kind==="pita"){ S.dlg={kind:"pita",h:e.target.value}; renderModal(); } return; }
  if(e.target.id==="facFile"){ const f=e.target.files&&e.target.files[0]; if(f) leerFacturaUI(f); return; }
  if(e.target.id==="impFile"){ const f=e.target.files&&e.target.files[0]; if(f) prepararImportacion(f); return; }
  if(e.target.dataset && e.target.dataset.imp && S.imp){ S.imp.sel[e.target.dataset.imp]=e.target.checked; return; }
  if(e.target.id && /-medio$/.test(e.target.id)){ const w=$("#"+e.target.id.replace(/-medio$/,"-cuotasWrap")); if(w) w.hidden = e.target.value==="efectivo"; return; }
  const bnd = e.target.dataset.b; if(!bnd) return;
  const [coll,id,field,type] = bnd.split("|"); const m=M();
  const val = type==="money" ? parseMoney(e.target.value) : (type==="num" ? (e.target.value.trim()===""?"":parseNum(e.target.value)) : e.target.value);
  if(coll==="meta"){ m[field]=val===""?0:val; save(); }
  else if(coll==="plan"){ S.perfil.planDeudas={...(S.perfil.planDeudas||{}), [field]:val||0}; S.pleg.plan=true; savePerfil(); }
  else if(coll==="tope"){ if(!S.perfil.topes) S.perfil.topes={}; if(val>0) S.perfil.topes[field]=val; else delete S.perfil.topes[field]; savePerfil(); }
  else if(coll==="minReal"){ const t=S.perfil.tarjetas.find(x=>x.id===id); if(!t) return; if(!t.minReal) t.minReal={};
    if(e.target.value.trim()==="") delete t.minReal[field]; else t.minReal[field]=val; savePerfil(); }
  else { const {obj}=findColl(m,coll,id); if(!obj) return; obj[field]= field==="cobraSiempre" ? (val!=="no") : field==="segIncl" ? (val==="si") : val;
    if(coll==="creditos" && field==="primerPago" && /^\d{4}-\d{2}-\d{2}$/.test(val)) obj.diaPago = +val.slice(8,10);
    if(coll==="metas" && field==="tipo"){ if(val==="Cuota inicial de vivienda" && (+obj.porcentaje===100||obj.porcentaje==="")) obj.porcentaje=30; if(val!=="Cuota inicial de vivienda" && val!=="Carro o moto" && +obj.porcentaje===30) obj.porcentaje=100; if(!obj.nombre) obj.nombre=val; }
    if(coll==="ahorros" && field==="tipo" && val==="CDT" && !obj.retencion) obj.retencion=4;
    if(coll==="repetidos"){ if(field==="activo") obj.activo = val!=="no"; if(field==="tipo") obj.cat = val==="hormiga" ? "Otro" : "Transporte"; if(["desde","frec","activo"].includes(field)) obj.ultimo=null; }
    saveFor(coll); }
  scheduleRender();
});
// Redibuja después de que el foco ya pasó al siguiente campo, y nunca con el dedo/clic presionado,
// para no perder lo que la persona está escribiendo ni el toque en un botón.
let pointerDown=false, needRender=false;
document.addEventListener("pointerdown",()=>{ pointerDown=true; },true);
document.addEventListener("pointerup",()=>{ pointerDown=false; if(needRender) setTimeout(flushRender,0); },true);
document.addEventListener("pointercancel",()=>{ pointerDown=false; if(needRender) setTimeout(flushRender,0); },true);
function scheduleRender(){ needRender=true; if(!pointerDown) setTimeout(flushRender,0); }
function flushRender(){
  if(!needRender || pointerDown) return; needRender=false;
  const a=document.activeElement;
  const key = a && a!==document.body ? (a.dataset && a.dataset.b ? `[data-b="${CSS.escape(a.dataset.b)}"]` : (a.id ? "#"+CSS.escape(a.id) : null)) : null;
  const val = key && a.value!==undefined && a.value!==a.defaultValue ? a.value : null; // solo si la persona escribió algo
  render();
  if(key){ const el=document.querySelector(key); if(el){ if(val!==null && el.value!==val && !(el.dataset.b && el.dataset.b.includes("|money"))) el.value=val; el.focus(); try{ const l=el.value.length; el.setSelectionRange(l,l); }catch(e){} } }
}
// ---------- Pestañas: tocar o deslizar como tarjetas ----------
const TABS = [["hoy","Hoy"],["ingresos","Ingresos"],["gastos","Egresos"],["historial","Meses"],["tarjetas","Tarjetas"],["creditos","Créditos"],["prestamos","Préstamos"],["ahorros","Ahorros"],["metas","Metas"],["ajustes","Ajustes"]];
const TAB_N = Object.fromEntries(TABS);
// Cinco secciones abajo; las que tienen varias pestañas muestran un selector arriba
const SECCIONES = [
  {id:"hoy", n:"Hoy", ic:"hoy", hojas:["hoy"]},
  {id:"cuentas", n:"Cuentas", ic:"cuentas", hojas:["ingresos","gastos","historial"]},
  {id:"deudas", n:"Deudas", ic:"deudas", hojas:["tarjetas","creditos","prestamos"]},
  {id:"ahorro", n:"Ahorro", ic:"ahorro", hojas:["ahorros","metas"]},
  {id:"mas", n:"Ajustes", ic:"ajustes", hojas:["ajustes"]},
];
const secDe = t => SECCIONES.find(s=>s.hojas.includes(t)) || SECCIONES[0];
const hojasVisibles = s => s.hojas.filter(t=>!ocultas().includes(t) || t===S.tab);
const ordenTabs = () => SECCIONES.flatMap(hojasVisibles);
function bnavHTML(){
  const vis=SECCIONES.filter(s=>hojasVisibles(s).length), act=secDe(S.tab), ult=S.ultima||{};
  return `<div class="bnav-in" style="--n:${vis.length}">${vis.map(s=>{ const on=s===act, hs=hojasVisibles(s); const t = on ? S.tab : (hs.includes(ult[s.id]) ? ult[s.id] : hs[0]);
    return `<button data-tab="${t}" ${on?'aria-current="page"':""}>${ic(s.ic)}<span>${s.n}</span></button>`; }).join("")}</div>`;
}
function subnavHTML(){
  const s=secDe(S.tab), hs=hojasVisibles(s);
  if(hs.length<2) return "";
  return `<div class="seg" role="tablist" aria-label="${s.n}">${hs.map(t=>`<button role="tab" data-tab="${t}" aria-selected="${t===S.tab}">${TAB_N[t]}</button>`).join("")}</div>`;
}
const OCULTABLES = {tarjetas:["tarjetas de crédito o cupos","tarjetas"],creditos:["créditos","creditos"],prestamos:["préstamos con amigos o familia","prestamos"],ahorros:["ahorros","ahorros"],metas:["metas planeadas","metas"]};
const tieneDatos = t => ((S.perfil||{})[OCULTABLES[t]?OCULTABLES[t][1]:""]||[]).length>0;
const ocultas = () => ((S.perfil&&S.perfil.ocultas)||[]).filter(t=>OCULTABLES[t]);
function revisarOcultas(){ if(!S.perfil||!S.perfil.ocultas) return; const antes=S.perfil.ocultas.length; S.perfil.ocultas=S.perfil.ocultas.filter(t=>!tieneDatos(t)); if(S.perfil.ocultas.length!==antes) savePerfil(); }
function bannerOcultar(tab){
  if(!OCULTABLES[tab] || tieneDatos(tab)) return "";
  const oc=ocultas().includes(tab);
  if(oc) return `<div class="oc-ban"><span>Esta pestaña está escondida. Si agregas algo, vuelve sola.</span><button class="btn small" data-act="mostrarTab" data-v="${tab}">Mostrarla</button></div>`;
  return `<div class="oc-ban"><span>¿No tienes ${OCULTABLES[tab][0]}? Puedes esconder esta pestaña.</span><button class="btn small" data-act="ocultarTab" data-v="${tab}">Esconder</button></div>`;
}
function ocultarTab(tab, silencio){
  if(!S.perfil.ocultas) S.perfil.ocultas=[];
  if(!S.perfil.ocultas.includes(tab)) S.perfil.ocultas.push(tab);
  savePerfil();
  if(S.tab===tab){ const s=secDe(tab), otra=s.hojas.find(t=>!ocultas().includes(t)); S.tab=otra||"hoy"; }
  if(!silencio){ render(); toast("La escondí. Para verla otra vez: Ajustes, Presupuesto."); }
}
function irATab(tab, dir=0){
  if(!tab || tab===S.tab) return;
  const orden=ordenTabs();
  if(!dir) dir = orden.indexOf(tab) > orden.indexOf(S.tab) ? 1 : -1;
  const antes=secDe(S.tab).id;
  S.tab=tab; S.confirmDel=false; S.firstTime=false; S.verTodosPagos=false;
  if(!S.ultima) S.ultima={}; S.ultima[secDe(tab).id]=tab;
  try{ localStorage.setItem("pd:tab",S.tab); if(tab==="gastos"||tab==="ingresos") localStorage.setItem("pr:vioTotales","1"); if(secDe(tab).id!==antes) localStorage.setItem("pr:vioNav","1"); }catch(_){}
  ocultarToast(); render(); window.scrollTo({top:0});
  const app=$("#app"); if(app && !matchMedia("(prefers-reduced-motion: reduce)").matches){ app.classList.remove("entra-izq","entra-der"); void app.offsetWidth; app.classList.add(dir>0?"entra-der":"entra-izq"); }
}
(()=>{ let x0=0,y0=0,t0=0,ok=false,dx=0,app=null;
  const NO="input,select,textarea,.pg-l,.vrap,.vchips,.vpick,.modal,#lock,.navs,.suscpop,.gchips,.scroll,table,.chart";
  document.addEventListener("touchstart",e=>{ if(!S.user || S.guia || e.touches.length!==1){ ok=false; return; }
    const t=e.target; ok = !!t.closest("#app") && !t.closest(NO); if(!ok) return;
    x0=e.touches[0].clientX; y0=e.touches[0].clientY; t0=Date.now(); dx=0; app=$("#app"); },{passive:true});
  document.addEventListener("touchmove",e=>{ if(!ok||!app) return; dx=e.touches[0].clientX-x0; const dy=e.touches[0].clientY-y0;
    if(Math.abs(dy)>Math.abs(dx)*0.8 && Math.abs(dy)>12){ ok=false; app.style.transform=""; return; }
    if(Math.abs(dx)>14) app.style.transform=`translateX(${dx*0.35}px)`; },{passive:true});
  document.addEventListener("touchend",()=>{ if(!app) return; const a=app; app=null; a.style.transition="transform .2s ease"; a.style.transform=""; setTimeout(()=>{ a.style.transition=""; },220);
    if(!ok) return; ok=false; if(Math.abs(dx)<70 || Date.now()-t0>900) return;
    const orden=ordenTabs(), i=orden.indexOf(S.tab), j=dx<0?i+1:i-1;
    if(j>=0 && j<orden.length){ try{ localStorage.setItem("pr:deslizo","1"); }catch(_){} irATab(orden[j], dx<0?1:-1); } },{passive:true});
})();

// Si la app estuvo más de unos minutos en segundo plano, vuelve a pedir la clave
document.addEventListener("toggle",e=>{ const d=e.target; if(!d.classList) return; if(d.dataset && d.dataset.k) S.pleg[d.dataset.k]=d.open; if(d.classList.contains("pg-hechos")) S.verPagados=d.open; if(d.classList.contains("susc-det")) S.verSubs=d.open; },true);
document.addEventListener("input",e=>{ if(e.target.id==="vozTxt"){ const v=vozEstado(); if(!e.target.value.trim()) v.over={}; else { delete v.over.monto; delete v.over.desc; } v.texto=e.target.value; v.abierto=""; vozPintar(); } });
document.addEventListener("keydown",e=>{ const OKS={vozMontoIn:"vozMontoOk",vozDescIn:"vozDescOk",vozFechaIn:"vozFechaOk",vozCuotasIn:"vozCuotasOk"}; if(OKS[e.target.id] && e.key==="Enter"){ e.preventDefault(); const b=$(`[data-act="${OKS[e.target.id]}"]`); if(b) b.click(); return; }
  if(e.target.id==="vozTxt" && e.key==="Enter"){ e.preventDefault(); const ok=$('[data-act="vozOk"]'); if(ok && !ok.disabled) ok.click(); } });
let ocultoEn=0;
document.addEventListener("visibilitychange",()=>{
  if(document.hidden){ ocultoEn=Date.now(); return; }
  if(S.user && S.perfil && S.perfil.pin && !tecladoAbierto() && ocultoEn && Date.now()-ocultoEn > MIN_FUERA*60000){ S.menu=false; renderMenu(); pedirClave(); }
});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape" && (S.help||S.dlg) && !(S.dlg&&S.dlg.kind==="privAcepta")){ if(rec&&S.voz&&S.voz.escuchando) rec.stop(); S.help=null; S.dlg=null; S.confirmAll=false; renderModal(); return; }
  if(e.key==="Enter" && e.target.id && e.target.id.startsWith("g-") && e.target.type!=="checkbox"){ const bt=document.querySelector('[data-act="gSave"]'); if(bt){ e.preventDefault(); bt.click(); } return; }
  if(e.key==="Enter" && e.target.closest("[data-form]")){ const f=e.target.closest("[data-form]").dataset.form; const btn=document.querySelector(`[data-act="addMov"][data-f="${f}"]`); if(btn) btn.click(); }
});

// ---------- App instalable (funciona sin internet) ----------
// ---------- Siempre la última versión ----------
// Al abrir, la app pide los archivos sin caché. Si sale una versión mientras está abierta:
// recién abierta, se recarga sola; si ya la estás usando, te avisa con un botón para actualizar.
// ---------- App nativa (Android / iPhone con Capacitor) ----------
// El inicio de sesión usa la pantalla nativa de Google del teléfono; la app web sigue usando la ventana de Google.
const Nativo = n => (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins[n]) || null;
async function credencialNativa(){
  const FA=Nativo("FirebaseAuthentication"); if(!FA) throw {code:"auth/native-missing"};
  const r=await FA.signInWithGoogle({ skipNativeAuth:true });
  const idToken=r && r.credential && r.credential.idToken; if(!idToken) throw {code:"auth/popup-closed-by-user"};
  return GoogleAuthProvider.credential(idToken, r.credential.accessToken||null);
}
async function entrarConGoogle(){ return NATIVA ? signInWithCredential(auth, await credencialNativa()) : signInWithPopup(auth, new GoogleAuthProvider()); }
function confirmarConGoogle(){ const u=auth.currentUser||S.user; return NATIVA ? credencialNativa().then(c=>reauthenticateWithCredential(u,c)) : reauthenticateWithPopup(u, new GoogleAuthProvider()); }
function colorBarraNativa(){
  const SB=Nativo("StatusBar"); if(!SB) return;
  try{ const bg=getComputedStyle(document.documentElement).getPropertyValue("--bg").trim()||"#0F1A14"; const oscuro=temaActual()==="dark";
    SB.setBackgroundColor({color:bg}).catch(()=>{}); SB.setStyle({style:oscuro?"DARK":"LIGHT"}).catch(()=>{}); }catch(_){}
}
if(NATIVA){
  document.documentElement.classList.add("nativa");
  const AppN=Nativo("App");
  const abrirAccion = url => { const a=String(url||"").replace(/^pecuniaeratio:\/\//,"").replace(/\/$/,""); if(!S.user||!S.perfil||!a) return false;
    S.help=null; if(S.tab!=="hoy") irATab("hoy");
    if(a==="anotar" && S.cur===thisMonth()){ S.dlg={kind:"anotar"}; renderModal(); }
    else { S.dlg=null; renderModal(); if(a==="pagos") setTimeout(()=>{ const p=$(".pagos"); if(p) p.scrollIntoView({block:"start",behavior:"smooth"}); },250); }
    return true; };
  window.__accionPendiente=null;
  if(AppN && AppN.addListener) AppN.addListener("appUrlOpen", ev=>{ if(!abrirAccion(ev&&ev.url)) window.__accionPendiente=ev&&ev.url; });
  if(AppN && AppN.getLaunchUrl) AppN.getLaunchUrl().then(r=>{ if(r&&r.url) window.__accionPendiente=r.url; }).catch(()=>{});
  window.__abrirAccion=abrirAccion;
  const LN=Nativo("LocalNotifications");
  if(LN && LN.addListener) LN.addListener("localNotificationActionPerformed", ()=>{ if(!S.user||!S.perfil) return; S.dlg=null; S.help=null; renderModal(); if(S.tab!=="hoy") irATab("hoy"); setTimeout(()=>{ const p=$(".pagos"); if(p) p.scrollIntoView({block:"start",behavior:"smooth"}); },250); });
  if(AppN) AppN.addListener("backButton", ()=>{
    if(tecladoAbierto && tecladoAbierto()) return;
    if(cerrarControl()) return;
    if(S.dlg || S.help || $("#modal .sheet")){ S.dlg=null; S.help=null; renderModal(); return; }
    if(S.tab!=="hoy"){ irATab("hoy"); return; }
    AppN.minimizeApp ? AppN.minimizeApp().catch(()=>AppN.exitApp()) : AppN.exitApp();
  });
  // Enlaces externos (calendario, ayuda): se abren en el navegador del teléfono
  document.addEventListener("click", e=>{ const a=e.target.closest && e.target.closest('a[href^="http"]'); if(!a) return; const B=Nativo("Browser"); if(!B) return; e.preventDefault(); B.open({url:a.href}).catch(()=>{ window.open(a.href,"_blank"); }); }, true);
  new MutationObserver(colorBarraNativa).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme","style","class"]});
  setTimeout(colorBarraNativa, 300);
}
if("serviceWorker" in navigator && !NATIVA){
  const T0=Date.now(), habia=!!navigator.serviceWorker.controller; let usada=false, recargando=false;
  document.addEventListener("pointerdown",()=>{ usada=true; },{capture:true,once:true});
  window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(reg=>{
    const revisar=()=>reg.update().catch(()=>{});
    document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="visible") revisar(); });
    setInterval(revisar, 20*60*1000);
  }).catch(()=>{}));
  navigator.serviceWorker.addEventListener("controllerchange",()=>{
    if(!habia || recargando) return;
    // Si esta página ya trae la versión nueva (se pidió sin caché), no hace falta recargar.
    fetch("sw.js",{cache:"no-store"}).then(r=>r.text()).then(t=>{
      const v=(t.match(/presupuesto-(v\d+)/)||[])[1]; if(!v || v===VERSION_APP) return;
      if(!usada || Date.now()-T0<12000){ recargando=true; try{ flushAll(); }catch(_){} location.reload(); return; }
      avisoActualizar();
    }).catch(()=>{});
  });
}
function avisoActualizar(){
  if($("#upd")) return;
  const d=document.createElement("div"); d.id="upd"; d.className="upd"; d.setAttribute("role","status");
  d.innerHTML=`${libra(34,"fiesta","vivo")}<p><b>¡Llegó una versión nueva!</b><span>Actualiza para estrenarla.</span></p><button class="btn primary small" id="updBtn">Actualizar</button>`;
  document.body.appendChild(d);
  d.querySelector("#updBtn").addEventListener("click",()=>{ try{ flushAll(); }catch(_){} location.reload(); });
}
// ---------- ¡Nueva versión! (una vez por versión, en cada dispositivo) ----------
const NUEVO = {v:"v40", items:[
  {i:"calculadora", t:"Conoce a Pita", d:"Toca a Libra arriba y luego «Pita hace la cuenta»: ¿me alcanza?, cuotas, dividir y más."},
  {i:"ayuda", t:"Libra te explica", d:"En cada pantalla, toca a Libra: te dice qué significa cada palabra."},
  {i:"borrar", t:"Borrar un mes es fácil", d:"Toca el mes arriba y, abajo, «Borrar» en el que no usaste."},
  {i:"escanear", t:"Escanea tus facturas", d:"En Hoy, al lado de Anotar: foto, imagen o PDF."},
  {i:"personas", t:"Comparte con tu familia", d:"En Ajustes, Compartir."}]};
function revisarVersionNueva(){
  let vista=null, viejo=false; try{ vista=localStorage.getItem("pr:versionVista"); viejo=!!vista || Object.keys(localStorage).some(k=>k.startsWith("pr:copias:")); }catch(_){ return; }
  const num=v=>+(String(v||"v0").replace(/\D/g,"")||0);
  // Solo sale si esta versión trae novedades (NUEVO.v) que aún no viste; los arreglos pequeños se actualizan en silencio.
  if(!viejo || num(vista)>=num(NUEVO.v) || S.guia || S.dlg || sinDatos()){ versionVista(); return; }
  S.nvAntes = num(vista)<31; S.dlg={kind:"nuevaVersion"};   // se marca como vista solo cuando la cierras, así una recarga no te la esconde
}
function versionVista(){ try{ localStorage.setItem("pr:versionVista", VERSION_APP); }catch(_){} }
function dlgNuevaVersion(){
  return `<div class="nv">
    <div class="nv-top"><span class="nv-conf" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>${libra(104,"fiesta","vivo")}</div>
    <span class="nv-pill">Versión ${VERSION_APP.slice(1)}</span>
    <h2 class="nv-t">¡Nueva versión!</h2>
    <p class="subtle nv-s">Esto es lo que trae:</p>
    <ul class="nv-l">${NUEVO.items.map(x=>`<li><span class="nv-i" aria-hidden="true">${ic(x.i)}</span><span><b>${x.t}</b><small>${x.d}</small></span></li>`).join("")}</ul>
    ${S.nvAntes?`<p class="subtle nv-antes">Y lo de las versiones anteriores: Libra, el plan para salir de deudas, lo que se anota solo, 42 paletas y que se actualiza sola.</p>`:""}
    <button class="btn primary big nv-ok" data-act="nvOk">¡A estrenar!</button>
  </div>`;
}
