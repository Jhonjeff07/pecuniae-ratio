// Leer y escribir Excel (.xlsx) y CSV en el celular, sin librerías ni internet.
// Además reconoce qué hay en cada hoja: movimientos, ingresos y gastos fijos, y tarjetas.

// ---------- ZIP mínimo ----------
function unzip(buf){
  const dv=new DataView(buf); let e=buf.byteLength-22;
  while(e>=0 && dv.getUint32(e,true)!==0x06054b50) e--;
  if(e<0) throw new Error("no es un archivo de Excel válido");
  const n=dv.getUint16(e+10,true); let p=dv.getUint32(e+16,true); const out={}, td=new TextDecoder();
  for(let i=0;i<n;i++){
    const comp=dv.getUint16(p+10,true), csize=dv.getUint32(p+20,true), nl=dv.getUint16(p+28,true), el=dv.getUint16(p+30,true), cl=dv.getUint16(p+32,true), off=dv.getUint32(p+42,true);
    const name=td.decode(new Uint8Array(buf,p+46,nl));
    const lnl=dv.getUint16(off+26,true), lel=dv.getUint16(off+28,true);
    out[name]={comp,data:new Uint8Array(buf,off+30+lnl+lel,csize)};
    p+=46+nl+el+cl;
  }
  return out;
}
async function inflar(ent){
  if(!ent) return null;
  if(ent.comp===0) return ent.data;
  // Se lee por partes y se corta si crece demasiado (protege contra "bombas zip").
  const rd=new Blob([ent.data]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(); const partes=[]; let total=0;
  for(;;){ const {done,value}=await rd.read(); if(done) break; total+=value.length; if(total>MAX_DESCOMPRIMIDO){ try{ rd.cancel(); }catch(_){} throw new Error("tiene demasiados datos para leerlo"); } partes.push(value); }
  const out=new Uint8Array(total); let o=0; for(const p of partes){ out.set(p,o); o+=p.length; } return out;
}
const xml = async (z,name) => { const d=await inflar(z[name]); return d ? new DOMParser().parseFromString(new TextDecoder().decode(d),"application/xml") : null; };
const hijos = (el,tag) => el ? [...el.getElementsByTagName(tag)] : [];
const colIdx = ref => { const m=/^([A-Z]+)/.exec(ref||""); let n=0; for(const ch of (m?m[1]:"A")) n=n*26+ch.charCodeAt(0)-64; return n-1; };
const pad2 = n => String(n).padStart(2,"0");
export const serialAFecha = s => { const d=new Date(Date.UTC(1899,11,30)+Math.round(s*86400000)); return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth()+1)}-${pad2(d.getUTCDate())}`; };

// ---------- Leer ----------
export const MAX_ARCHIVO = 15*1024*1024, MAX_DESCOMPRIMIDO = 60*1024*1024, MAX_FILAS = 50000;
export async function leerArchivo(file){
  const nombre=(file.name||"").toLowerCase();
  if((file.size||0) > MAX_ARCHIVO) throw new Error("es muy grande (más de 15 MB)");
  if(nombre.endsWith(".csv")||nombre.endsWith(".txt")) return {tipo:"csv", hojas:[{nombre:file.name.replace(/\.[^.]+$/,""), filas:leerCSV(await file.text()).slice(0,MAX_FILAS)}]};
  if(nombre.endsWith(".json")) return {tipo:"json", texto:await file.text()};
  if(nombre.endsWith(".xls")) throw new Error("es un Excel antiguo (.xls). Ábrelo en Excel y guárdalo como .xlsx");
  return {tipo:"xlsx", hojas:(await leerXLSX(await file.arrayBuffer())).map(h=>({...h, filas:h.filas.slice(0,MAX_FILAS)}))};
}
export async function leerXLSX(buf){
  const z=unzip(buf);
  const wb=await xml(z,"xl/workbook.xml"); if(!wb) throw new Error("no encontré las hojas del Excel");
  const rels=await xml(z,"xl/_rels/workbook.xml.rels"), destino={};
  hijos(rels,"Relationship").forEach(r=>{ let t=r.getAttribute("Target"); t=t.startsWith("/")?t.slice(1):"xl/"+t.replace(/^\.\//,""); destino[r.getAttribute("Id")]=t; });
  const ss=await xml(z,"xl/sharedStrings.xml"), compartidos=hijos(ss,"si").map(si=>hijos(si,"t").map(t=>t.textContent).join(""));
  // estilos que son fechas
  const st=await xml(z,"xl/styles.xml"), fmts={};
  hijos(st,"numFmt").forEach(f=>fmts[f.getAttribute("numFmtId")]=f.getAttribute("formatCode")||"");
  const esFechaFmt = id => { id=+id; if((id>=14&&id<=22)||(id>=45&&id<=47)) return true; const c=(fmts[id]||"").replace(/"[^"]*"|\[[^\]]*\]/g,""); return /[dy]/i.test(c) || /m{1,2}\/y|mm\/yyyy/i.test(c); };
  const xfs=st?hijos(hijos(st,"cellXfs")[0],"xf").map(x=>esFechaFmt(x.getAttribute("numFmtId")||0)):[];
  const hojas=[];
  for(const s of hijos(wb,"sheet")){
    const rid=s.getAttribute("r:id")||s.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships","id");
    const doc=await xml(z,destino[rid]); if(!doc) continue;
    const filas=[];
    hijos(doc,"row").forEach(r=>{ const ri=(+r.getAttribute("r")||filas.length+1)-1, fila=[];
      hijos(r,"c").forEach(c=>{ const t=c.getAttribute("t"), v=hijos(c,"v")[0], ci=colIdx(c.getAttribute("r")); let val=null;
        if(t==="s") val=v?compartidos[+v.textContent]:null;
        else if(t==="inlineStr") val=hijos(c,"t").map(x=>x.textContent).join("");
        else if(t==="str") val=v?v.textContent:null;
        else if(t==="b") val=v?v.textContent==="1":null;
        else if(t==="d") val=v?v.textContent.slice(0,10):null;
        else if(v){ const n=parseFloat(v.textContent); val = xfs[+c.getAttribute("s")||0] ? serialAFecha(n) : n; }
        fila[ci]=val; });
      filas[ri]=fila; });
    for(let i=0;i<filas.length;i++) if(!filas[i]) filas[i]=[];
    hojas.push({nombre:s.getAttribute("name"), filas});
  }
  return hojas;
}
export function leerCSV(txt){
  txt=txt.replace(/^\ufeff/,"");
  const primera=txt.split(/\r?\n/)[0]||"", sep=(primera.split(";").length>primera.split(",").length)?";":(primera.includes("\t")?"\t":",");
  const filas=[]; let f=[], c="", q=false;
  for(let i=0;i<txt.length;i++){ const ch=txt[i];
    if(q){ if(ch==='"'){ if(txt[i+1]==='"'){ c+='"'; i++; } else q=false; } else c+=ch; continue; }
    if(ch==='"') q=true; else if(ch===sep){ f.push(c); c=""; } else if(ch==="\n"||ch==="\r"){ if(ch==="\r"&&txt[i+1]==="\n") i++; f.push(c); filas.push(f); f=[]; c=""; } else c+=ch; }
  if(c||f.length){ f.push(c); filas.push(f); }
  return filas.map(r=>r.map(x=>{ const s=x.trim(); if(s==="") return null; return s; }));
}

// ---------- Escribir .xlsx ----------
const CRC=(()=>{ const t=new Uint32Array(256); for(let n=0;n<256;n++){ let c=n; for(let k=0;k<8;k++) c=c&1?0xEDB88320^(c>>>1):c>>>1; t[n]=c>>>0; } return t; })();
const crc32 = d => { let c=0xFFFFFFFF; for(let i=0;i<d.length;i++) c=CRC[(c^d[i])&255]^(c>>>8); return (c^0xFFFFFFFF)>>>0; };
function zip(archivos){ // [{nombre, texto}] sin compresión
  const te=new TextEncoder(), partes=[], central=[]; let off=0;
  for(const a of archivos){
    const nb=te.encode(a.nombre), d=te.encode(a.texto), crc=crc32(d);
    const h=new DataView(new ArrayBuffer(30)); h.setUint32(0,0x04034b50,true); h.setUint16(4,20,true); h.setUint16(6,0x0800,true); h.setUint32(14,crc,true); h.setUint32(18,d.length,true); h.setUint32(22,d.length,true); h.setUint16(26,nb.length,true);
    partes.push(new Uint8Array(h.buffer),nb,d);
    const c=new DataView(new ArrayBuffer(46)); c.setUint32(0,0x02014b50,true); c.setUint16(4,20,true); c.setUint16(6,20,true); c.setUint16(8,0x0800,true); c.setUint32(16,crc,true); c.setUint32(20,d.length,true); c.setUint32(24,d.length,true); c.setUint16(28,nb.length,true); c.setUint32(42,off,true);
    central.push(new Uint8Array(c.buffer),nb); off+=30+nb.length+d.length;
  }
  const tam=central.reduce((s,x)=>s+x.length,0), e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true); e.setUint16(8,archivos.length,true); e.setUint16(10,archivos.length,true); e.setUint32(12,tam,true); e.setUint32(16,off,true);
  return new Blob([...partes,...central,new Uint8Array(e.buffer)],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}
const escX = s => String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"");
const letra = i => { let s=""; i++; while(i){ const m=(i-1)%26; s=String.fromCharCode(65+m)+s; i=Math.floor((i-1)/26); } return s; };
const fechaASerial = iso => { const [y,m,d]=iso.split("-").map(Number); return Math.round((Date.UTC(y,m-1,d)-Date.UTC(1899,11,30))/86400000); };
// hojas: [{nombre, filas:[[...]], anchos:[...]}]; la primera fila es el encabezado. Fechas "AAAA-MM-DD" se guardan como fecha.
export function escribirXLSX(hojas){
  const sheets=hojas.map((h,ix)=>{
    const filas=h.filas.map((f,ri)=>`<row r="${ri+1}">${f.map((v,ci)=>{ if(v==null||v==="") return ""; const r=letra(ci)+(ri+1);
      if(ri===0) return `<c r="${r}" t="inlineStr" s="1"><is><t>${escX(v)}</t></is></c>`;
      if(typeof v==="number") return `<c r="${r}" s="3"><v>${v}</v></c>`;
      if(/^\d{4}-\d{2}-\d{2}$/.test(v)) return `<c r="${r}" s="2"><v>${fechaASerial(v)}</v></c>`;
      return `<c r="${r}" t="inlineStr"><is><t xml:space="preserve">${escX(v)}</t></is></c>`; }).join("")}</row>`).join("");
    const cols=(h.anchos||[]).map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join("");
    return {nombre:`xl/worksheets/sheet${ix+1}.xml`, texto:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${cols?`<cols>${cols}</cols>`:""}<sheetData>${filas}</sheetData></worksheet>`};
  });
  const ct=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${hojas.map((h,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`;
  const rels=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  const wb=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${hojas.map((h,i)=>`<sheet name="${escX(h.nombre.slice(0,31))}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join("")}</sheets></workbook>`;
  const wbr=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${hojas.map((h,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join("")}<Relationship Id="rId${hojas.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
  const sty=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="yyyy-mm-dd"/><numFmt numFmtId="165" formatCode="#,##0"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  return zip([{nombre:"[Content_Types].xml",texto:ct},{nombre:"_rels/.rels",texto:rels},{nombre:"xl/workbook.xml",texto:wb},{nombre:"xl/_rels/workbook.xml.rels",texto:wbr},{nombre:"xl/styles.xml",texto:sty},...sheets]);
}

// ---------- Reconocer ----------
export const norm = s => String(s==null?"":s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\(.*?\)/g," ").replace(/[^a-z0-9% ]/g," ").replace(/\s+/g," ").trim();
const ROLES = {
  fecha:/^(fecha|dia|date)( del movimiento)?$/, vence:/vence|vencimiento|fecha limite|fecha de pago/, valor:/^(valor|monto|precio|importe|cantidad|total)\b/,
  recibido:/^(recibido|ganancia|ganado|cobrado)/, libre:/^libre/, gasolina:/gasolina|combustible|tanqueo/, comision:/comision/, otros:/^otros/,
  desc:/descripcion|en que|^concepto|^detalle|^pago$|^nombre$|^item|^gasto$|^ingreso$/, tipo:/^tipo$/, cat:/categoria/, medio:/pagado con|^medio|forma de pago/,
  frec:/cada cuanto|frecuencia/, dia:/dia de cobro|dia de pago|^dia$/, deuda:/debes|^saldo|^deuda/, cuotas:/cuotas/, tasa:/^tasa/, cupo:/^cupo/,
};
const num = v => { if(typeof v==="number") return v; if(v==null) return NaN; let s=String(v).replace(/[$\s]/g,""); if(/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s=s.replace(/\./g,"").replace(",","."); else if(/^-?\d+,\d+$/.test(s)) s=s.replace(",","."); else s=s.replace(/,/g,""); return parseFloat(s); };
const fecha = v => { if(v==null) return ""; if(typeof v==="number") return v>20000&&v<80000?serialAFecha(v):""; const s=String(v).trim(); let m=/^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s); if(m) return `${m[1]}-${pad2(+m[2])}-${pad2(+m[3])}`; m=/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/.exec(s); if(m){ const y=m[3].length===2?2000+ +m[3]:+m[3]; return `${y}-${pad2(+m[2])}-${pad2(+m[1])}`; } return ""; };
function tabla(h){
  for(let i=0;i<Math.min(h.filas.length,12);i++){
    const f=h.filas[i]||[], textos=f.filter(x=>typeof x==="string"&&x.trim());
    if(textos.length<2) continue;
    const cols={}; f.forEach((x,ci)=>{ if(typeof x!=="string") return; const n=norm(x); for(const [rol,re] of Object.entries(ROLES)) if(!(rol in cols) && re.test(n)){ cols[rol]=ci; break; } });
    if(Object.keys(cols).length>=2) return {fila:i, cols, filas:h.filas.slice(i+1)};
  }
  return null;
}
const CAT_PISTAS = [[/arriendo|alquiler|administracion/,"Vivienda"],[/claro|movistar|tigo|wom|internet|celular|luz|agua|gas|energia|servicio/,"Servicios"],[/mercado|d1|exito|ara|olimpica/,"Mercado"],[/gasolina|bus|taxi|transmilenio|uber|didi|moto|carro|soat/,"Transporte"],[/arl|eps|salud|drogueria|medic/,"Salud"],[/netflix|spotify|disney|youtube|suscrip|prime|max\b/,"Suscripciones"],[/matricula|universidad|curso|colegio/,"Educación"]];
export const adivinarCat = t => { const n=norm(t); for(const [re,c] of CAT_PISTAS) if(re.test(n)) return c; return "Otros"; };

// Devuelve lo que se puede importar, por grupos
export function reconocer(hojas){
  const R={movs:[],ingresos:[],gastos:[],tarjetas:[],omitidas:[]};
  const tarjetasHoja = hojas.some(h=>/tarjeta/.test(norm(h.nombre)));
  for(const h of hojas){
    const nh=norm(h.nombre);
    // tarjetas en columnas: Dato | Banco 1 | Banco 2
    const cab=(h.filas.find(f=>f&&f.some(x=>x!=null))||[]);
    const filaDato=h.filas.findIndex(f=>f&&norm(f[0])==="dato");
    if(filaDato>=0 && /tarjeta/.test(nh)){
      const nombres=h.filas[filaDato].slice(1); const valor=(re,ci)=>{ const f=h.filas.find(r=>r&&re.test(norm(r[0]))); return f?f[ci]:null; };
      nombres.forEach((nm,i)=>{ if(!nm || /^ejemplo/i.test(String(nm).trim())) return; const ci=i+1, saldo=num(valor(/^saldo|debes|deuda/,ci)), tasa=num(valor(/^tasa/,ci)), pago=num(valor(/pago mensual|pago planeado|cuota/,ci)), lim=valor(/fecha limite/,ci), cupo=num(valor(/^cupo/,ci));
        R.tarjetas.push({nombre:String(nm).trim(), deuda:isNaN(saldo)?0:Math.round(saldo), tasa:isNaN(tasa)?"":(tasa<1?Math.round(tasa*10000)/100:tasa), pago:isNaN(pago)?0:Math.round(pago), cupo:isNaN(cupo)?0:Math.round(cupo), dia:fecha(lim)?+fecha(lim).slice(8,10):(num(lim)>0&&num(lim)<32?num(lim):"")}); });
      continue;
    }
    const t=tabla(h);
    if(!t || /plan|proyeccion|sueldo|resumen/.test(nh)){ R.omitidas.push({hoja:h.nombre, por:/plan|proyeccion|sueldo|resumen/.test(nh)?"es una proyección o un resumen calculado, no datos para guardar":"no tiene una tabla con encabezados que yo entienda"}); continue; }
    const c=t.cols, val=(f,k)=>k in c?f[c[k]]:null;
    if("fecha" in c && ("valor" in c || "recibido" in c || "libre" in c) && !/plan|proyeccion|sueldo/.test(nh)){
      const esIngreso=/ingreso|didi|uber|venta|cobro/.test(nh) || ("recibido" in c);
      let n=0;
      for(const f of t.filas){ if(!f) continue; const fe=fecha(val(f,"fecha")); if(!fe) continue;
        let v; if("libre" in c && val(f,"libre")!=null && num(val(f,"libre"))) v=num(val(f,"libre"));
        else if("recibido" in c) v=(num(val(f,"recibido"))||0)-(num(val(f,"gasolina"))||0)-(num(val(f,"comision"))||0)-(num(val(f,"otros"))||0);
        else v=num(val(f,"valor"));
        if(!(Math.abs(v)>0)) continue;
        const d=String(val(f,"desc")||"").trim(); if(/^ejemplo/i.test(d)) continue;
        let tipo=norm(val(f,"tipo")); tipo = /ingreso|entrada/.test(tipo)?"ingreso":/hormiga/.test(tipo)?"hormiga":/gasto|salida|egreso/.test(tipo)?"gasto":(esIngreso||v<0&&false?"ingreso":"gasto");
        if(v<0){ tipo = tipo==="ingreso"?"gasto":tipo; v=-v; }
        const desc = d || (("recibido" in c)?`${h.nombre.replace(/^ingresos?\s+(de\s+)?/i,"")} (libre)`:h.nombre);
        R.movs.push({fecha:fe, tipo, monto:Math.round(v), desc, cat:String(val(f,"cat")||"").trim(), medio:String(val(f,"medio")||"").trim()}); n++; }
      if(!n) R.omitidas.push({hoja:h.nombre, por:"la tabla está vacía por ahora"});
      continue;
    }
    if("desc" in c && "valor" in c && !("fecha" in c)){
      const esIng=/ingreso/.test(nh); let n=0;
      for(const f of t.filas){ if(!f || f.every(x=>x==null)) { if(n) break; else continue; }
        const d=String(val(f,"desc")||"").trim(), v=num(val(f,"valor")), nd=norm(d);
        if(!d || !(v>0) || /^(sub)?total/.test(nd) || /^ejemplo/i.test(d)) continue;
        const ve=fecha(val(f,"vence")), dia = ve?+ve.slice(8,10):(num(val(f,"dia"))>0?Math.round(num(val(f,"dia"))):"");
        const fr=norm(val(f,"frec")); const crudo=String(d).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""); const frec = /unica vez|una vez|solo este mes|una sola vez/.test(crudo+" "+fr)?"unico":/quincen/.test(fr)?"quincenal":/seman/.test(fr)?"semanal":/diari/.test(fr)?"diario":/anual|ano/.test(fr)?"anual":/semestr/.test(fr)?"semestral":/bimestr/.test(fr)?"bimestral":/trimestr/.test(fr)?"trimestral":"mensual";
        const item={nombre:d, monto:Math.round(v), frec, dia, vence:ve, cat:String(val(f,"cat")||"").trim()||adivinarCat(d)};
        if(!esIng && /tarjeta/.test(nd) && tarjetasHoja) item.nota="ya viene en la hoja de tarjetas";
        (esIng?R.ingresos:R.gastos).push(item); n++; }
      if(!n) R.omitidas.push({hoja:h.nombre, por:"no encontré filas con valor"});
      continue;
    }
    if(/tarjeta/.test(nh) && "desc" in c){ for(const f of t.filas){ if(!f) continue; const d=String(val(f,"desc")||"").trim(); if(!d || /^ejemplo/i.test(d)) continue;
        const tasa=num(val(f,"tasa")); R.tarjetas.push({nombre:d, deuda:Math.round(num(val(f,"deuda"))||0), tasa:isNaN(tasa)?"":(tasa<1?Math.round(tasa*10000)/100:tasa), pago:0, cupo:Math.round(num(val(f,"cupo"))||0), dia:num(val(f,"dia"))>0?Math.round(num(val(f,"dia"))):"", cuotas:Math.round(num(val(f,"cuotas"))||0)}); }
      continue; }
    R.omitidas.push({hoja:h.nombre, por:/plan|proyeccion|sueldo/.test(nh)?"es una proyección o un cálculo, no datos para guardar":"no sé qué tipo de datos tiene"});
  }
  return R;
}
