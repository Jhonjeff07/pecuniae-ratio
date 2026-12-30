// Lee facturas y tirillas: código QR de la factura electrónica DIAN, texto de un PDF o texto leído de una foto.
// Todo pasa en el dispositivo. Devuelve {comercio, nit, fecha, total, categoria, fuente, cufe, confianza}.

const CADENAS = [
  // [nombre visible, expresión, categoría]
  ["D1",/\bD1\b|KOBA\s*COLOMBIA|TIENDAS\s*D1/i,"Mercado"],["Ara",/\bARA\b|JERONIMO\s*MARTINS/i,"Mercado"],
  ["Éxito",/EXITO|ÉXITO/i,"Mercado"],["Carulla",/CARULLA/i,"Mercado"],["Olímpica",/OL[IÍ]MPICA/i,"Mercado"],
  ["Jumbo",/\bJUMBO\b/i,"Mercado"],["Metro",/\bMETRO\b.*CENCOSUD|CENCOSUD/i,"Mercado"],["Alkosto",/ALKOSTO|COLOMBIANA\s*DE\s*COMERCIO/i,"Mercado"],
  ["Makro",/MAKRO/i,"Mercado"],["PriceSmart",/PRICESMART/i,"Mercado"],["Ísimo",/[IÍ]SIMO/i,"Mercado"],["Justo & Bueno",/JUSTO\s*&?\s*BUENO/i,"Mercado"],
  ["Surtimax",/SURTIMAX/i,"Mercado"],["Euro",/SUPERMERCADOS?\s*EURO|\bEURO\s*SUPERMERCADOS/i,"Mercado"],["Oxxo",/OXXO/i,"Mercado"],
  ["Farmatodo",/FARMATODO/i,"Salud"],["Cruz Verde",/CRUZ\s*VERDE/i,"Salud"],["Drogas La Rebaja",/REBAJA|COPSERVIR/i,"Salud"],
  ["Locatel",/LOCATEL/i,"Salud"],["Colsubsidio",/COLSUBSIDIO/i,"Salud"],["Pasteur",/PASTEUR/i,"Salud"],
  ["Terpel",/TERPEL/i,"Transporte"],["Primax",/PRIMAX/i,"Transporte"],["Biomax",/BIOMAX/i,"Transporte"],["Texaco",/TEXACO/i,"Transporte"],["Mobil",/\bMOBIL\b/i,"Transporte"],
  ["Esso",/\bESSO\b/i,"Transporte"],["Parqueadero",/PARQUEADERO|PARKING|CITY\s*PARKING/i,"Transporte"],
  ["EPM",/\bEPM\b|EMPRESAS\s*P[UÚ]BLICAS\s*DE\s*MEDELL/i,"Servicios"],["Enel",/ENEL|CODENSA/i,"Servicios"],["Vanti",/VANTI|GAS\s*NATURAL/i,"Servicios"],
  ["Acueducto",/ACUEDUCTO/i,"Servicios"],["Air-e",/\bAIR-E\b/i,"Servicios"],["Celsia",/CELSIA/i,"Servicios"],["Claro",/\bCLARO\b|COMCEL/i,"Servicios"],
  ["Movistar",/MOVISTAR|COLOMBIA\s*TELECOMUNICACIONES/i,"Servicios"],["Tigo",/\bTIGO\b|\bUNE\b\s*EPM/i,"Servicios"],["ETB",/\bETB\b/i,"Servicios"],["WOM",/\bWOM\b|PARTNERS\s*TELECOM/i,"Servicios"],
  ["Crepes & Waffles",/CREPES/i,"Ocio"],["El Corral",/EL\s*CORRAL/i,"Ocio"],["Frisby",/FRISBY/i,"Ocio"],["KFC",/\bKFC\b/i,"Ocio"],
  ["McDonald's",/MC\s*DONALD|MCDONALD|ARCOS\s*DORADOS/i,"Ocio"],["Juan Valdez",/JUAN\s*VALDEZ|PROCAFECOL/i,"Ocio"],["Starbucks",/STARBUCKS/i,"Ocio"],
  ["Presto",/\bPRESTO\b/i,"Ocio"],["Domino's",/DOMINO/i,"Ocio"],["Subway",/SUBWAY/i,"Ocio"],["Cine Colombia",/CINE\s*COLOMBIA/i,"Ocio"],["Cinemark",/CINEMARK/i,"Ocio"],
  ["Rappi",/RAPPI/i,"Ocio"],["Homecenter",/HOMECENTER|SODIMAC/i,"Hogar"],["Falabella",/FALABELLA/i,"Personal"],["Zara",/\bZARA\b/i,"Personal"],
  ["Panamericana",/PANAMERICANA/i,"Educación"],["Ktronix",/KTRONIX/i,"Personal"],["Flamingo",/FLAMINGO/i,"Personal"],["Dollarcity",/DOLLARCITY|DOLLAR\s*CITY/i,"Hogar"],
];
const PALABRAS_CAT = [
  [/RESTAURANTE|ASADERO|PIZZ|HAMBURGUES|BRASA|CAFE|PANADER|COMIDAS|BAR\b|HELADER|PASTELER/i,"Ocio"],
  [/DROGUER|FARMACIA|MEDIC|CL[IÍ]NICA|ODONTO|LABORATORIO/i,"Salud"],
  [/ESTACI[OÓ]N\s*DE\s*SERVICIO|GASOLINA|COMBUSTIBLE|ACPM|PEAJE|TAXI/i,"Transporte"],
  [/SUPERMERCADO|AUTOSERVICIO|MINIMERCADO|FRUVER|CARNES|TIENDA/i,"Mercado"],
  [/FERRETER|HOGAR|MUEBLES/i,"Hogar"],[/LIBRER|PAPELER|COLEGIO|UNIVERSIDAD/i,"Educación"],
];

