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
  /* the prize wheel: one slice for each amount, in steps of 100 */
  const PRIZES=(()=>{ const l=[]; for(let a=C.min;a<=C.max;a+=100)l.push(a); const lo=l.slice(0,Math.ceil(l.length/2)), hi=l.slice(lo.length).reverse(), o=[]; while(hi.length||lo.length){ if(hi.length)o.push(hi.shift()); if(lo.length)o.push(lo.shift()); } return o; })();
  const turnTo = amount => -PRIZES.indexOf(amount)*360/PRIZES.length;
  function wheel(turn){
    const n=PRIZES.length, w=360/n, at=(deg,r)=>{const t=(deg-90)*Math.PI/180;return (150+Math.cos(t)*r).toFixed(2)+" "+(150+Math.sin(t)*r).toFixed(2);}, tone=[["#F2A922","#04263B"],["#0B5C86","#FFFFFF"],["#E3F1F9","#04263B"]], pick=i=>tone[n%3?1+i%2:i%3];
    const slices=PRIZES.map((a,i)=>`<path d="M150 150L${at(i*w-w/2,132)}A132 132 0 0 1 ${at(i*w+w/2,132)}Z" fill="${pick(i)[0]}" stroke="#fff" stroke-width="2"/><text transform="rotate(${i*w} 150 150)" x="150" y="62" text-anchor="middle" fill="${pick(i)[1]}">${MM.rupee(a)}</text>`).join("");
    const dots=Array.from({length:n*3},(_,i)=>{const [x,y]=at(i*360/(n*3)+w/6,140).split(" ");return `<circle cx="${x}" cy="${y}" r="3" fill="${i%2?"#FFD27A":"#fff"}"/>`;}).join("");
    const flake=[0,60,120,180,240,300].map(d=>`<path transform="rotate(${d} 150 150)" d="M150 150V130M150 138l-5-5M150 138l5-5"/>`).join("");
    return `<div class="wheel" aria-hidden="true"><svg viewBox="0 0 300 300"><g class="rot" style="transform:rotate(${turn||0}deg)"><circle cx="150" cy="150" r="148" fill="#073A57"/>${slices}${dots}</g><circle cx="150" cy="150" r="29" fill="#fff" stroke="#073A57" stroke-width="5"/><g fill="none" stroke="#0B6FA3" stroke-width="3" stroke-linecap="round">${flake}</g></svg><i class="pin"></i></div>`;
  }
  MM.luckHTML = () => { if(!C.on) return ""; const l=MM.luck();
    return l ? `<div class="cpn-l"><b class="cpn-t">You won ${MM.rupee(l.amount)} off</b><span class="cpn-sub">It is added to all your WhatsApp messages. Valid till ${MM.niceDate(l.until)}, on holiday packages.</span><div class="cpn-r"><span class="cpn-code">${esc(l.code)}</span><button type="button" class="cpn-copy" data-copycode>Copy code</button></div></div>${wheel(turnTo(l.amount))}`
      : `<div class="cpn-l"><b class="cpn-t">Spin the winter wheel</b><span class="cpn-sub">Win ${range()} off your holiday package. One spin for each phone number.</span><div class="cpn-r"><button type="button" class="cpn-go" data-luck>Spin the wheel</button></div></div><button type="button" class="wbtn idle" data-luck tabindex="-1" aria-hidden="true">${wheel(0)}</button>`; };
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
    let pending=null; /* an amount that is already drawn: kept even if the window is closed early */
    d.addEventListener("close",()=>{ if(pending)save(pending); pending=null; d.remove(); }); d.addEventListener("click",e=>{ if(e.target===d||e.target.closest("[data-x]")) d.close(); });
    const won=MM.luck();
    d.innerHTML=`<button type="button" class="lx" data-x aria-label="Close">×</button><h2 id="luckT">Spin the winter wheel</h2><p class="lsub">Win ${range()} off your holiday package.</p>${wheel(won?turnTo(won.amount):0)}<div class="lbody"></div>`;
    const body=d.querySelector(".lbody"), rot=d.querySelector(".rot"), title=d.querySelector("#luckT"), sub=d.querySelector(".lsub"), calm=matchMedia("(prefers-reduced-motion:reduce)").matches;
    let ang=0, speed=0, target=null, raf=0; const face=()=>rot.style.transform=`rotate(${ang}deg)`;
    if(won) result(won,true); else ask(); d.showModal(); if(!won) d.querySelector("input").focus();

    /* the wheel speeds up while we wait, then slows down onto the amount */
    function start(){ if(calm)return; let last=performance.now(); d.classList.add("spin"); const go=t=>{ const dt=Math.min(40,t-last); last=t; speed=Math.min(.62,speed+dt*.0011); ang+=speed*dt; face(); raf=requestAnimationFrame(go); }; raf=requestAnimationFrame(go); }
    function halt(){ cancelAnimationFrame(raf); speed=0; d.classList.remove("spin"); }
    function land(amount){ return new Promise(ok=>{ cancelAnimationFrame(raf); const stop=turnTo(amount); if(calm||!PRIZES.includes(amount)){ if(PRIZES.includes(amount)){ang=stop;face();} halt(); return ok(); }
      const from=ang, slice=360/PRIZES.length, v=Math.max(speed,.3); let to=stop+(Math.random()-.5)*slice*.5; to+=360*Math.ceil((from+1440-to)/360);
      const T=3*(to-from)/v, t0=performance.now(); /* starts at the speed it already has, so there is no jump */
      const go=t=>{ const k=Math.min(1,Math.max(0,(t-t0)/T)); ang=from+(to-from)*(1-Math.pow(1-k,3)); face(); if(k<1&&d.isConnected) raf=requestAnimationFrame(go); else { d.classList.remove("spin"); ok(); } }; raf=requestAnimationFrame(go); }); }

    function ask(){
      const known=(document.getElementById("f-phone")||document.getElementById("ph")||{}).value||"";
      body.innerHTML=`<form><label for="luckP">Your phone number</label><input id="luckP" type="tel" inputmode="tel" autocomplete="tel" placeholder="10-digit mobile number" value="${esc(known)}" aria-describedby="luckN luckE"><div class="lerr" id="luckE" role="alert"></div><button class="btn btn-berry">Spin the wheel</button></form>
      <p class="lnote" id="luckN">One spin for each number. We save your number to check this.</p>`;
      const f=body.querySelector("form"), e=body.querySelector(".lerr"), b=f.querySelector("button");
      f.onsubmit=async ev=>{ ev.preventDefault(); const p=cleanPhone(f.luckP.value); if(!p){ e.textContent="Please enter a valid mobile number. Outside India, start with + and your country code."; f.luckP.focus(); return; }
        e.textContent=""; b.disabled=f.luckP.disabled=true; b.textContent="Spinning…"; start();
        try{ const [j]=await Promise.all([draw(p),new Promise(r=>setTimeout(r,calm?0:900))]); const l={amount:+j.amount,code:String(j.code),until:String(j.until),end:j.end||p.slice(-4)}, over=l.until<MM.today(); if(!over&&d.isConnected) pending=l; else if(!over) return save(l);
          if(j.again){ halt(); if(over) return ended(l); ang=turnTo(l.amount); face(); return result(l,true); }
          await land(l.amount); if(d.isConnected) result(l,false); }
        catch(x){ halt(); e.textContent=x instanceof TypeError||x instanceof SyntaxError?"We could not connect. Check your internet and try again.":x.message; b.disabled=f.luckP.disabled=false; b.textContent="Spin the wheel"; } };
    }
    function save(l){ if(l.until<MM.today()) return; try{localStorage.setItem("mmLuck",JSON.stringify(l));}catch(e){} document.querySelectorAll('a[href*="wa.me/"]').forEach(MM.retag); MM.luckBoxes(); document.dispatchEvent(new Event("mm-luck")); }
    function ended(l){ title.textContent="This number has already played"; sub.textContent=`Its ${C.name} offer ended on ${MM.niceDate(l.until)}.`; body.innerHTML='<div class="lacts"><button type="button" class="btn btn-ghost" data-x>Close</button></div>'; }
    function result(l,again){
      pending=null; save(l); title.textContent=again?"You have already played":"You won "+MM.rupee(l.amount)+" off"; sub.textContent=again?"Each number gets one spin. Your amount is "+MM.rupee(l.amount)+" off.":"It is now added to all your WhatsApp messages.";
      body.innerHTML=`<div class="lcode" role="status"><span class="cpn-code">${esc(l.code)}</span><small>Valid till ${MM.niceDate(l.until)}, on holiday packages</small></div><div class="lacts"><a class="btn btn-berry" target="_blank" rel="noopener" href="${MM.wa("👋 *Hi Manzil Mubarak!*\n\n🌴 I want to *plan a trip* with my "+C.name+" offer."+MM.srcText())}">Use it on WhatsApp</a>${location.pathname.endsWith("customise.html")?`<button type="button" class="btn btn-ghost" data-x>Continue my trip</button>`:`<a class="btn btn-ghost" href="customise.html">Plan my trip</a>`}</div>`;
      if(!again&&!calm){ const w=d.querySelector(".wheel"); for(let i=0;i<18;i++){ const f=document.createElement("i"); f.className="burst"; f.textContent="❄"; const a=i*20*Math.PI/180, r=130+Math.random()*60; f.style.cssText=`--x:${Math.cos(a)*r}px;--y:${Math.sin(a)*r}px;font-size:${12+Math.random()*14}px;color:${i%3?"#0B6FA3":"#D98E08"}`; w.appendChild(f); setTimeout(()=>f.remove(),1400); } }
    }
  }
  document.addEventListener("click",async e=>{
    if(e.target.closest("[data-luck]")){ e.preventDefault(); return open(); }
    const k=e.target.closest("[data-copycode]"); if(k){ const l=MM.luck(); try{await navigator.clipboard.writeText(l.code);k.textContent="Copied";}catch(x){k.textContent="Select the code to copy";} setTimeout(()=>k.textContent="Copy code",2200); }
  });
  /* every WhatsApp link gets the newest amount just before it opens */
  for(const t of["click","auxclick"]) document.addEventListener(t,e=>{ const a=e.target.closest&&e.target.closest('a[href*="wa.me/"]'); if(a)MM.retag(a); },true);
})();
