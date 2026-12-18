// partage-qr v1 : bouton « Partager l'appli » + QR code (© 2026 Mickael Le Van – tous droits réservés)
(()=>{
/* ---------- générateur de QR code (mode octet, correction M, versions 1 à 10) ---------- */
const QR=(()=>{
  const ECC=[0,10,16,26,18,24,16,18,22,22,26], BLK=[0,1,1,1,2,2,4,4,4,5,5];
  const raw=v=>{ let r=(16*v+128)*v+64; if(v>=2){ const n=Math.floor(v/7)+2; r-=(25*n-10)*n-55; if(v>=7) r-=36; } return r; };
  const cap=v=>Math.floor(raw(v)/8)-ECC[v]*BLK[v];
  const mul=(x,y)=>{ let z=0; for(let i=7;i>=0;i--){ z=(z<<1)^((z>>>7)*0x11D); z^=((y>>>i)&1)*x; } return z&255; };
  function rsDiv(d){ const r=new Array(d).fill(0); r[d-1]=1; let root=1; for(let i=0;i<d;i++){ for(let j=0;j<d;j++){ r[j]=mul(r[j],root); if(j+1<d) r[j]^=r[j+1]; } root=mul(root,2); } return r; }
  function rsRem(data,div){ const r=new Array(div.length).fill(0); for(const b of data){ const f=b^r.shift(); r.push(0); div.forEach((c,i)=>r[i]^=mul(c,f)); } return r; }
  return function(text,fm){
    const bytes=[...new TextEncoder().encode(text)];
    let v=1; while(v<=10 && bytes.length+(v<10?2:3)>cap(v)) v++;
    if(v>10) throw new Error('lien trop long');
    // flux de bits
    const bits=[], put=(val,n)=>{ for(let i=n-1;i>=0;i--) bits.push((val>>>i)&1); };
    put(4,4); put(bytes.length,v<10?8:16); bytes.forEach(b=>put(b,8));
    const capBits=cap(v)*8; put(0,Math.min(4,capBits-bits.length)); put(0,(8-bits.length%8)%8);
    for(let p=0xEC;bits.length<capBits;p^=0xEC^0x11) put(p,8);
    const data=[]; for(let i=0;i<bits.length;i+=8) data.push(bits.slice(i,i+8).reduce((a,b)=>a*2+b,0));
    // blocs + correction d'erreurs, puis entrelacement
    const nb=BLK[v], ecl=ECC[v], tot=Math.floor(raw(v)/8), nShort=nb-tot%nb, shortLen=Math.floor(tot/nb), div=rsDiv(ecl), blocks=[];
    for(let i=0,k=0;i<nb;i++){ const len=shortLen-ecl+(i<nShort?0:1), d=data.slice(k,k+len); k+=len; blocks.push({d,e:rsRem(d,div)}); }
    const cw=[]; for(let i=0;i<shortLen-ecl+1;i++) blocks.forEach(b=>{ if(i<b.d.length) cw.push(b.d[i]); });
    for(let i=0;i<ecl;i++) blocks.forEach(b=>cw.push(b.e[i]));
    // matrice
    const n=v*4+17, M=[...Array(n)].map(()=>new Array(n).fill(false)), F=[...Array(n)].map(()=>new Array(n).fill(false));
    const fn=(x,y,dk)=>{ M[y][x]=dk; F[y][x]=true; };
    for(let i=0;i<n;i++){ fn(6,i,i%2===0); fn(i,6,i%2===0); }
    [[3,3],[n-4,3],[3,n-4]].forEach(([x,y])=>{ for(let dy=-4;dy<=4;dy++) for(let dx=-4;dx<=4;dx++){ const d=Math.max(Math.abs(dx),Math.abs(dy)), xx=x+dx, yy=y+dy; if(xx>=0&&xx<n&&yy>=0&&yy<n) fn(xx,yy,d!==2&&d!==4); } });
    if(v>1){ const na=Math.floor(v/7)+2, step=Math.ceil((v*4+4)/(na*2-2))*2, pos=[6]; for(let p=n-7;pos.length<na;p-=step) pos.splice(1,0,p);
      pos.forEach((a,i)=>pos.forEach((b,j)=>{ if((i===0&&j===0)||(i===0&&j===na-1)||(i===na-1&&j===0)) return; for(let dy=-2;dy<=2;dy++) for(let dx=-2;dx<=2;dx++) fn(a+dx,b+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1); })); }
    const format=mask=>{ const d=(0<<3)|mask; let r=d; for(let i=0;i<10;i++) r=(r<<1)^((r>>>9)*0x537); const b=((d<<10)|r)^0x5412, g=i=>((b>>>i)&1)===1;
      for(let i=0;i<=5;i++) fn(8,i,g(i)); fn(8,7,g(6)); fn(8,8,g(7)); fn(7,8,g(8)); for(let i=9;i<15;i++) fn(14-i,8,g(i));
      for(let i=0;i<8;i++) fn(n-1-i,8,g(i)); for(let i=8;i<15;i++) fn(8,n-15+i,g(i)); fn(8,n-8,true); };
    format(0);
    if(v>=7){ let r=v; for(let i=0;i<12;i++) r=(r<<1)^((r>>>11)*0x1F25); const b=(v<<12)|r; for(let i=0;i<18;i++){ const k=((b>>>i)&1)===1, a=n-11+i%3, c=Math.floor(i/3); fn(a,c,k); fn(c,a,k); } }
    let i=0; for(let right=n-1;right>=1;right-=2){ if(right===6) right=5;
      for(let vert=0;vert<n;vert++) for(let j=0;j<2;j++){ const x=right-j, up=((right+1)&2)===0, y=up?n-1-vert:vert;
        if(!F[y][x]&&i<cw.length*8){ M[y][x]=((cw[i>>>3]>>>(7-(i&7)))&1)===1; i++; } } }
    // masque : on garde celui qui donne la meilleure lisibilité
    const MASKS=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,x=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,(x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0];
    const apply=m=>{ for(let y=0;y<n;y++) for(let x=0;x<n;x++) if(!F[y][x]&&MASKS[m](x,y)) M[y][x]=!M[y][x]; };
    const penalty=()=>{ let p=0, dark=0;
      for(let a=0;a<n;a++){ let rx=1, ry=1; for(let b=1;b<n;b++){ if(M[a][b]===M[a][b-1]) rx++; else { if(rx>=5) p+=rx-2; rx=1; } if(M[b][a]===M[b-1][a]) ry++; else { if(ry>=5) p+=ry-2; ry=1; } } if(rx>=5) p+=rx-2; if(ry>=5) p+=ry-2; }
      for(let y=0;y<n-1;y++) for(let x=0;x<n-1;x++){ const c=M[y][x]; if(c===M[y][x+1]&&c===M[y+1][x]&&c===M[y+1][x+1]) p+=3; }
      for(let y=0;y<n;y++) for(let x=0;x<n;x++) if(M[y][x]) dark++;
      return p+Math.floor(Math.abs(dark*20-n*n*10)/(n*n))*10; };
    let best=0, bp=Infinity; for(let m=0;m<8;m++){ apply(m); format(m); const pe=penalty(); if(pe<bp){ bp=pe; best=m; } apply(m); }
    if(fm!=null) best=fm; apply(best); format(best);
    return M;
  };
})();
const qrSvg=(text,fm)=>{ const M=QR(text,fm), n=M.length, q=4; let d='';
  M.forEach((row,y)=>row.forEach((on,x)=>{ if(on) d+=`M${x+q} ${y+q}h1v1h-1z`; }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n+2*q} ${n+2*q}" shape-rendering="crispEdges" role="img" aria-label="QR code du lien"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`; };

/* ---------- lien et nom de l'appli ---------- */
const s=document.currentScript.dataset, URL_=s.url;
const NOM=s.nom||document.title;

/* ---------- bouton ---------- */
let btn=document.getElementById('share');
const apres=s.apres&&document.querySelector(s.apres);
if(apres){ btn&&btn.remove(); btn=document.createElement('button'); btn.id='share'; btn.type='button'; btn.textContent="🔗 Partager l'appli"; btn.style.margin='8px 0 4px'; apres.after(btn); }
else if(btn){ const c=btn.cloneNode(true); btn.replaceWith(c); btn=c; }   // remplace l'ancien bouton (simple copie du lien)
else {
  btn=document.createElement('button'); btn.id='share'; btn.type='button'; btn.textContent="🔗 Partager l'appli";
  const inst=document.getElementById('install'), head=document.querySelector('header');
  if(inst&&inst.parentElement){ inst.parentElement.insertBefore(btn,inst); inst.parentElement.style.gap=inst.parentElement.style.gap||'6px'; }
  else if(head){ head.appendChild(btn); }
  else { btn.classList.add('fixe'); document.body.appendChild(btn); }
}
btn.title='Partager : lien et QR code';

/* ---------- fenêtre ---------- */
const fond=document.createElement('div'); fond.className='pq-fond'; fond.hidden=true;
fond.innerHTML=`<div class="pq-boite" role="dialog" aria-modal="true" aria-labelledby="pqT">
  <h2 id="pqT"></h2><p class="pq-sous">Scanne le QR code avec l'appareil photo du téléphone.</p>
  <div class="pq-qr" title="Agrandir (pour projeter en classe)"></div>
  <span class="pq-lien"></span>
  <div class="pq-btns"><button type="button" data-a="copier">Copier le lien</button><button type="button" data-a="partager" hidden>Partager…</button><button type="button" data-a="image">Enregistrer le QR code</button><button type="button" data-a="fermer">Fermer</button></div>
</div>`;
document.body.appendChild(fond);
fond.querySelector('#pqT').textContent='Partager : '+NOM;
fond.querySelector('.pq-lien').textContent=URL_;
let svg=''; try{ svg=qrSvg(URL_); }catch(e){} fond.querySelector('.pq-qr').innerHTML=svg;
if(navigator.share) fond.querySelector('[data-a="partager"]').hidden=false;
const fermer=()=>{ fond.hidden=true; fond.classList.remove('grand'); btn.focus(); };
btn.addEventListener('click',()=>{ fond.hidden=false; fond.querySelector('[data-a="copier"]').focus(); });
fond.addEventListener('click',e=>{ if(e.target===fond) fermer(); });
fond.querySelector('.pq-qr').addEventListener('click',()=>fond.classList.toggle('grand'));
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&!fond.hidden){ if(fond.classList.contains('grand')) fond.classList.remove('grand'); else fermer(); } });
fond.querySelectorAll('.pq-btns button').forEach(b=>b.addEventListener('click',async()=>{
  const a=b.dataset.a, ok=t=>{ const o=b.textContent; b.textContent=t; b.classList.add('ok'); setTimeout(()=>{ b.textContent=o; b.classList.remove('ok'); },1800); };
  if(a==='fermer') fermer();
  else if(a==='copier'){ try{ await navigator.clipboard.writeText(URL_); ok('✓ Lien copié'); }catch(e){ prompt('Copie ce lien :',URL_); } }
  else if(a==='partager'){ try{ await navigator.share({title:NOM,url:URL_}); }catch(e){} }
  else if(a==='image'){ // image PNG du QR code, pour une fiche ou un diaporama
    const img=new Image(), c=document.createElement('canvas'); c.width=c.height=1024;
    img.onload=()=>{ const g=c.getContext('2d'); g.imageSmoothingEnabled=false; g.drawImage(img,0,0,1024,1024);
      c.toBlob(bl=>{ const u=URL.createObjectURL(bl), l=document.createElement('a'); l.href=u; l.download='qr-'+(s.fichier||'appli')+'.png'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(()=>URL.revokeObjectURL(u),4000); ok('✓ Image enregistrée'); },'image/png'); };
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg); }
}));
})();
