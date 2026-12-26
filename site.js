/* Shared by every page: prices, offers, WhatsApp links, falling snow and scroll animations. */
const MM = (function(){
  const D = window.MM_DATA || {offers:[],packages:[],destinations:[],coupon:{on:false}};
  const WHATSAPP = "918968116848";
  const esc = s => String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const rupee = n => "₹"+Math.round(n).toLocaleString("en-IN");
  const today = () => { const d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
  const isLive = o => o.on && (!o.start||o.start<=today()) && (!o.end||o.end>=today());
  /* the best live offer for one package */
  const offerFor = p => (D.offers||[]).filter(o=>isLive(o)&&(o.appliesTo==="all"||(Array.isArray(o.appliesTo)&&o.appliesTo.includes(p.id)))).sort((a,b)=>b.percent-a.percent)[0]||null;
  const mainOffer = () => (D.offers||[]).filter(o=>isLive(o)&&o.appliesTo==="all").sort((a,b)=>b.percent-a.percent)[0]||null;
  const pay = (price,p) => { const o=offerFor(p); return Math.round(price*(1-(o?o.percent:0)/100)); };
  const packages = (D.packages||[]).filter(p=>p.show!==false);
  /* lowest price per person among the packages of a destination, or null when there is no price yet */
  const fromPrice = id => { const l=packages.filter(p=>p.dest===id).flatMap(p=>(p.prices||[]).map(x=>pay(x.price,p))); return l.length?Math.min(...l):null; };
  const offerText = o => o.name+(+o.percent>0?": "+o.percent+"% off":"");
  /* ---------- WEBSAVE: the amount a visitor won in "Try your luck" ---------- */
  const cp = D.coupon||{};
  const luck = () => { try{ const l=JSON.parse(localStorage.getItem("mmLuck")||"null"); return cp.on&&l&&l.amount&&l.until>=today()?l:null; }catch(e){ return null; } };
  const niceDate = iso => new Date(iso+"T12:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
  const BAR = "━━━━━━━━━━━━━━━";
  /* added to the end of every WhatsApp message */
  const srcText = () => { const l=luck(); return "\n\n"+BAR+"\n"+(cp.on?"🎁 *WEB EXCLUSIVE*\n"+(l?"🏷️ *"+cp.name+" offer: Rs "+l.amount.toLocaleString("en-IN")+" off*\n🔑 Code: *"+l.code+"* (phone ending "+l.end+")\n📅 Valid till "+niceDate(l.until)+", on holiday packages\n":"🏷️ Please tell me about the *"+cp.name+"* offer\n")+BAR+"\n":"")+"🌐 _via www.manzilmubarak.in_"; };
  /* puts the newest WEBSAVE amount on a WhatsApp link */
  const retag = a => { try{ const u=new URL(a.href), t=u.searchParams.get("text")||"", k=t.indexOf("\n\n"+BAR); a.href=wa((k<0?t:t.slice(0,k))+srcText()); }catch(e){} };
  const wa = text => "https://wa.me/"+WHATSAPP+"?text="+encodeURIComponent(text);
  const calm = matchMedia("(prefers-reduced-motion:reduce)");
  return {luck,niceDate,retag,offerText,D,WHATSAPP,esc,rupee,today,offerFor,mainOffer,pay,packages,fromPrice,coupon:cp,srcText,wa,calm};
})();

/* ---------- things every page has ---------- */
document.addEventListener("DOMContentLoaded",function(){
  const o = MM.mainOffer();
  document.querySelectorAll("[data-offer-line]").forEach(e=>{ if(o) e.innerHTML = +o.percent>0 ? MM.esc(o.name)+": <b>"+o.percent+"% off all packages</b>" : "<b>"+MM.esc(o.name)+"</b> on all packages"; else e.remove(); });
  document.querySelectorAll("[data-offer-only]").forEach(e=>{ if(!o) e.remove(); });
  if(!MM.coupon.on) document.querySelectorAll("[data-coupon],[data-luck]").forEach(e=>e.remove());
  MM.luckBoxes();
  /* so you can tell that a chat came from the website */
  document.querySelectorAll("a[data-wa]").forEach(a=>{ a.href = MM.wa(a.dataset.wa.replace(/\\n/g,"\n")+MM.srcText()); a.target="_blank"; a.rel="noopener"; });

  /* phone menu */
  const b=document.getElementById("menuBtn"), m=document.getElementById("mobMenu");
  if(b&&m){
    const set=v=>{m.hidden=!v;b.setAttribute("aria-expanded",v);b.setAttribute("aria-label",v?"Close menu":"Open menu");};
    b.onclick=()=>set(m.hidden);
    m.addEventListener("click",e=>{if(e.target.closest("a"))set(false);});
    document.addEventListener("click",e=>{if(!m.hidden&&!e.target.closest("header"))set(false);});
    document.addEventListener("keydown",e=>{if(e.key==="Escape")set(false);});
  }
  const hdr=document.querySelector("header.site"), prog=document.getElementById("prog");
  const onScroll=()=>{ const max=document.documentElement.scrollHeight-innerHeight; if(hdr)hdr.classList.toggle("scrolled",scrollY>40); if(prog)prog.style.transform="scaleX("+(max>0?Math.min(1,scrollY/max):0)+")"; };
  addEventListener("scroll",onScroll,{passive:true}); onScroll();
  MM.reveal(document);
  snow();
});

/* ---------- pieces glide in when they scroll into view ---------- */
MM.reveal = root => {
  const els=[...root.querySelectorAll(".rv-in:not(.in)")];
  if(MM.calm.matches||!("IntersectionObserver" in window)){ els.forEach(e=>e.classList.add("in")); return; }
  const io=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target); } }),{threshold:.08,rootMargin:"0px 0px -30px 0px"});
  els.forEach(e=>io.observe(e));
};

