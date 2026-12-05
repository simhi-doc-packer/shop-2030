const STORES=[
 {id:"amazon",n:"Amazon",c:"#ff9900",l:"A",
  url:(q,f)=>"https://www.amazon.com/s?k="+q+"&s=price-asc-rank",
  sup:{price:1,rating:1,ship:0}},
 {id:"ali",n:"AliExpress",c:"#e62e04",l:"Ali",
  url:(q,f)=>"https://www.aliexpress.com/wholesale?SearchText="+q+"&SortType=price_asc"+(f.ship?"&isFreeShip=y":""),
  sup:{price:1,rating:0,ship:1}},
 {id:"temu",n:"Temu",c:"#fb7701",l:"T",
  url:(q)=>"https://www.temu.com/search_result.html?search_key="+q,
  sup:{price:0,rating:0,ship:0}},
 {id:"shein",n:"Shein",c:"#111",l:"S",
  url:(q)=>"https://il.shein.com/pdsearch/"+q+"/",
  sup:{price:0,rating:0,ship:0}},
 {id:"next",n:"Next",c:"#6b6b6b",l:"N",
  url:(q)=>"https://www.next.co.il/en/search?w="+q,
  sup:{price:0,rating:0,ship:0}}
];
const LANGS=window.SHOP_LANGS||[];
const I18N={};LANGS.forEach(L=>{I18N[L.code]=Object.assign({},L.t,{dir:L.dir})});
const st=JSON.parse(localStorage.getItem("s30st")||"null")||{f:{},s:{amazon:1,ali:1,temu:1,shein:1,next:1}};
if(!st.sort)st.sort="best";
else if(st.sort==="asc"&&!st.sortSet)st.sort="best";
if(!st.lang)st.lang="he";
if(!st.cur)st.cur="ils";
const T=()=>I18N[st.lang]||I18N.he;
const $=id=>document.getElementById(id);
let RATE=null,RATEINFO="",GBPRATE=null,USDGBP=null;
async function loadRate(){
 try{const c=JSON.parse(localStorage.getItem("ilsrate")||"null");if(c&&c.g&&Date.now()-c.t<6*3600e3){RATE=c.r;GBPRATE=c.g;USDGBP=c.ug||null;RATEINFO=c.i;return}}catch(e){}
 try{const r=await fetch("https://open.er-api.com/v6/latest/USD");const d=await r.json();if(d.rates&&d.rates.ILS){RATE=d.rates.ILS;if(d.rates.GBP){USDGBP=d.rates.GBP;GBPRATE=d.rates.ILS/d.rates.GBP}RATEINFO="open.er-api.com";}}catch(e){}
 if(!RATE)try{const r=await fetch("https://api.frankfurter.dev/v1/latest?base=USD&symbols=ILS,GBP");const d=await r.json();RATE=d.rates.ILS;if(d.rates.GBP){USDGBP=d.rates.GBP;GBPRATE=d.rates.ILS/d.rates.GBP}RATEINFO="frankfurter.dev (ECB)"}catch(e){}
 if(RATE)localStorage.setItem("ilsrate",JSON.stringify({t:Date.now(),r:RATE,g:GBPRATE,ug:USDGBP,i:RATEINFO}));
}
const toDisp=it=>{
 const c=it.currency||"$";
 if(st.cur==="usd"){
  if(c==="£"&&USDGBP)return {p:it.price/USDGBP,s:it.shipping==null?null:it.shipping/USDGBP,ils:false,c:"$",ok:true};
  return {p:it.price,s:it.shipping,ils:false,c,ok:c==="$"};
 }
 if(c==="₪")return {p:it.price,s:it.shipping,ils:true,real:true,c,ok:true};
 if(c==="$"&&RATE)return {p:it.price*RATE,s:it.shipping==null?null:it.shipping*RATE,ils:true,real:false,c,ok:true};
 if(c==="£"&&GBPRATE)return {p:it.price*GBPRATE,s:it.shipping==null?null:it.shipping*GBPRATE,ils:true,real:false,c,ok:true};
 return {p:it.price,s:it.shipping,ils:false,c,ok:false};
};
const num=n=>{const r=Math.round(n*10)/10;return Number.isInteger(r)?String(r):r.toFixed(1)};
const money=v=>v.ils?num(v.p)+" ₪":(v.c||"")+num(v.p);
const moneyS=v=>v.ils?num(v.s)+" ₪":(v.c||"")+num(v.s);
function save(){localStorage.setItem("s30st",JSON.stringify(st))}
function pills(box,items,obj){
 box.innerHTML="";
 items.forEach(([id,n])=>{const l=document.createElement("label");l.className="pill"+(obj[id]?" on":"");
  l.innerHTML='<input type="checkbox"'+(obj[id]?" checked":"")+'>'+n;
  l.querySelector("input").onchange=e=>{obj[id]=e.target.checked?1:0;l.classList.toggle("on",e.target.checked);save();if($("q").value.trim())run()};
  box.appendChild(l)});
}
function sortItems(a,key){
 if(st.sort==="rating"){a.sort((x,y)=>(y.rating||-1)-(x.rating||-1));return a}
 const conv=a.filter(i=>toDisp(i).ok),un=a.filter(i=>!toDisp(i).ok);
 if(st.sort==="asc")conv.sort((x,y)=>key(x)-key(y));
 else if(st.sort==="desc")conv.sort((x,y)=>key(y)-key(x));
 else{
  const ps=conv.map(key),mn=Math.min.apply(null,ps),mx=Math.max.apply(null,ps),rg=(mx-mn)||1;
  const sc=i=>{const pn=(key(i)-mn)/rg;const rn=i.rating==null?0.4:Math.max(0,Math.min(1,i.rating/5));return 0.55*rn+0.45*(1-pn)};
  conv.sort((x,y)=>sc(y)-sc(x));
 }
 return conv.concat(un);
}
const SORTIDS=["best","asc","desc","rating"];
function sortpills(box,names){
 box.innerHTML="";
 SORTIDS.forEach((id,i)=>{const l=document.createElement("label");l.className="pill sel"+(st.sort===id?" on":"");
  l.innerHTML='<input type="radio" name="sort"'+(st.sort===id?" checked":"")+'>'+names[i];
  l.querySelector("input").onchange=()=>{st.sort=id;st.sortSet=1;save();renderSort();if($("q").value.trim())run()};
  box.appendChild(l)});
}
function renderSort(){sortpills($("sorts"),T().sorts)}
function hist(){try{return JSON.parse(localStorage.getItem("s30hist")||"[]")}catch(e){return[]}}
function addHist(t){let h=hist().filter(x=>x!==t);h.unshift(t);localStorage.setItem("s30hist",JSON.stringify(h.slice(0,8)));renderHist()}
function renderHist(){
 const h=hist(),row=$("histrow");
 if(!h.length){row.style.display="none";return}
 row.style.display="flex";
 const box=$("hist");box.innerHTML="";
 h.forEach(t=>{const b=document.createElement("button");b.type="button";b.className="pill hp";b.textContent=t;
  b.onclick=()=>{$("q").value=t;document.querySelector("header").classList.add("min");run()};box.appendChild(b)});
 const c=document.createElement("button");c.type="button";c.className="pill hp hclear";c.textContent=T().clear;
 c.onclick=()=>{localStorage.removeItem("s30hist");renderHist()};box.appendChild(c);
}
function optRow(parent,label,names,cur,cb){
 const d=document.createElement("div");d.className="pr";
 const tt=document.createElement("div");tt.className="t";tt.textContent=label;d.appendChild(tt);
 const r=document.createElement("div");r.className="row";r.style.marginTop="0";
 names.forEach((n,i)=>{const l=document.createElement("label");l.className="pill sel"+(i===cur?" on":"");
  l.innerHTML='<input type="radio"'+(i===cur?" checked":"")+'>'+n;
  l.querySelector("input").onchange=()=>{cb(i)};r.appendChild(l)});
 d.appendChild(r);parent.appendChild(d);
}
function renderPanel(){
 const t=T(),p=$("panel");p.innerHTML="";
 const hd=document.createElement("div");hd.className="phead";
 const tt=document.createElement("div");tt.className="pt";tt.textContent=t.setT;
 const x=document.createElement("button");x.type="button";x.className="px";x.textContent="✕";x.setAttribute("aria-label","close");x.onclick=()=>p.classList.remove("open");
 hd.appendChild(tt);hd.appendChild(x);p.appendChild(hd);
 const ld=document.createElement("div");ld.className="pr";
 const lt=document.createElement("div");lt.className="t";lt.textContent=t.setLang;ld.appendChild(lt);
 const si=document.createElement("input");si.type="search";si.className="lsearch";si.placeholder=t.langSearch;ld.appendChild(si);
 const list=document.createElement("div");list.className="llist";ld.appendChild(list);
 const drawL=flt=>{
  list.innerHTML="";
  LANGS.forEach(L=>{
   if(flt&&!(L.name.toLowerCase().includes(flt)||L.en.toLowerCase().includes(flt)))return;
   const b=document.createElement("button");b.type="button";b.className="lopt"+(st.lang===L.code?" on":"");
   const s1=document.createElement("span");s1.textContent=L.name;b.appendChild(s1);
   if(L.en!==L.name){const s2=document.createElement("span");s2.className="le";s2.textContent=L.en;b.appendChild(s2)}
   b.onclick=()=>{st.lang=L.code;save();renderAll();if($("q").value.trim())run()};
   list.appendChild(b)});
 };
 drawL("");si.oninput=()=>drawL(si.value.trim().toLowerCase());
 p.appendChild(ld);
 optRow(p,t.setCur,t.curs,st.cur==="ils"?0:1,i=>{st.cur=i===0?"ils":"usd";save();renderAll();if($("q").value.trim())run()});
 optRow(p,t.setSort,t.sorts,SORTIDS.indexOf(st.sort),i=>{st.sort=SORTIDS[i];st.sortSet=1;save();renderAll();if($("q").value.trim())run()});
 const b=document.createElement("button");b.type="button";b.className="pbtn";b.textContent=t.setClear;
 b.onclick=()=>{localStorage.removeItem("s30hist");renderHist()};p.appendChild(b);
}
$("logo").onclick=()=>{RUNID++;st.f={};st.sort="best";st.sortSet=0;STORES.forEach(s=>st.s[s.id]=1);save();$("q").value="";$("Lgo").classList.remove("ready");const out=$("res");delete out.dataset.busy;$("panel").classList.remove("open");document.querySelector("header").classList.remove("min");renderAll();$("q").focus()};
$("gear").onclick=e=>{e.stopPropagation();$("panel").classList.toggle("open")};
document.addEventListener("click",e=>{const p=$("panel");if(p.classList.contains("open")&&!p.contains(e.target)&&e.target.id!=="gear")p.classList.remove("open")});
function heroHTML(t){
 const lg=STORES.map((s,i)=>'<span class="hl" style="animation-delay:'+(i*0.65)+'s"><img src="'+(window.SHOP_LOGOS?window.SHOP_LOGOS[s.id]||"":"")+'" alt="'+s.n+'"></span>').join("");
 const sg=(t.sugs||[]).map(x=>'<button type="button" class="pill sug">'+esc(x)+'</button>').join("");
 return '<div class="hero"><div class="hlogos">'+lg+'</div><div class="htitle">'+esc(t.empty)+'</div><div class="hsub">'+esc(t.sugT||"")+'</div><div class="sugs">'+sg+'</div></div>';
}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function stars(r){if(r==null)return"";const k=Math.round(r);return "★".repeat(k)+"☆".repeat(5-k)+" "+Number(r).toFixed(1)}
function card(it){
 const t=T();
 const s=STORES.find(x=>x.id===it.store)||{n:it.store,c:"#444"};
 const v=toDisp(it);
 const approx=(v.ils&&!v.real)?"≈ ":"";
 let ship;
 if(v.s==null){ship=t.shipNo}
 else if(v.s===0){ship=t.shipFree}
 else{ship="+ "+moneyS(v)+" "+t.shipPlus}
 return '<a class="card" href="'+esc(it.url)+'" style="position:relative"><img loading="lazy" src="'+esc(it.image||"")+'" alt="" onerror="var p=window.SHOP_API?window.SHOP_API+\'/img?u=\'+encodeURIComponent(this.src):\'\';if(!this.dataset.p&&p){this.dataset.p=1;this.src=p}else{this.style.visibility=\'hidden\'}"><span class="tag" style="background:'+s.c+';position:absolute;top:6px;right:6px;margin:0;opacity:.92">'+s.n+'</span><div class="b" style="text-align:center"><div class="p">'+approx+money(v)+'</div><div class="s">'+ship+'</div><div class="st" style="text-align:center">'+(it.rating!=null?stars(it.rating):t.noRate)+'</div></div></a>';
}
function linkTile(s,q){
 const t=T();
 return '<a class="card" href="'+esc(s.url(q,st.f))+'"><div class="lt"><div style="width:56px;height:56px;border-radius:16px;background:'+s.c+';color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:22px">'+s.l+'</div><div style="font-weight:700;font-size:15px">'+t.ltSearch+s.n+'</div></div><div class="b" style="text-align:center"><div class="s">'+t.lt1+'</div><div class="s">'+t.lt2+'</div></div></a>';
}
function links(q){const f=st.f;const t=T();return s=>{
 const on=[];const off=[];
 [["price",t.lnkSort[0]],["rating",t.lnkSort[1]],["ship",t.lnkSort[2]]].forEach(([k,n])=>{if(f[k])(s.sup[k]?on:off).push(n)});
 const d=t.lnkD1+((on.length?t.lnkOn+on.join(", "):"")+(off.length?(on.length?" · ":"")+t.lnkOff+off.join(", "):"")||t.lnkDirect);
 return '<a class="store" href="'+s.url(q,f)+'"><div class="dot" style="background:'+s.c+';color:#fff">'+s.l+'</div><div><div class="n">'+t.ltSearch+s.n+'</div><div class="d">'+d+'</div></div><div class="go">›</div></a>'}}
