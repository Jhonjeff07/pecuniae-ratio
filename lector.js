// Escanear una factura: busca el código QR de la DIAN y lee el texto de la foto o del PDF, todo en el dispositivo.
import { interpretarFactura } from "./factura.js";

const BASE = new URL("./lib/", import.meta.url).href;
let jsqrListo=null, ocr=null;

function cargarJsQR(){
  if(window.jsQR) return Promise.resolve(window.jsQR);
  if(jsqrListo) return jsqrListo;
  jsqrListo=new Promise((res,rej)=>{ const s=document.createElement("script"); s.src=BASE+"jsqr/jsQR.js"; s.onload=()=>res(window.jsQR); s.onerror=()=>rej(new Error("no cargó el lector de QR")); document.head.appendChild(s); });
  return jsqrListo;
}
async function trabajadorOCR(alAvanzar){
  if(ocr) return ocr;
  const mod = await import(BASE+"ocr/tesseract.esm.min.js"); const createWorker = (mod.default && mod.default.createWorker) || mod.createWorker;
  ocr = createWorker("spa", 1, {
    workerPath: BASE+"ocr/worker.min.js", corePath: BASE+"ocr/", langPath: BASE+"ocr/", workerBlobURL:false, gzip:true, cacheMethod:"write",
    logger: m=>{ if(alAvanzar && m.status==="recognizing text") alAvanzar(Math.round(m.progress*100)); },
  }).then(async w=>{ await w.setParameters({ preserve_interword_spaces:"1", user_defined_dpi:"300" }); return w; })
    .catch(e=>{ ocr=null; throw e; });
  return ocr;
}
export async function soltarOCR(){ if(!ocr) return; try{ (await ocr).terminate(); }catch(_){} ocr=null; }

