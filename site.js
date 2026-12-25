/* Shared by every page: prices, offers, WhatsApp links, falling snow and scroll animations. */
const MM = (function(){
  const D = window.MM_DATA || {offers:[],packages:[],destinations:[],coupon:{on:false}};
  const WHATSAPP = "918968116848";
  const esc = s => String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const rupee = n => "₹"+Math.round(n).toLocaleString("en-IN");
  const today = () => { const d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
  const isLive = o => o.on && +o.percent>0 && (!o.start||o.start<=today()) && (!o.end||o.end>=today());
  /* the best live offer for one package */
  const offerFor = p => (D.offers||[]).filter(o=>isLive(o)&&(o.appliesTo==="all"||(Array.isArray(o.appliesTo)&&o.appliesTo.includes(p.id)))).sort((a,b)=>b.percent-a.percent)[0]||null;
  const mainOffer = () => (D.offers||[]).filter(o=>isLive(o)&&o.appliesTo==="all").sort((a,b)=>b.percent-a.percent)[0]||null;
  const pay = (price,p) => { const o=offerFor(p); return Math.round(price*(1-(o?o.percent:0)/100)); };
  const packages = (D.packages||[]).filter(p=>p.show!==false);
  /* lowest price per person among the packages of a destination, or null when there is no price yet */
  const fromPrice = id => { const l=packages.filter(p=>p.dest===id).flatMap(p=>(p.prices||[]).map(x=>pay(x.price,p))); return l.length?Math.min(...l):null; };
  const cp = D.coupon||{};
  const srcText = () => "\n\n━━━━━━━━━━━━━━━\n"+(cp.on?"🎁 *WEB EXCLUSIVE*\n🏷️ Coupon code: *"+cp.code+"*\n━━━━━━━━━━━━━━━\n":"")+"🌐 _via www.manzilmubarak.in_";
  const wa = text => "https://wa.me/"+WHATSAPP+"?text="+encodeURIComponent(text);
  const calm = matchMedia("(prefers-reduced-motion:reduce)");
  return {D,WHATSAPP,esc,rupee,today,offerFor,mainOffer,pay,packages,fromPrice,coupon:cp,srcText,wa,calm};
})();

/* ---------- things every page has ---------- */
document.addEventListener("DOMContentLoaded",function(){
  const o = MM.mainOffer();
  document.querySelectorAll("[data-offer-line]").forEach(e=>{ if(o) e.innerHTML = MM.esc(o.name)+": <b>"+o.percent+"% off all packages</b>"; else e.remove(); });
  document.querySelectorAll("[data-offer-only]").forEach(e=>{ if(!o) e.remove(); });
  document.querySelectorAll("[data-offer-percent]").forEach(e=>{ if(o) e.textContent=o.percent; });
  if(!MM.coupon.on) document.querySelectorAll("[data-coupon]").forEach(e=>e.remove());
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