/* ---------- falling snow ---------- */
function snow(){
  const c=document.createElement("canvas"); c.id="snow"; c.setAttribute("aria-hidden","true"); document.body.appendChild(c);
  const x=c.getContext("2d"), btn=document.getElementById("snowBtn");
  let W,H,flakes=[],raf=0,last=0,wind=0,off=false;
  try{ off=localStorage.getItem("mmSnowOff")==="1"; }catch(e){}
  /* one soft flake, drawn once. The faint blue tint keeps it visible on white parts of the page. */
  const dot=document.createElement("canvas"); dot.width=dot.height=32; const d=dot.getContext("2d");
  const g=d.createRadialGradient(16,16,0,16,16,16);
  g.addColorStop(0,"rgba(236,246,252,1)");g.addColorStop(.38,"rgba(222,239,248,.95)");g.addColorStop(.7,"rgba(196,224,240,.42)");g.addColorStop(1,"rgba(196,224,240,0)");
  d.fillStyle=g;d.fillRect(0,0,32,32);
  const make=top=>{ const z=Math.random(); return {x:Math.random()*W,y:top?-12:Math.random()*H,z,r:2.6+z*z*7.5,v:22+z*58,s:Math.random()*6.28,w:.5+Math.random()*.9}; };
  function size(){
    const r=Math.min(2,devicePixelRatio||1); W=innerWidth;H=innerHeight;c.width=W*r;c.height=H*r;c.style.width=W+"px";c.style.height=H+"px";x.setTransform(r,0,0,r,0,0);
    const n=Math.round(Math.min(120,Math.max(40,W*H/11000))); while(flakes.length<n)flakes.push(make(false)); flakes.length=n;
  }
  function frame(t){
    const dt=Math.min(.05,(t-last)/1000||0); last=t; wind=Math.sin(t/7000)*16+Math.sin(t/2900)*6;
    x.clearRect(0,0,W,H);
    for(const f of flakes){
      f.s+=dt*f.w; f.y+=f.v*dt; f.x+=(wind*(.4+f.z)+Math.sin(f.s)*14)*dt;
      if(f.y>H+12)Object.assign(f,make(true)); if(f.x<-12)f.x=W+10; if(f.x>W+12)f.x=-10;
      x.globalAlpha=.45+f.z*.5; x.drawImage(dot,f.x-f.r,f.y-f.r,f.r*2,f.r*2);
    }
    raf=requestAnimationFrame(frame);
  }
  const run=()=>{ cancelAnimationFrame(raf); raf=0; const go=!off&&!MM.calm.matches&&!document.hidden; if(go){last=performance.now();raf=requestAnimationFrame(frame);}else if(off||MM.calm.matches)x.clearRect(0,0,W,H); if(btn){btn.textContent=off?"Let it snow":"Stop snow";btn.hidden=MM.calm.matches;} };
  size(); run();
  addEventListener("resize",size); document.addEventListener("visibilitychange",run); MM.calm.addEventListener("change",run);
  if(btn)btn.onclick=()=>{ off=!off; try{localStorage.setItem("mmSnowOff",off?"1":"0");}catch(e){} run(); };
}

