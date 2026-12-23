const $ = s => document.querySelector(s);
const el = (tag, props={}) => Object.assign(document.createElement(tag), props);
const KEY = "gachabuild.v1";
const COLORS = {common:"#41e2a0",rare:"#5cb8ff",epic:"#c58bff",legendary:"#ffd23f"};
const WEIGHT = {common:60,rare:28,epic:9,legendary:3};
const TOTAL = TOPICS.length*3;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

const isEntry = e => e && Number.isInteger(e.t) && TOPICS[e.t] && Object.hasOwn(TYPES, e.k);
function load(){
  try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&Array.isArray(s.log))return{log:s.log.filter(isEntry),mute:!!s.mute}}catch{}
  return {log:[],mute:false};
}
let state = load();
const save = () => { try{localStorage.setItem(KEY,JSON.stringify(state))}catch{toast("Browser storage is unavailable")} };

let topic=null, type=null, busy=false, ctx=null, angle="reveal", len="standard", hook="curiosity", tab="Caption", script=[];
const used = (t,k) => state.log.some(e=>e.t===t&&e.k===k);
const open = () => TOPICS.filter(t=>Object.keys(TYPES).some(k=>!used(t.id,k)));

// ---------- sound ----------
let ac;
function beep(f,d=.06,delay=0){
  if(state.mute) return;
  try{
    ac ||= new AudioContext();
    const o=ac.createOscillator(),g=ac.createGain(),at=ac.currentTime+delay;
    o.type="square";o.frequency.value=f;g.gain.setValueAtTime(.05,at);g.gain.exponentialRampToValueAtTime(.001,at+d);
    o.connect(g).connect(ac.destination);o.start(at);o.stop(at+d);
  }catch{}
}

// ---------- capsule physics ----------
const cv=$("#balls"), cx=cv.getContext("2d");
const R=42, balls=Array.from({length:22},(_,i)=>({x:80+(i%6)*96,y:540-Math.floor(i/6)*90,vx:(Math.random()-.5)*4,vy:0,a:Math.random()*6,c:Object.values(COLORS)[i%4],e:TOPICS[(i*5)%36].emoji}));
function physics(){
  for(const b of balls){
    b.vy+=.6; if(busy){b.vx+=(Math.random()-.5)*5;if(Math.random()<.08)b.vy-=16}
    b.x+=b.vx;b.y+=b.vy;b.a+=b.vx/R;b.vx*=.985;b.vy*=.99;
    if(b.x<R){b.x=R;b.vx*=-.7} if(b.x>640-R){b.x=640-R;b.vx*=-.7}
    if(b.y>560-R){b.y=560-R;b.vy*=-.45} if(b.y<R+30){b.y=R+30;b.vy=Math.abs(b.vy)*.5}
  }
  for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){
    const a=balls[i],b=balls[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;
    if(d<R*2){
      const nx=dx/d,ny=dy/d,push=(R*2-d)/2,v=((b.vx-a.vx)*nx+(b.vy-a.vy)*ny)*.6;
      a.x-=nx*push;a.y-=ny*push;b.x+=nx*push;b.y+=ny*push;
      if(v<0){a.vx+=nx*v;a.vy+=ny*v;b.vx-=nx*v;b.vy-=ny*v}
    }
  }
}
function draw(){
  cx.clearRect(0,0,640,560);
  for(const b of balls){
    cx.save();cx.translate(b.x,b.y);cx.rotate(b.a);
    for(const [from,to,fill] of [[Math.PI,Math.PI*2,b.c],[0,Math.PI,"#fbf7ff"]]){cx.beginPath();cx.arc(0,0,R-2,from,to);cx.fillStyle=fill;cx.fill()}
    cx.beginPath();cx.arc(0,0,R-2,0,7);cx.lineWidth=4;cx.strokeStyle="#1b1535";cx.stroke();
    cx.font="34px sans-serif";cx.textAlign="center";cx.textBaseline="middle";cx.fillStyle="#000";cx.fillText(b.e,0,3);
    cx.restore();
  }
}
(function loop(){physics();draw();if(!calm)requestAnimationFrame(loop)})();
if(calm){for(let i=0;i<200;i++)physics();draw()}