const MESES = {ENE:1,FEB:2,MAR:3,ABR:4,MAY:5,JUN:6,JUL:7,AGO:8,SEP:9,SEPT:9,OCT:10,NOV:11,DIC:12,ENERO:1,FEBRERO:2,MARZO:3,ABRIL:4,MAYO:5,JUNIO:6,JULIO:7,AGOSTO:8,SEPTIEMBRE:9,OCTUBRE:10,NOVIEMBRE:11,DICIEMBRE:12};
const pad=n=>String(n).padStart(2,"0");

// Corrige lo que el reconocimiento de texto suele confundir dentro de números
function arreglarDigitos(s){ return s.replace(/(\d)\s+([.,]\d{3})(?!\d)/g,"$1$2").replace(/(\d[.,])\s+(\d{3})(?!\d)/g,"$1$2").replace(/(?<=[\d$.,\s])[Oo](?=[\d.,])|(?<=\d)[Oo]\b/g,"0").replace(/(?<=\d)[lI|](?=\d)/g,"1").replace(/(?<=\d)S(?=\d)/g,"5").replace(/(?<=\d)B(?=\d)/g,"8"); }

// "45.900" "45,900" "45.900,00" "45900.00" "$ 1.234.567" → número en pesos
export function numeroPesos(t){
  let s=String(t).replace(/[$\s]/g,"").replace(/COP/i,"");
  if(!/\d/.test(s)) return null;
  s=s.replace(/[^\d.,-]/g,"");
  const m=/^(-?)([\d.,]+)$/.exec(s); if(!m) return null; s=m[2];
  const ultP=s.lastIndexOf("."), ultC=s.lastIndexOf(",");
  let dec="";
  const sep = Math.max(ultP,ultC);
  if(sep>=0){ const cola=s.slice(sep+1); if(cola.length<=2 && s.length-cola.length-1>0 && (ultP>=0&&ultC>=0 || cola.length===2)){ dec=cola; s=s.slice(0,sep); } }
  const ent=s.replace(/[.,]/g,""); if(!ent) return null;
  const v=+(ent+(dec?"."+dec:"")); return isFinite(v)?v:null;
}
const RE_MONTO = /\$?\s*-?\d{1,3}(?:[.,\s]\d{3})+(?:[.,]\d{1,2})?|\$?\s*-?\d{4,9}(?:[.,]\d{1,2})?|\$\s*\d{1,3}(?:[.,]\d{1,2})?/g;
function montosEn(linea){ return [...arreglarDigitos(linea).matchAll(RE_MONTO)].map(x=>numeroPesos(x[0])).filter(v=>v!=null && v>=50 && v<1e9); }