/* ---------- Try your luck ----------
   One try for each phone number. Google Sheet keeps the list (see luck.gs) and picks the amount.
   Until the sheet is connected in the dashboard, the amount is picked here and remembered on this device only. */
(function(){
  const C=MM.coupon, esc=MM.esc, range=()=>MM.rupee(C.min)+" to "+MM.rupee(C.max);
  const cleanPhone = v => { const s=String(v||"").trim(); let d=s.replace(/\D/g,""); if(s[0]==="+"&&!d.startsWith("91")) return d.length>=8&&d.length<=15?"+"+d:""; if(d.length===12&&d.startsWith("91"))d=d.slice(2); if(d.length===11&&d[0]==="0")d=d.slice(1); return d.length===10&&/^[6-9]/.test(d)?"+91"+d:""; };
  const plusMonth = () => { const t=new Date(); t.setMonth(t.getMonth()+1); return t.getFullYear()+"-"+String(t.getMonth()+1).padStart(2,"0")+"-"+String(t.getDate()).padStart(2,"0"); };
  MM.luckHTML = () => { if(!C.on) return ""; const l=MM.luck();
    return l ? `<div class="cpn-l"><b class="cpn-t">You won ${MM.rupee(l.amount)} off your holiday package</b><span class="cpn-sub">It is added to all your WhatsApp messages. Valid till ${MM.niceDate(l.until)}.</span></div><div class="cpn-r"><span class="cpn-code">${esc(l.code)}</span><button type="button" class="cpn-copy" data-copycode>Copy code</button></div>`
      : `<div class="cpn-l"><b class="cpn-t">Try your luck with ${esc(C.name)}</b><span class="cpn-sub">Win ${range()} off your holiday package. One try for each phone number.</span></div><button type="button" class="cpn-go" data-luck>Try my luck</button>`; };
  MM.luckBoxes = () => { document.querySelectorAll("[data-luckbox]").forEach(b=>b.innerHTML=MM.luckHTML()); document.querySelectorAll(".topbar [data-luck]").forEach(b=>{const l=MM.luck();b.textContent=l?"Your "+C.name+": "+MM.rupee(l.amount)+" off":"Try your luck";}); };

  async function draw(phone){
    if(C.luckUrl){
      const r=await fetch(C.luckUrl,{method:"POST",body:JSON.stringify({phone,page:location.pathname.split("/").pop()||"home"})}); const j=await r.json();
      if(!j.ok) throw Error(j.message||"That did not work. Please try again."); return j;
    }
    const old=JSON.parse(localStorage.getItem("mmLuck")||"null"); if(old) return {...old,again:true};
    const n=Math.floor((C.max-C.min)/100)+1, x=crypto.getRandomValues(new Uint32Array(1))[0]%n, amount=C.min+x*100;
    return {amount,code:C.name+amount,until:plusMonth(),again:false};
  }

  function open(){
    let d=document.getElementById("luck"); if(d) d.remove();
    d=document.createElement("dialog"); d.id="luck"; d.setAttribute("aria-labelledby","luckT"); document.body.appendChild(d);
    const close=()=>{d.close();}; d.addEventListener("close",()=>d.remove()); d.addEventListener("click",e=>{ if(e.target===d||e.target.closest("[data-x]")) close(); });
    const won=MM.luck(); if(won) show(won,true); else ask(); d.showModal();
    function ask(){
      const known=(document.getElementById("f-phone")||document.getElementById("ph")||{}).value||"";
      d.innerHTML=`<button type="button" class="lx" data-x aria-label="Close">×</button><h2 id="luckT">Try your luck</h2><p>Win ${range()} off your holiday package with ${esc(C.name)}.</p>
      <form><label for="luckP">Your phone number</label><input id="luckP" type="tel" inputmode="tel" autocomplete="tel" placeholder="10-digit mobile number" value="${esc(known)}" aria-describedby="luckN luckE"><div class="lerr" id="luckE" role="alert"></div><button class="btn btn-berry">Get my card</button></form>
      <p class="lnote" id="luckN">One try for each number. We save your number to check this.</p>`;
      const f=d.querySelector("form"), e=d.querySelector(".lerr"), b=f.querySelector("button"); d.querySelector("input").focus();
      f.onsubmit=async ev=>{ ev.preventDefault(); const p=cleanPhone(f.luckP.value); if(!p){ e.textContent="Please enter a valid mobile number. Outside India, start with + and your country code."; f.luckP.focus(); return; }
        e.textContent=""; b.disabled=true; b.textContent="Getting your card…";
        try{ const j=await draw(p); show({amount:+j.amount,code:String(j.code),until:String(j.until),end:j.end||p.slice(-4)},!!j.again); }
        catch(x){ e.textContent=x instanceof TypeError||x instanceof SyntaxError?"We could not connect. Check your internet and try again.":x.message; b.disabled=false; b.textContent="Get my card"; } };
    }
    function save(l){ if(l.until<MM.today()) return; try{localStorage.setItem("mmLuck",JSON.stringify(l));}catch(e){} document.querySelectorAll('a[href*="wa.me/"]').forEach(MM.retag); MM.luckBoxes(); document.dispatchEvent(new Event("mm-luck")); }
    function show(l,again){
      const over=l.until<MM.today();
      d.innerHTML=`<button type="button" class="lx" data-x aria-label="Close">×</button><h2 id="luckT">${over?"This number has already played":again?"You have already played":"Scratch the frost"}</h2>
      <p class="lsub">${over?`Its ${esc(C.name)} offer ended on ${MM.niceDate(l.until)}.`:again?"Each number gets one try. This is your amount:":"Rub the card with your finger or mouse."}</p>
      ${over?"":`<div class="lcard"><div class="lwin"${again?"":' aria-hidden="true"'}><b>${MM.rupee(l.amount)}</b><span>off your holiday package</span><em>${esc(l.code)}</em></div></div>`}
      <div class="lacts"></div><p class="lnote" role="status"></p>`;
      const acts=d.querySelector(".lacts"), note=d.querySelector(".lnote");
      let kept=false; const done=()=>{ kept=true; save(l); d.querySelector("#luckT").textContent=again?"You have already played":"You won "+MM.rupee(l.amount)+" off"; if(!again)d.querySelector(".lsub").textContent="It is now added to all your WhatsApp messages."; d.querySelector(".lwin").removeAttribute("aria-hidden"); d.querySelector(".lcard").classList.add("open");
        acts.innerHTML=`<a class="btn btn-berry" target="_blank" rel="noopener" href="${MM.wa("👋 *Hi Manzil Mubarak!*\n\n🌴 I want to *plan a trip* with my "+C.name+" offer."+MM.srcText())}">Use it on WhatsApp</a>${location.pathname.endsWith("customise.html")?`<button type="button" class="btn btn-ghost" data-x>Continue my trip</button>`:`<a class="btn btn-ghost" href="customise.html">Plan my trip</a>`}`; note.textContent="Valid till "+MM.niceDate(l.until)+", on holiday packages."; };
      if(over){ acts.innerHTML=`<button type="button" class="btn btn-ghost" data-x>Close</button>`; return; }
      if(again) return done();
      acts.innerHTML=`<button type="button" class="btn btn-ghost" data-rev>Reveal without scratching</button>`; frost(d.querySelector(".lcard"),done); d.addEventListener("close",()=>{ if(!kept)save(l); }); /* closed early: they still keep the amount */ acts.querySelector("[data-rev]").onclick=()=>d.querySelector("canvas").dispatchEvent(new Event("reveal"));
    }
  }
  /* the frosted cover that you rub away */
  function frost(box,done){
    const c=document.createElement("canvas"), W=c.width=640, H=c.height=340, x=c.getContext("2d",{willReadFrequently:true}); let last=null, moves=0, over=false; box.appendChild(c);
    const g=x.createLinearGradient(0,0,W,H); g.addColorStop(0,"#D9EEF9"); g.addColorStop(.5,"#F7FCFF"); g.addColorStop(1,"#B9DDF0"); x.fillStyle=g; x.fillRect(0,0,W,H);
    x.lineCap="round"; for(let i=0;i<46;i++){ const cx=Math.random()*W, cy=Math.random()*H, r=8+Math.random()*30; x.strokeStyle=`rgba(${i%2?"255,255,255":"122,176,207"},${.25+Math.random()*.45})`; x.lineWidth=1.5+Math.random()*1.5; for(let k=0;k<6;k++){ const a=k*Math.PI/3+i, ex=cx+Math.cos(a)*r, ey=cy+Math.sin(a)*r; x.beginPath(); x.moveTo(cx,cy); x.lineTo(ex,ey); for(const s of[-.6,.6]){ x.moveTo(cx+Math.cos(a)*r*.6,cy+Math.sin(a)*r*.6); x.lineTo(cx+Math.cos(a)*r*.6+Math.cos(a+s)*r*.3,cy+Math.sin(a)*r*.6+Math.sin(a+s)*r*.3); } x.stroke(); } }
    x.fillStyle="#04263B"; x.font="600 34px Figtree,sans-serif"; x.textAlign="center"; x.fillText("Scratch here",W/2,H/2+12);
    const at=e=>{const b=c.getBoundingClientRect();return[(e.clientX-b.left)*W/b.width,(e.clientY-b.top)*H/b.height];};
    const finish=()=>{ if(over)return; over=true; c.classList.add("gone"); setTimeout(()=>c.remove(),500); done(); };
    c.addEventListener("reveal",finish);
    c.onpointerdown=e=>{last=at(e);c.setPointerCapture(e.pointerId);rub(e);}; c.onpointermove=e=>{if(last)rub(e);}; c.onpointerup=c.onpointercancel=()=>last=null;
    function rub(e){ const p=at(e); x.globalCompositeOperation="destination-out"; x.strokeStyle="#000"; x.lineWidth=74; x.beginPath(); x.moveTo(last[0],last[1]); x.lineTo(p[0]+.1,p[1]); x.stroke(); last=p; if(++moves%6===0){ const a=x.getImageData(0,0,W,H).data; let n=0,t=0; for(let i=3;i<a.length;i+=4*97){t++; if(a[i]<40)n++;} if(n/t>.42)finish(); } }
  }
  document.addEventListener("click",async e=>{
    if(e.target.closest("[data-luck]")){ e.preventDefault(); return open(); }
    const k=e.target.closest("[data-copycode]"); if(k){ const l=MM.luck(); try{await navigator.clipboard.writeText(l.code);k.textContent="Copied";}catch(x){k.textContent="Select the code to copy";} setTimeout(()=>k.textContent="Copy code",2200); }
  });
  /* every WhatsApp link gets the newest amount just before it opens */
  for(const t of["click","auxclick"]) document.addEventListener(t,e=>{ const a=e.target.closest&&e.target.closest('a[href*="wa.me/"]'); if(a)MM.retag(a); },true);
})();