// ---------- gacha ----------
function pick(){
  const pool=open(), tiers=Object.keys(WEIGHT).filter(r=>pool.some(t=>t.rarity===r));
  let n=Math.random()*tiers.reduce((a,r)=>a+WEIGHT[r],0);
  const tier=tiers.find(r=>(n-=WEIGHT[r])<0)||tiers.at(-1), l=pool.filter(t=>t.rarity===tier);
  return l[Math.random()*l.length|0];
}
const sleep = ms => new Promise(r=>setTimeout(r,ms));
let turns=0, pending=null;
async function roll(){
  if(busy) return;
  if(!open().length) return toast("All 108 builds claimed. Legend. 🏆");
  busy=true;$("#roll").disabled=true;
  $("#result").hidden=$("#studio").hidden=true;
  const win=pick();
  $("#knob").style.transform=`rotate(${++turns*900}deg)`;
  for(let i=0;i<22;i++){
    const t=TOPICS[Math.random()*36|0];
    $("#reel").textContent=`${t.emoji} ${t.name}`;
    beep(300+i*20,.04);await sleep(55+i*i*.55);
  }
  $("#reel").textContent="✨ ??? ✨";await sleep(500);
  pending=win;
  $("#reveal").style.setProperty("--c",COLORS[win.rarity]);
  $("#pRarity").textContent=win.rarity.toUpperCase();$("#pEmoji").textContent=win.emoji;$("#pName").textContent=win.name;
  $("#reveal").hidden=false;$("#claim").focus();
  [523,659,784,1047,1319].slice(0,win.rarity==="common"?3:5).forEach((f,i)=>beep(f,.2,i*.1));
  confetti(win.rarity==="legendary"?160:60);
}
function claim(){
  $("#reveal").hidden=true;busy=false;$("#roll").disabled=false;
  show(pending);$("#result").scrollIntoView({block:"start"});
}
function show(t){
  topic=t;type=null;
  $("#reel").textContent=`${t.emoji} ${t.name}`;
  $("#rarity").textContent=t.rarity;$("#rarity").style.setProperty("--c",COLORS[t.rarity]);
  $("#topic").textContent=`${t.emoji} ${t.name}`;
  $("#idea").hidden=$("#studio").hidden=true;$("#result").hidden=false;
  renderTypes();
}
function renderTypes(){
  $("#types").replaceChildren(...Object.entries(TYPES).map(([k,v])=>{
    const b=el("button",{className:"type",disabled:used(topic.id,k),onclick:()=>choose(k)});
    b.setAttribute("role","radio");b.setAttribute("aria-checked",type===k);
    b.append(`${v.icon} ${v.label}`,el("small",{textContent:b.disabled?"already claimed":topic[k].title}));
    return b;
  }));
}
// entry = index in the log when reopening, otherwise the next day
function choose(k,entry){
  type=k;beep(880,.08);renderTypes();
  const i=topic[k], idx=entry??state.log.length, n=idx+1, before=state.log[idx-1];
  ctx={n,i,k,tp:topic,type:TYPES[k].label.toLowerCase(),prev:before?TOPICS[before.t][before.k].title:""};
  const a=$("#idea");
  a.innerHTML=`<h3>${i.title}</h3><p>${i.problem}</p><ul>${i.features.map(f=>`<li>${f}</li>`).join("")}</ul>
    <p class="twist"><b>Wild twist:</b> ${i.twist}.</p><p class="twist"><b>Money shot:</b> ${i.shot}.</p>
    <div class="stack">${TYPES[k].stack.map(s=>`<span>${s}</span>`).join("")}</div><button class="btn" id="take"></button>`;
  a.hidden=false;
  const b=$("#take"), taken=entry!==undefined;
  b.textContent=taken?`Day ${n} ✔`:`Lock in as Day ${n}`;b.disabled=taken;b.onclick=take;
  renderStudio();
}
function take(){
  if(used(topic.id,type)) return;
  state.log.push({t:topic.id,k:type,d:new Date().toISOString(),done:false,url:""});
  save();renderTypes();renderAll();
  const b=$("#take");b.disabled=true;b.textContent=`Day ${state.log.length} ✔`;
  confetti(50);toast(`Day ${state.log.length} locked. Go build.`);
}

// ---------- script studio ----------
function pills(box,items,current,set){
  $(box).replaceChildren(...Object.entries(items).map(([k,label])=>{
    const b=el("button",{className:"pill",textContent:label,onclick:()=>{set(k);renderStudio()}});
    b.setAttribute("aria-pressed",k===current);return b;
  }));
}
const clock = s => { const t=Math.round(s); return `${t/60|0}:${String(t%60).padStart(2,"0")}` };
function renderStudio(){
  pills("#angles",Object.fromEntries(Object.entries(ANGLES).map(([k,v])=>[k,v.label])),angle,k=>{angle=k;hook=ANGLES[k].hook});
  pills("#lengths",LENGTHS,len,k=>len=k);
  $("#hook").replaceChildren(...Object.entries(HOOKS).map(([k,[label,f]])=>new Option(`${label}: ${f(ctx)}`,k,false,k===hook)));
  script=beats(ctx,angle,len,hook);
  const words=script.reduce((a,b)=>a+b.vo.split(/\s+/).length,0);
  $("#meta").textContent=`${words} spoken words · about ${Math.round(script.at(-1).to)} seconds · end on your opening frame so the video loops`;
  $("#beats").replaceChildren(...script.map(b=>{
    const li=el("li"), t=el("time",{textContent:`${clock(b.from)}–${clock(b.to)}`}), body=el("div");
    t.append(el("b",{textContent:b.label}));
    body.append(el("p",{textContent:b.vo}),el("small",{textContent:`🎬 ${b.shot}`}),el("small",{textContent:`🔤 ${b.text}`}));
    li.append(t,body);return li;
  }));
  const ex=extras(ctx);
  pills("#tabs",Object.fromEntries(Object.keys(ex).map(k=>[k,k])),tab,k=>tab=k);
  $("#extra").textContent=ex[tab];
  $("#studio").hidden=false;
}
const plain = () => script.map(b=>`[${clock(b.from)}-${clock(b.to)}] ${b.label}\nSAY: ${b.vo}\nSHOT: ${b.shot}\nTEXT: ${b.text}`).join("\n\n");
async function copy(text){try{await navigator.clipboard.writeText(text);toast("Copied")}catch{toast("Could not copy. Select the text instead.")}}