export function imagenDeArchivo(file){
  return new Promise((res,rej)=>{ const u=URL.createObjectURL(file); const im=new Image(); im.onload=()=>{ res(im); setTimeout(()=>URL.revokeObjectURL(u),1000); }; im.onerror=()=>{ URL.revokeObjectURL(u); rej(new Error("no pude abrir esa imagen")); }; im.src=u; });
}
function lienzo(img, maxLado, recorte, crecer=1){
  const [sx,sy,sw,sh]=recorte||[0,0,img.naturalWidth||img.width,img.naturalHeight||img.height];
  const k=Math.min(crecer, maxLado/Math.max(sw,sh)); const c=document.createElement("canvas");
  c.width=Math.max(1,Math.round(sw*k)); c.height=Math.max(1,Math.round(sh*k));
  const x=c.getContext("2d",{willReadFrequently:true}); x.drawImage(img,sx,sy,sw,sh,0,0,c.width,c.height); return c;
}
// QR: toda la imagen y luego por partes (el QR suele estar abajo)
export async function buscarQR(img){
  const jsQR=await cargarJsQR();
  const W=img.naturalWidth||img.width, H=img.naturalHeight||img.height;
  const zonas=[[0,H*0.55,W,H*0.45],null,[0,H*0.35,W,H*0.4],[0,0,W,H*0.5],[W*0.2,H*0.6,W*0.6,H*0.4]];
  for(const [tam,crecer] of [[2400,1],[2400,2],[1400,1],[900,1]]) for(const z of zonas){
    const c=lienzo(img,tam,z,crecer), d=c.getContext("2d").getImageData(0,0,c.width,c.height);
    const r=jsQR(d.data,c.width,c.height,{inversionAttempts:"attemptBoth"});
    if(r && r.data) return r.data;
  }
  return null;
}
// Prepara la foto para leer el texto: más grande, derecha (sin inclinación) y en blanco y negro con umbral local
function gris(ctx,w,h){ const d=ctx.getImageData(0,0,w,h).data, g=new Uint8ClampedArray(w*h); for(let i=0,j=0;j<g.length;i+=4,j++) g[j]=(d[i]*299+d[i+1]*587+d[i+2]*114)/1000; return g; }
export function anguloInclinacion(g,w,h){
  // píxeles oscuros contra la media; se prueba cada ángulo y gana el que deja los renglones más marcados
  let s=0; for(let i=0;i<g.length;i++) s+=g[i]; const media=s/g.length; const pts=[];
  for(let y=0;y<h;y+=2) for(let x=0;x<w;x+=2) if(g[y*w+x]<media*0.72) pts.push(x-w/2,y-h/2);
  if(pts.length<200) return 0;
  let mejor=0, mejorV=-1;
  for(let a=-9;a<=9.01;a+=0.5){ const r=a*Math.PI/180, sn=Math.sin(r), cs=Math.cos(r), bins=new Float64Array(h*2+4);
    for(let k=0;k<pts.length;k+=2){ const yy=Math.round(-pts[k]*sn+pts[k+1]*cs+h); if(yy>=0&&yy<bins.length) bins[yy]++; }
    let v=0; for(let k=1;k<bins.length;k++){ const d=bins[k]-bins[k-1]; v+=d*d; } if(v>mejorV){ mejorV=v; mejor=a; } }
  return mejor;
}
function umbralLocal(g,w,h){
  // Bradley-Roth con imagen integral: cada píxel se compara con el promedio de su vecindario
  const ii=new Float64Array((w+1)*(h+1)); for(let y=0;y<h;y++){ let fila=0; for(let x=0;x<w;x++){ fila+=g[y*w+x]; ii[(y+1)*(w+1)+x+1]=ii[y*(w+1)+x+1]+fila; } }
  const r=Math.max(8,Math.round(Math.max(w,h)/40)), out=new Uint8ClampedArray(w*h);
  for(let y=0;y<h;y++){ const y0=Math.max(0,y-r), y1=Math.min(h-1,y+r); for(let x=0;x<w;x++){ const x0=Math.max(0,x-r), x1=Math.min(w-1,x+r);
    const n=(x1-x0+1)*(y1-y0+1), sum=ii[(y1+1)*(w+1)+x1+1]-ii[y0*(w+1)+x1+1]-ii[(y1+1)*(w+1)+x0]+ii[y0*(w+1)+x0];
    out[y*w+x] = g[y*w+x]*n < sum*0.85 ? 0 : 255; } }
  return out;
}
function prepararParaOCR(img, modo="umbral"){
  const W=img.naturalWidth||img.width, H=img.naturalHeight||img.height;
  // 1) inclinación, medida en una copia chica
  const ch=lienzo(img,700), gch=gris(ch.getContext("2d"),ch.width,ch.height), ang=anguloInclinacion(gch,ch.width,ch.height);
  // 2) más grande (las letras chicas se leen mal) y derecha
  const k = Math.max(W,H) < 2000 ? 2000/Math.max(W,H) : (Math.max(W,H) > 3200 ? 3200/Math.max(W,H) : 1);
  const w=Math.round(W*k), h=Math.round(H*k), r=Math.abs(ang)*Math.PI/180;
  const cw=Math.round(w*Math.cos(r)+h*Math.sin(r)), chh=Math.round(h*Math.cos(r)+w*Math.sin(r));
  const c=document.createElement("canvas"); c.width=cw; c.height=chh;
  const x=c.getContext("2d",{willReadFrequently:true}); x.fillStyle="#fff"; x.fillRect(0,0,cw,chh); x.imageSmoothingQuality="high";
  x.translate(cw/2,chh/2); x.rotate(-ang*Math.PI/180); x.drawImage(img,-w/2,-h/2,w,h); x.setTransform(1,0,0,1,0,0);
  const g=gris(x,cw,chh);
  let out=g;
  if(modo==="umbral") out=umbralLocal(g,cw,chh);
  else { const hist=new Uint32Array(256); g.forEach(v=>hist[v]++); let a=0,lo=0,hi=255; for(let i=0;i<256;i++){ a+=hist[i]; if(a>g.length*0.02){ lo=i; break; } } a=0; for(let i=255;i>=0;i--){ a+=hist[i]; if(a>g.length*0.02){ hi=i; break; } } const kk=255/Math.max(1,hi-lo); out=g.map(v=>(v-lo)*kk); }
  const d=x.createImageData(cw,chh); for(let i=0,j=0;j<out.length;i+=4,j++){ d.data[i]=d.data[i+1]=d.data[i+2]=out[j]; d.data[i+3]=255; }
  x.putImageData(d,0,0); c.dataset.angulo=ang; return c;
}
export async function leerTextoImagen(img, alAvanzar, modo){
  const w=await trabajadorOCR(alAvanzar);
  const c=prepararParaOCR(img, modo||"umbral");
  const r=await w.recognize(c, { rotateAuto:true });
  return (r && r.data && r.data.text) || "";
}