let RUNID=0;
const SKEL=n=>Array.from({length:n},()=>'<div class="card sk"><div class="skimg"></div><div class="b"><div class="skl w1"></div><div class="skl w2"></div></div></div>').join("");
async function run(){
 const my=++RUNID;
 const t=T();
 const raw=$("q").value.trim();if(!raw)return;
 addHist(raw);
 const q=encodeURIComponent(raw);const sel=STORES.filter(s=>st.s[s.id]);
 const out=$("res");out.dataset.busy="1";const alive=()=>my===RUNID;
 if(!sel.length){out.innerHTML='<div class="empty">'+t.pick+'</div>';delete out.dataset.busy;return}
 if(window.SHOP_API){
  out.innerHTML='<div class="empty sm">'+t.searching+'</div><div class="grid">'+SKEL(6)+'</div>';
  try{
   const u=window.SHOP_API+"/search?q="+q+"&stores="+sel.map(s=>s.id).join(",");
   const resp=await fetch(u);
   await loadRate();
   let items=[];const miss=[];const pending=new Set(sel.map(s=>s.id));
   const key=i=>{const v=toDisp(i);return v.p+(v.s||0)};
   const applyF=()=>{let a=items;if(st.f.ship)a=a.filter(i=>i.shipping===0);if(st.f.rating)a=a.filter(i=>i.rating!=null&&i.rating>=4);return a.filter(i=>typeof i.price==="number")};
   const sortA=a=>sortItems(a,key);
   const sortName=()=>T().sorts[SORTIDS.indexOf(st.sort)];
   const render=done=>{
    if(!alive())return;
    const a=sortA(applyF());
    let h="";
    if(a.length)h+='<div class="lbl" style="margin:6px 2px">'+t.oneList+sortName()+'</div>';
    if(a.length)h+='<div class="grid">'+a.map(card).join("")+(done?miss.map(s=>linkTile(s,q)).join(""):pending.size?SKEL(2):"")+'</div>';
    else if(done)h+='<div class="empty sm">'+t.none+'</div>'+(miss.length?'<div class="grid">'+miss.map(s=>linkTile(s,q)).join("")+'</div>':'');
    else h+='<div class="empty sm">'+t.searching+'</div><div class="grid">'+SKEL(6)+'</div>';
    if(pending.size)h+='<div class="lbl" style="margin-top:10px">'+t.stillT+[...pending].map(id=>{const s=STORES.find(x=>x.id===id);return s?s.n:id}).join(", ")+'</div>';
    if(done&&st.cur==="ils"&&RATE&&a.some(i=>["$","£"].includes(i.currency||"$"))){let fxs=t.fxt+RATE.toFixed(3);if(GBPRATE&&a.some(i=>(i.currency||"$")==="£"))fxs+=t.fxg+GBPRATE.toFixed(3);h+='<div class="lbl" style="margin-top:10px">'+fxs+t.fxt2+RATEINFO+t.fxt3+'</div>'}
    if(done&&miss.length)h+='<div class="note" style="margin-top:10px">'+t.missT+miss.map(s=>s.n).join(", ")+t.missM+'</div>';
    out.innerHTML=h;
   };
   const reader=resp.body.getReader();const dec=new TextDecoder();let buf="";
   for(;;){
    const r=await reader.read();if(r.done)break;
    if(!alive()){try{reader.cancel()}catch(e){}return}
    buf+=dec.decode(r.value,{stream:true});
    let nl;
    while((nl=buf.indexOf("\n"))>=0){
     const line=buf.slice(0,nl);buf=buf.slice(nl+1);
     if(!line.trim())continue;
     let m;try{m=JSON.parse(line)}catch(e){continue}
     if(m.store){pending.delete(m.store);if(m.items&&m.items.length)items=items.concat(m.items);if(m.unavailable){const s=STORES.find(x=>x.id===m.store);if(s&&st.s[s.id])miss.push(s)}}
     render(false);
    }
   }
   if(!alive())return;
   render(true);
   delete out.dataset.busy;return;
  }catch(e){if(!alive())return}
 }
 if(!alive())return;
 out.innerHTML='<div class="note">'+t.noApi+'</div>'+sel.map(links(q)).join("");
 delete out.dataset.busy;
}
function renderAll(){
 const t=T();
 document.title="🛍️ "+t.title;document.documentElement.lang=st.lang;document.documentElement.dir=t.dir;
 $("Ltitle").textContent=t.title;$("Lgo").textContent=t.go;$("q").placeholder=t.ph;
 $("Lsort").textContent=t.sort;$("Lfilter").textContent=t.filter;$("Lstores").textContent=t.stores;$("Lhist").textContent=t.recent;
 if(!$("res").dataset.busy)$("res").innerHTML=heroHTML(t);
 renderSort();
 pills($("filters"),[["rating",t.filters[0]],["ship",t.filters[1]]],st.f);
 pills($("stores"),STORES.map(s=>[s.id,s.n]),st.s);
 renderHist();renderPanel();
}
$("res").addEventListener("click",e=>{const b=e.target.closest(".sug");if(!b)return;$("q").value=b.textContent;document.querySelector("header").classList.add("min");run()});
$("q").addEventListener("input",()=>{$("Lgo").classList.toggle("ready",!!$("q").value.trim())});
(()=>{const bg=document.createElement("div");bg.id="bgl";bg.setAttribute("aria-hidden","true");const pos=[[6,14],[74,9],[14,58],[84,52],[42,86],[58,32],[24,40],[68,74]];for(let k=0;k<pos.length;k++){const s=STORES[k%STORES.length];const sp=document.createElement("img");sp.className="bl";sp.alt="";sp.src=k===6?"logo.svg":(window.SHOP_LOGOS&&window.SHOP_LOGOS[s.id])||"bag.svg";sp.style.left=pos[k][0]+"%";sp.style.top=pos[k][1]+"%";sp.style.animationDuration=(17+k*2.4)+"s";sp.style.animationDelay=(-k*2.1)+"s";bg.appendChild(sp)}document.body.appendChild(bg)})();
$("f").onsubmit=e=>{e.preventDefault();$("q").blur();document.querySelector("header").classList.add("min");run()};
renderAll();
(()=>{const r=$("res"),h=document.querySelector("header");$("tog").onclick=e=>{e.stopPropagation();h.classList.toggle("min")};r.addEventListener("scroll",()=>{const y=r.scrollTop;if(y>90&&r.scrollHeight-r.clientHeight>420&&!h.classList.contains("min"))h.classList.add("min");},{passive:true})})();

if(/[?&]sftest/.test(location.search)){
 try{
  st.cur="ils";RATE=null;GBPRATE=null;USDGBP=null;
  const f=(price,currency)=>({store:"ali",title:"x",image:"",price,currency,shipping:null,rating:4,url:"#"});
  const k=i=>{const v=toDisp(i);return v.p+(v.s||0)};
  st.sort="asc";const t1=sortItems([f(100,"₪"),f(10,"$"),f(50,"₪")],k);
  st.sort="desc";const t2=sortItems([f(100,"₪"),f(10,"$"),f(50,"₪")],k);
  st.sort="best";const t3=sortItems([f(100,"₪"),f(10,"$"),f(50,"₪")],k);
  const ok=t1[0].price===50&&t1[1].price===100&&t1[2].currency==="$"
   &&t2[0].price===100&&t2[1].price===50&&t2[2].currency==="$"
   &&t3[2].currency==="$"&&t3.length===3;
  document.title="SFTEST:"+(ok?"PASS":"FAIL");
 }catch(e){document.title="SFTEST:ERR"}
}