// ---------- teleprompter ----------
let raf=0, last=0, pos=0;
function stop(){cancelAnimationFrame(raf);raf=0;$("#tPlay").textContent="▶ Play"}
function tick(now){
  const box=$("#tText");pos+=(now-last)/1000*$("#tSpeed").value;last=now;box.scrollTop=pos;
  if(pos>=box.scrollHeight-box.clientHeight) return stop();
  raf=requestAnimationFrame(tick);
}
function playPause(){
  if(raf) return stop();
  pos=$("#tText").scrollTop;last=performance.now();$("#tPlay").textContent="⏸ Pause";raf=requestAnimationFrame(tick);
}
function openTele(){
  $("#tText").replaceChildren(...script.map(b=>el("p",{textContent:b.vo})));
  $("#tele").hidden=false;$("#tText").scrollTop=0;document.body.style.overflow="hidden";$("#tPlay").focus();
}
function closeTele(){stop();$("#tele").hidden=true;document.body.style.overflow=""}

// ---------- 9:16 cover, kept inside the safe zone ----------
function wrap(x,text,y,max,lh){
  let line="";
  for(const w of text.split(" ")){
    if(x.measureText(line+w).width>max&&line){x.fillText(line.trim(),540,y);y+=lh;line=""}
    line+=w+" ";
  }
  x.fillText(line.trim(),540,y);return y+lh;
}
async function card(){
  const {n,i,tp,type}=ctx;
  await document.fonts.ready;
  const c=el("canvas",{width:1080,height:1920}), x=c.getContext("2d");
  const font=(s,w=800)=>x.font=`${w} ${s}px 'Bricolage Grotesque', sans-serif`;
  x.fillStyle="#120f2b";x.fillRect(0,0,1080,1920);
  x.save();x.translate(540,720);x.globalAlpha=.16;x.fillStyle=COLORS[tp.rarity];
  for(let a=0;a<18;a++){x.rotate(Math.PI/9);x.beginPath();x.moveTo(0,0);x.lineTo(1600,-130);x.lineTo(1600,130);x.fill()}
  x.restore();x.textAlign="center";
  x.fillStyle="#ffd23f";font(190);x.fillText(`DAY ${n}`,540,420,900);
  x.fillStyle=COLORS[tp.rarity];font(40);x.fillText(`${tp.rarity.toUpperCase()} PULL`,540,500);
  font(260);x.fillStyle="#fff";x.fillText(tp.emoji,540,830);
  font(110);let y=wrap(x,i.title,1020,860,118);
  x.fillStyle="#b7b0dd";font(46,500);y=wrap(x,`A ${type} for ${tp.audience}`,y+10,820,60);
  x.fillStyle="#fbf7ff";font(40,500);i.features.forEach((f,j)=>x.fillText(`✓ ${f}`,540,y+50+j*62,820));
  el("a",{download:`day-${n}-cover.png`,href:c.toDataURL("image/png")}).click();
  toast("Cover downloaded");
}