export function fechaEn(texto, hoy=new Date()){
  const t=arreglarDigitos(texto.toUpperCase());
  const cands=[];
  const add=(y,m,d,peso)=>{ if(y<100) y+=2000; if(m<1||m>12||d<1||d>31||y<2015||y>hoy.getFullYear()+1) return; cands.push({f:`${y}-${pad(m)}-${pad(d)}`,peso}); };
  const lineas=t.split(/\n/);
  lineas.forEach((l,i)=>{
    const p = /RESOLU|AUTORIZ|VIGENCIA|HABILITA|RANGO|PREFIJO/.test(l) || /RESOLU|AUTORIZ|VIGENCIA/.test(lineas[i-1]||"") ? -5 : /VENC|L[IÍ]MITE|PAGUE\s*HASTA|PAGO\s*OPORTUNO|SUSPENSI|CORTE|PERIODO|HASTA/.test(l) ? -3 : (/FECHA|EMISI|EXPEDI|GENERA|FACTURA/.test(l) ? 2 : 0);
    for(const x of l.matchAll(/\b(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})\b/g)) add(+x[1],+x[2],+x[3],p+1);
    for(const x of l.matchAll(/\b(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})\b/g)) add(+x[3],+x[2],+x[1],p);
    for(const x of l.matchAll(/\b(\d{1,2})\s*(?:DE\s+)?([A-Z]{3,10})\.?\s*(?:DE\s+)?(\d{4})\b/g)){ const mm=MESES[x[2]]; if(mm) add(+x[3],mm,+x[1],p); }
    for(const x of l.matchAll(/\b([A-Z]{3,10})\.?\s+(\d{1,2}),?\s+(\d{4})\b/g)){ const mm=MESES[x[1]]; if(mm) add(+x[3],mm,+x[2],p); }
    if(i>60) return;
  });
  if(!cands.some(c=>c.peso>=2)){
    // Fechas mal leídas en el renglón FECHA (0 confundido con 8, 6 o 9): se prueban las correcciones posibles
    const CONF={"8":"0","6":"0","9":"0","3":"0","5":"6","7":"1","4":"0"};
    const variantes=t=>{ const out=[t]; for(let i=0;i<t.length;i++) if(CONF[t[i]]) out.push(t.slice(0,i)+CONF[t[i]]+t.slice(i+1)); return out; };
    lineas.forEach(l=>{ if(!/FECHA|EMISI|EXPEDI/.test(l) || /RESOLU|VENC|L[IÍ]MITE|HASTA/.test(l)) return;
      for(const x of l.matchAll(/\b(\d{1,4})[-\/.](\d{1,2})[-\/.](\d{2,4})\b/g)){
        const [a,b,c]=[x[1],x[2],x[3]]; const ymd=a.length===4;
        for(const A of variantes(a)) for(const B of variantes(b)) for(const C of variantes(c)){
          const y=ymd?+A:+C, m=+B, d=ymd?+C:+A; const n0=cands.length; add(y,m,d,2.5);
          if(cands.length>n0){ const dif=[A!==a,B!==b,C!==c].filter(Boolean).length; cands[cands.length-1].peso-=dif*0.5; } } }
      for(const x of l.matchAll(/\b(\d{1,2})\s*([A-Z]{3,10})\.?\s*(\d{4})\b/g)){ const mm=MESES[x[2]]; if(!mm) continue; for(const Y of variantes(x[3])) for(const D of variantes(x[1])) add(+Y,mm,+D,0.5); }
    });
  }
  if(!cands.length) return null;
  const hoyI=`${hoy.getFullYear()}-${pad(hoy.getMonth()+1)}-${pad(hoy.getDate())}`;
  cands.forEach(c=>{ if(c.f>hoyI) c.peso-=2; });
  cands.sort((a,b)=>b.peso-a.peso);
  return cands[0].f;
}