// Punto de entrada: archivo de imagen o PDF → {factura, qr, texto}
export async function leerFactura(file, {alAvanzar, textoPDF, paginaPDF}={}){
  const esPDF = /pdf/i.test(file.type) || /\.pdf$/i.test(file.name||"");
  let qr=null, texto="";
  if(esPDF){
    const buf=await file.arrayBuffer();
    if(textoPDF) texto=await textoPDF(buf.slice(0));
    if(paginaPDF){ try{ const c=await paginaPDF(buf.slice(0)); if(c) qr=await buscarQR(c); }catch(_){} }
    if(!texto.trim() && paginaPDF){ const c=await paginaPDF(buf.slice(0)); if(c) texto=await leerTextoImagen(c, alAvanzar); }   // PDF escaneado
  }else{
    if(file.size>25*1024*1024) throw new Error("la imagen es muy grande (más de 25 MB)");
    const img=await imagenDeArchivo(file);
    qr=await buscarQR(img).catch(()=>null);
    const q=qr ? interpretarFactura({qr}) : null;
    // con el QR completo ya está el total y la fecha; igual se lee el texto para saber el comercio
    if(alAvanzar) alAvanzar(q&&q.total?40:5);
    texto=await leerTextoImagen(img, p=>alAvanzar&&alAvanzar(q&&q.total?40+Math.round(p*0.6):Math.round(p*0.7)));
    // Si algo quedó dudoso (sin total, sin fecha o un total no redondo sin confirmar), segunda lectura con otro tratamiento
    const f1=interpretarFactura({qr, texto});
    if(!f1.total || !f1.fecha || (f1.fuente!=="qr" && Math.round(f1.total)%50!==0)){
      const t2=await leerTextoImagen(img, p=>alAvanzar&&alAvanzar(70+Math.round(p*0.3)), "contraste");
      const f2=interpretarFactura({qr, texto:t2});
      const parecido=(a,b)=>{ const A=String(Math.round(a)),B=String(Math.round(b)); if(A.length!==B.length) return false; let d=0; for(let i=0;i<A.length;i++) if(A[i]!==B[i]) d++; return d<=2; };
      const f={...f1};
      if(!f.total) f.total=f2.total; else if(f2.total && Math.round(f2.total)%50===0 && Math.round(f1.total)%50!==0 && parecido(f1.total,f2.total)) f.total=f2.total;
      if(!f.fecha) f.fecha=f2.fecha; if(!f.comercio) { f.comercio=f2.comercio; f.categoria=f2.categoria; } if(!f.nit) f.nit=f2.nit;
      f.confianza=(f.total?0.5:0)+(f.fecha?0.25:0)+(f.comercio?0.25:0);
      return { factura:f, qr, texto: texto+"\n"+t2 };
    }
    return { factura: f1, qr, texto };
  }
  return { factura: interpretarFactura({qr, texto}), qr, texto };
}