// ---------- log, stats, collection ----------
function streak(){
  const day=d=>new Date(d).toDateString();
  const days=new Set(state.log.filter(e=>/^\d{4}-/.test(e.d)).map(e=>day(e.d)));
  const d=new Date();let n=0;
  if(!days.has(d.toDateString())) d.setDate(d.getDate()-1);
  while(days.has(d.toDateString())){n++;d.setDate(d.getDate()-1)}
  return n;
}
function renderAll(){
  $("#dayNum").textContent=state.log.length+1;
  $("#pool").textContent=TOTAL-state.log.length;
  $("#sShipped").textContent=state.log.filter(e=>e.done).length;
  $("#sStreak").textContent=streak();
  $("#grid").replaceChildren(...TOPICS.map(t=>{
    const got=Object.keys(TYPES).filter(k=>used(t.id,k)).length;
    const c=el("div",{className:"cell"+(got?" got":"")});c.style.setProperty("--c",COLORS[t.rarity]);
    c.append(el("span",{textContent:t.emoji}),t.name,el("i",{textContent:"●".repeat(got)+"○".repeat(3-got)}));
    return c;
  }));
  if(!state.log.length) return $("#log").replaceChildren(el("li",{textContent:"Nothing yet. Spin the machine and lock in Day 1."}));
  $("#log").replaceChildren(...state.log.map((e,idx)=>{
    const tp=TOPICS[e.t], li=el("li",{className:e.done?"done":""}), info=el("div"), acts=el("div",{className:"acts"});
    info.append(el("strong",{textContent:tp[e.k].title}),el("br"),el("small",{textContent:`${tp.emoji} ${tp.name} · ${TYPES[e.k].label}`}));
    acts.append(
      el("button",{className:"chip",textContent:"Script",onclick:()=>{if(busy)return;show(tp);choose(e.k,idx);$("#studio").scrollIntoView()}}),
      el("button",{className:"chip",textContent:e.done?"✔ Shipped":"Mark shipped",onclick:()=>{e.done=!e.done;save();renderAll();if(e.done)confetti(40)}}));
    const inp=el("input",{type:"url",placeholder:"Paste your demo or video link",value:e.url||""});
    inp.setAttribute("aria-label",`Link for day ${idx+1}`);inp.onchange=()=>{e.url=inp.value;save()};
    li.append(el("span",{className:"n",textContent:`D${idx+1}`}),info,acts,inp);
    return li;
  }).reverse());
}

// ---------- util ----------
let tt;
function toast(m){const e=$("#toast");e.textContent=m;e.classList.add("on");clearTimeout(tt);tt=setTimeout(()=>e.classList.remove("on"),2400)}
function confetti(n){
  if(calm) return;
  const cols=["#ff4f8b","#41e2d0","#ffd23f","#c58bff"];
  for(let i=0;i<n;i++){
    const p=el("i",{className:"confetti"});
    p.style.cssText=`left:${Math.random()*100}vw;background:${cols[i%4]};animation-duration:${1.6+Math.random()*1.8}s;animation-delay:${Math.random()*.4}s`;
    document.body.append(p);setTimeout(()=>p.remove(),4000);
  }
}
const soundUI=()=>{$("#sound").textContent=state.mute?"🔇 Muted":"🔊 Sound";$("#sound").setAttribute("aria-pressed",!state.mute)};
const hideResult=()=>{$("#result").hidden=$("#studio").hidden=true};

$("#roll").onclick=roll;
$("#claim").onclick=claim;
$("#coin").onclick=()=>{const ks=Object.keys(TYPES).filter(k=>!used(topic.id,k));ks.length?choose(ks[Math.random()*ks.length|0]):toast("This capsule is complete")};
$("#hook").onchange=e=>{hook=e.target.value;renderStudio()};
$("#sound").onclick=()=>{state.mute=!state.mute;save();soundUI()};
$("#rec").onclick=e=>{e.target.setAttribute("aria-pressed",document.body.classList.toggle("recording"))};
$("#copyScript").onclick=()=>copy(plain());
$("#copyExtra").onclick=()=>copy($("#extra").textContent);
$("#card").onclick=card;
$("#prompter").onclick=openTele;$("#tPlay").onclick=playPause;$("#tClose").onclick=closeTele;
$("#export").onclick=()=>{
  const a=el("a",{href:URL.createObjectURL(new Blob([JSON.stringify(state)],{type:"application/json"})),download:"gachabuild-backup.json"});
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$("#import").onchange=async e=>{
  try{
    const s=JSON.parse(await e.target.files[0].text());
    if(!Array.isArray(s.log)||!s.log.every(isEntry)) throw 0;
    if(state.log.length&&!confirm("Replace your current log with this file?")) return;
    state={log:s.log,mute:!!s.mute};save();hideResult();renderAll();soundUI();toast("Log restored");
  }catch{toast("That backup file is not valid")}
  finally{e.target.value=""}
};
$("#reset").onclick=()=>{if(confirm("Delete the whole log and go back to Day 1?")){state.log=[];save();hideResult();renderAll()}};
addEventListener("keydown",e=>{
  if(!$("#tele").hidden){
    if(e.key==="Escape") closeTele();
    else if(e.code==="Space"){e.preventDefault();playPause()}
    return;
  }
  if(!$("#reveal").hidden){if(e.key==="Escape")claim();return}
  if(e.code==="Space"&&!e.target.closest("button,input,select,label,a")){e.preventDefault();roll()}
});
soundUI();renderAll();