export function nitEn(texto){
  const m=/N\.?\s*I\.?\s*T\.?\s*[:.#]?\s*(\d{1,3}(?:[.\s]?\d{3}){2,3})\s*[-–]?\s*(\d)?/i.exec(arreglarDigitos(texto));
  if(!m) return null; return m[1].replace(/[.\s]/g,"")+(m[2]?"-"+m[2]:"");
}

export function totalEn(texto){
  const lineas=arreglarDigitos(texto).split(/\n/).map(l=>l.trim()).filter(Boolean);
  const cands=[];
  lineas.forEach((l,i)=>{
    const U=l.toUpperCase().replace(/[ÁÀ]/g,"A").replace(/[ÉÈ]/g,"E").replace(/[ÍÌ]/g,"I").replace(/[ÓÒ]/g,"O").replace(/[ÚÙ]/g,"U");
    let peso=0;
    if(/TOTAL\s*A\s*PAGAR|VALOR\s*A\s*PAGAR|NETO\s*A\s*PAGAR|TOTAL\s*PAGADO|TOTAL\s*A\s*CANCELAR|VALOR\s*TOTAL\s*A\s*PAGAR|PAGUE\s*ESTE\s*VALOR|TOTAL\s*FACTURA|VALOR\s*TOTAL|GRAN\s*TOTAL|TOTAL\s*COP/.test(U)) peso=6;
    else if(/\bTOTAL\b|\bTOTA[LI1]\b|\bT0TAL\b/.test(U)) peso=4;
    else if(/\bA\s*PAGAR\b|\bPAGAR\b/.test(U)) peso=3;
    if(!peso) return;
    if(/SUB\s*-?\s*TOTAL|TOTAL\s*(IVA|IMP|ITEMS?|ART|ARTICULOS|UNIDADES|DESC|AHORRO|BASE|CANT|PRODUCTOS|IMPUESTOS?|INC|RETE)|IVA\s|DESCUENTO|AHORRO|BASE\s*GRAV|CAMBIO|PROPINA\s*SUGERIDA|PUNTOS|SALDO\s*ANTERIOR|ABONO|CUOTA\s*MANEJO/.test(U)) peso-=5;
    if(peso<=0) return;
    let vals=montosEn(l);
    if(!vals.length && lineas[i+1]) vals=montosEn(lineas[i+1]).map(v=>v);   // el valor en la línea de abajo
    if(!vals.length) return;
    const v=Math.max(...vals);
    cands.push({v, peso:peso+(/\$/.test(l)?0.5:0)+i/Math.max(40,lineas.length)*0.6});
  });
  if(cands.length){
    cands.sort((a,b)=>b.peso-a.peso||b.v-a.v); let v=cands[0].v;
    // Revisión cruzada: el lector a veces confunde 0 con 6 u 8. Si el subtotal (+IVA o +propina) o lo pagado menos
    // el cambio dan un número casi igual pero más «redondo», ese es el total.
    const valorDe=re=>{ const l=lineas.find(x=>re.test(x.toUpperCase())); const m=l?montosEn(l):[]; return m.length?Math.max(...m):null; };
    const sub=valorDe(/SUB\s*-?\s*TOTAL/), iva=valorDe(/^\s*IVA|TOTAL\s*IVA/), prop=valorDe(/PROPINA/), efe=valorDe(/EFECTIVO|RECIBIDO|PAGA\s*CON/), cam=valorDe(/CAMBIO|VUELTAS|DEVUELTA/);
    const evid=[sub, sub&&prop?sub+prop:null, sub&&iva?sub+iva:null, efe&&cam?efe-cam:null].filter(x=>x&&x>0);
    const redondo=n=>{ let k=0, x=Math.round(n); while(x>0&&x%10===0&&k<4){ x/=10; k++; } return k; };
    const parecido=(a,b)=>{ const A=String(Math.round(a)), B=String(Math.round(b)); if(A.length!==B.length) return false; let d=0; for(let i=0;i<A.length;i++) if(A[i]!==B[i]) d++; return d>0&&d<=2; };
    if(Math.round(v)%50!==0) for(const e of evid) if(parecido(e,v) && redondo(e)>redondo(v) && Math.round(e)%50===0) v=e;
    // Si varias fuentes, corrigiendo dígitos confundibles al final, coinciden en un mismo valor, ese gana
    const variantesN=n=>{ const t=String(Math.round(n)), out=new Set([t]), L=t.length;
      const pos=[L-1,L-2,L-3].filter(i=>i>=0), conf=d=>"8693".includes(d);
      for(const i of pos) if(conf(t[i])) out.add(t.slice(0,i)+"0"+t.slice(i+1));
      for(const i of pos) for(const j of pos) if(i<j && conf(t[i]) && conf(t[j])) out.add(t.slice(0,i)+"0"+t.slice(i+1,j)+"0"+t.slice(j+1));
      return [...out].map(Number); };
    if(evid.some(e=>Math.round(e)===Math.round(v))) return Math.round(v);   // otra fuente confirma el total tal cual
    if(Math.round(v)%50===0) return Math.round(v);                           // un total redondo no se toca
    const fuentes=[v,...evid], apoyo=new Map();
    fuentes.forEach((f,k)=>variantesN(f).forEach(x=>{ if(!apoyo.has(x)) apoyo.set(x,new Set()); apoyo.get(x).add(k); }));
    let mejor=Math.round(v), ap=(apoyo.get(Math.round(v))||new Set()).size;
    for(const [x,ks] of apoyo) if(ks.size>=2 && ks.size>ap && ks.has(0)) { mejor=x; ap=ks.size; }
    return mejor;
  }
  // sin la palabra TOTAL: el valor más grande que aparezca con $ (no el NIT ni teléfonos)
  const conPeso=lineas.filter(l=>/\$/.test(l) && !/NIT|TEL|CEL|RESOL|CUFE|CUDE|AUTORIZ/i.test(l)).flatMap(montosEn);
  return conPeso.length ? Math.max(...conPeso) : null;
}

// Quita renglones basura que deja la foto (bordes, sombras): pocos caracteres normales o palabras sueltas raras
export function renglonesBuenos(texto){
  return String(texto||"").split(/\n/).filter(l=>{ const t=l.trim(); if(t.length<2) return false;
    const normales=(t.match(/[A-Za-zÁÉÍÓÚÑáéíóúñ0-9\s.,$#:\/&'-]/g)||[]).length; if(normales/t.length<0.85) return false;
    const palabras=t.split(/\s+/).filter(w=>/^[A-Za-zÁÉÍÓÚÑáéíóúñ&'.-]{3,}$/.test(w)||/\d/.test(w)); if(!palabras.length) return false;
    const cortas=t.split(/\s+/).filter(w=>/^[A-Za-z]{1,2}$/.test(w)).length; if(cortas>=3 && cortas>palabras.length) return false;
    return true; }).join("\n");
}
function pulirNombre(n){ return n.replace(/^[^A-Za-zÁÉÍÓÚÑáéíóúñ]+/,"").replace(/^([A-Za-zÁÉÍÓÚÑáéíóúñ]\s+)+/,"").replace(/(\s+[A-Za-zÁÉÍÓÚÑáéíóúñ]{1,2})+$/,"").replace(/[\s.-]+$/,"").trim(); }
export function comercioEn(texto){
  const r=comercioCrudo(texto); if(!r.conocido && r.nombre) r.nombre=pulirNombre(r.nombre); return r;
}
function comercioCrudo(texto){
  texto=renglonesBuenos(texto);
  // la marca que aparece primero (arriba de la tirilla) manda: «CARULLA» antes que la razón social «ALMACENES ÉXITO»
  let mejor=null;
  for(const [n,re,cat] of CADENAS){ const m=re.exec(texto); if(m && (!mejor || m.index<mejor.i)) mejor={i:m.index,n,cat}; }
  if(mejor) return {nombre:mejor.n, categoria:mejor.cat, conocido:true};
  const lineas=texto.split(/\n/).map(l=>l.trim()).filter(Boolean).slice(0,8);
  // primero un renglón que diga qué negocio es (DROGUERÍA, RESTAURANTE…), luego el primero que parezca nombre
  const negocio=lineas.find(l=>PALABRAS_CAT.some(([re])=>re.test(l)) && !/NIT|FACTURA|CL\s|CRA/i.test(l) && /[A-Z]{3,}/i.test(l) && l.replace(/[^A-Za-zÁÉÍÓÚÑ]/g,"").length>=6);
  if(negocio){ const nom=negocio.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ&'.\s-]/g,"").replace(/\s+(S\.?\s*A\.?\s*S\.?|S\.?\s*A\.?|LTDA\.?)\.?$/i,"").replace(/\s+/g," ").trim();
    let categoria="Otros"; for(const [re,c] of PALABRAS_CAT) if(re.test(negocio)){ categoria=c; break; }
    return {nombre:nom.toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase()), categoria, conocido:false}; }
  const malo=/FACTURA|ELECTR[OÓ]NICA|NIT|TEL|CEL|DIRECCI|CALLE|CL\s*\d|CRA|CARRERA|AV\.?\s|AVENIDA|R[EÉ]GIMEN|RESOLUCI|IVA|POS|FECHA|HORA|CAJA|DOCUMENTO|EQUIVALENTE|TIQUETE|NO\.\s*\d|N[UÚ]MERO|BIENVENID|GRACIAS|WWW|HTTP|@|PEDIDO|CLIENTE|C\.?C\.?\s*\d/i;
  for(const l of lineas){
    const limpio=l.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ&'.\s-]/g,"").trim();
    if(limpio.length<3 || malo.test(l)) continue;
    const letras=(limpio.match(/[A-Za-zÁÉÍÓÚÑáéíóúñ]/g)||[]).length; if(letras<3) continue;
    const nombre=limpio.replace(/\s+(S\.?\s*A\.?\s*S\.?|S\.?\s*A\.?|LTDA\.?|E\.?\s*U\.?|S\.?\s*EN\s*C\.?)\.?$/i,"").replace(/\s+/g," ").trim();
    const cap=nombre.toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());
    let categoria="Otros"; for(const [re,c] of PALABRAS_CAT) if(re.test(texto)){ categoria=c; break; }
    return {nombre:cap, categoria, conocido:false};
  }
  let categoria="Otros"; for(const [re,c] of PALABRAS_CAT) if(re.test(texto)){ categoria=c; break; }
  return {nombre:"", categoria, conocido:false};
}

// QR de la factura electrónica: «NumFac: ... ValTolFac: ...» (con «:» o «=») o solo el enlace de la DIAN
export function leerQRDian(texto){
  if(!texto) return null;
  const t=String(texto);
  const campo=k=>{ const m=new RegExp("(?:^|[\\s;,&?])"+k+"\\s*[:=]\\s*([^\\n\\r;&]+)","i").exec(t); return m?m[1].trim():""; };
  const cufe=campo("CUFE")||campo("CUDE")||campo("documentkey")||((/documentkey=([0-9a-f]{40,})/i.exec(t)||[])[1]||"");
  const total=numeroPesos(campo("ValTolFac")||campo("ValTotFac")||campo("ValTotal")||campo("ValFacTotal")||"");
  const fecha=(campo("FecFac")||campo("FecDE")||campo("FechaFactura")||"").slice(0,10).replace(/\//g,"-");
  const nit=campo("NitFac")||campo("NitOFE")||campo("NitEmisor")||"";
  const num=campo("NumFac")||campo("NumDE")||campo("NumDS")||"";
  const esDian=/catalogo-vpfe|dian\.gov\.co/i.test(t) || !!(num||cufe||total);
  if(!esDian) return null;
  return { total: total||null, fecha: /^\d{4}-\d{2}-\d{2}$/.test(fecha)?fecha:null, nit: nit.replace(/[^\d-]/g,"")||null, numero:num||null, cufe:cufe||null };
}

// Une todo: lo que diga el QR manda; lo que falte sale del texto
export function interpretarFactura({qr, texto="", hoy=new Date()}={}){
  const q=leerQRDian(qr);
  const c=comercioEn(texto||"");
  const r={
    total: (q&&q.total) || totalEn(texto||""),
    fecha: (q&&q.fecha) || fechaEn(texto||"", hoy),
    nit: (q&&q.nit) || nitEn(texto||""),
    comercio: c.nombre, categoria: c.categoria, conocido: c.conocido,
    cufe: q&&q.cufe || ((/\b(?:CUFE|CUDE)\s*[:#]?\s*([0-9a-f]{40,})/i.exec(texto||"")||[])[1]||null),
    fuente: q&&q.total ? "qr" : (texto ? "texto" : "nada"),
  };
  r.confianza = (r.total?0.5:0) + (r.fecha?0.25:0) + (r.comercio?0.25:0);
  return r;
}
