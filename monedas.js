// Otras monedas: reconoce «20 dólares», «15,99 USD», «45 €» y convierte a pesos con la tasa del día (editable).
export const MONEDAS = [
  {c:"USD", n:"Dólar", s:"US$", re:/(?:d[oó]lar(?:es)?|usd|us\$|u\$s|\$\s?us)/i},
  {c:"EUR", n:"Euro", s:"€", re:/(?:euros?|eur|€)/i},
  {c:"MXN", n:"Peso mexicano", s:"MX$", re:/(?:pesos?\s+mexicanos?|mxn)/i},
  {c:"BRL", n:"Real", s:"R$", re:/(?:reales?|brl|r\$)/i},
  {c:"PEN", n:"Sol", s:"S/", re:/(?:soles?|pen\b|s\/)/i},
  {c:"CLP", n:"Peso chileno", s:"CLP", re:/(?:pesos?\s+chilenos?|clp)/i},
  {c:"ARS", n:"Peso argentino", s:"ARS", re:/(?:pesos?\s+argentinos?|ars\b)/i},
  {c:"GBP", n:"Libra", s:"£", re:/(?:libras?(?:\s+esterlinas?)?|gbp|£)/i},
  {c:"CAD", n:"Dólar canadiense", s:"CA$", re:/(?:d[oó]lar(?:es)?\s+canadienses?|cad\b)/i},
];
export const monedaPor = c => MONEDAS.find(m=>m.c===c);

// Busca un valor con moneda extranjera en la frase. Devuelve {moneda, valor, resto} o null
export function extraerMoneda(texto){
  const t=String(texto||"");
  // primero las de dos palabras (dólar canadiense) para que no gane «dólar»
  const orden=[...MONEDAS].sort((a,b)=>b.re.source.length-a.re.source.length);
  for(const m of orden){
    const num="(\\d{1,3}(?:[.\\s]\\d{3})+(?:,\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)";
    const r1=new RegExp(num+"\\s*(?:de\\s+)?"+m.re.source,"i"), r2=new RegExp(m.re.source+"\\s*"+num,"i");
    const x=r1.exec(t)||r2.exec(t); if(!x) continue;
    const crudo=x[1].replace(/\s/g,"");
    let valor;
    if(/,\d{1,2}$/.test(crudo)) valor=+crudo.replace(/\./g,"").replace(",",".");
    else if(/\.\d{3}(\.|$)/.test(crudo)) valor=+crudo.replace(/\./g,"");
    else valor=+crudo.replace(",",".");
    if(!(valor>0)) continue;
    return {moneda:m.c, valor, resto:(t.slice(0,x.index)+" "+t.slice(x.index+x[0].length)).replace(/\s+/g," ").trim()};
  }
  return null;
}

// Tasas: pesos colombianos por 1 unidad. Se guardan por día; la persona puede corregirlas.
const LLAVE="pr:tasas";
function leer(){ try{ return JSON.parse(localStorage.getItem(LLAVE)||"{}"); }catch(_){ return {}; } }
function escribir(o){ try{ localStorage.setItem(LLAVE,JSON.stringify(o)); }catch(_){} }
export function tasaGuardada(c){ const o=leer(); return o.manual&&o.manual[c] ? o.manual[c] : (o.cop&&o.cop[c]) || null; }
export function fechaTasas(){ return leer().fecha||null; }
export function guardarTasaManual(c,v){ const o=leer(); o.manual=Object.assign({},o.manual,{[c]:v}); escribir(o); }
export async function actualizarTasas(){
  const o=leer(), hoy=new Date().toISOString().slice(0,10);
  if(o.fecha===hoy && o.cop) return o.cop;
  const r=await fetch("https://open.er-api.com/v6/latest/COP",{cache:"no-store"});
  if(!r.ok) throw new Error("sin tasas");
  const j=await r.json(); if(!j || !j.rates) throw new Error("sin tasas");
  const cop={}; for(const m of MONEDAS){ const x=j.rates[m.c]; if(x>0) cop[m.c]=Math.round(1/x*100)/100; }
  escribir({...o, fecha:hoy, cop, manual:{}});   // la tasa nueva del día reemplaza las manuales
  return cop;
}
