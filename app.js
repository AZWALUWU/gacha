const $ = s => document.querySelector(s);
const KEY = "gachabuild.v1";
const COLORS = {common:"#2ec995",rare:"#6fb4ff",epic:"#c79bff",legendary:"#ffc928"};
const WEIGHT = {common:60,rare:28,epic:9,legendary:3};
const TOTAL = TOPICS.length * 3;

const isEntry = e => e && Number.isInteger(e.t) && TOPICS[e.t] && Object.hasOwn(TYPES, e.k);
function load(){
  try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&Array.isArray(s.log))return{log:s.log.filter(isEntry),mute:!!s.mute}}catch{}
  return {log:[],mute:false};
}
let state = load();
const save = () => { try{localStorage.setItem(KEY,JSON.stringify(state))}catch{toast("Penyimpanan browser tidak tersedia")} };

let topic=null, type=null, tab="script", busy=false;
const used = (t,k) => state.log.some(e=>e.t===t&&e.k===k);
const open = () => TOPICS.filter(t=>Object.keys(TYPES).some(k=>!used(t.id,k)));

// ---------- suara ----------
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

// ---------- mesin ----------
function fillGlobe(){
  const g=$("#globe"),cols=Object.values(COLORS),spots=[[12,190],[70,196],[128,188],[188,197],[248,190],[40,148],[100,152],[162,142],[222,150],[72,104],[140,96],[208,108],[276,160],[118,48]];
  spots.forEach(([x,y],i)=>{
    const s=document.createElement("span");
    s.textContent=TOPICS[(i*5)%TOPICS.length].emoji;
    s.style.cssText=`left:${x/340*100}%;top:${y}px;--c:${cols[i%4]};--dx:${(i%2?1:-1)*(8+i%5*3)}px;--dy:${-10-i%4*9}px;--r:${(i%2?1:-1)*40}deg;animation-delay:-${i*47}ms`;
    g.append(s);
  });
}
function pick(){
  const pool=open();
  const tiers=Object.keys(WEIGHT).filter(r=>pool.some(t=>t.rarity===r));
  let n=Math.random()*tiers.reduce((a,r)=>a+WEIGHT[r],0);
  const tier=tiers.find(r=>(n-=WEIGHT[r])<0) || tiers.at(-1);
  const list=pool.filter(t=>t.rarity===tier);
  return list[Math.random()*list.length|0];
}
const sleep = ms => new Promise(r=>setTimeout(r,ms));
async function roll(){
  if(busy) return;
  if(!open().length) return toast("108 ide sudah habis. Kamu legenda! 🏆");
  busy=true;$("#roll").disabled=true;
  $("#result").hidden=true;$("#kit").hidden=true;$("#capsule").hidden=true;
  const win=pick();
  $(".machine").classList.add("shaking");
  for(let i=0;i<22;i++){
    const t=TOPICS[Math.random()*TOPICS.length|0];
    $("#reel").textContent=`${t.emoji} ${t.name}`;
    beep(300+i*18,.04);
    await sleep(55+i*i*.55);
  }
  $(".machine").classList.remove("shaking");
  $("#reel").textContent="✨ ??? ✨";
  const c=$("#capsule");c.style.setProperty("--c",COLORS[win.rarity]);c.className="capsule";c.hidden=false;
  await sleep(800);c.classList.add("open");
  [523,659,784,1047].forEach((f,i)=>beep(f,.18,i*.09));
  await sleep(420);c.hidden=true;
  confetti(win.rarity==="legendary"?140:60);
  show(win);
  busy=false;$("#roll").disabled=false;
}
function show(t){
  topic=t;type=null;
  $("#reel").textContent=`${t.emoji} ${t.name}`;
  $("#rarity").textContent=t.rarity;$("#rarity").style.setProperty("--c",COLORS[t.rarity]);
  $("#topic").textContent=`${t.emoji} ${t.name}`;
  $("#idea").hidden=true;$("#kit").hidden=true;$("#result").hidden=false;
  renderTypes();
  $("#result").scrollIntoView({behavior:"smooth",block:"nearest"});
}
function renderTypes(){
  $("#types").replaceChildren(...Object.entries(TYPES).map(([k,v])=>{
    const b=document.createElement("button");
    b.className="type";b.setAttribute("role","radio");b.setAttribute("aria-checked",type===k);
    b.disabled=used(topic.id,k);
    b.innerHTML=`${v.icon} ${v.label}<small>${b.disabled?"sudah diambil":topic[k].title}</small>`;
    b.onclick=()=>choose(k);
    return b;
  }));
}
function choose(k){
  type=k;beep(880,.08);renderTypes();
  const i=topic[k],v=TYPES[k],n=state.log.length+1;
  const a=$("#idea");
  a.innerHTML=`<h3>${i.title}</h3><p><b>Masalah:</b> ${i.problem}.</p>
  <ul>${i.features.map(f=>`<li>${f}</li>`).join("")}</ul>
  <div class="stack">${v.stack.map(s=>`<span>${s}</span>`).join("")}</div>
  <button class="btn" id="take">Kunci sebagai Day ${n}</button>`;
  a.hidden=false;
  $("#take").onclick=take;
  renderKit(n,topic.id,k);
}
function take(){
  if(used(topic.id,type)) return;
  state.log.push({t:topic.id,k:type,d:new Date().toLocaleDateString("id-ID"),done:false,url:""});
  save();renderTypes();renderLog();
  const b=$("#take");b.disabled=true;b.textContent="Terkunci ✔";
  confetti(50);toast(`Day ${state.log.length} terkunci. Gas build!`);
}

// ---------- paket konten ----------
let current;
function content(n,t,k){
  const tp=TOPICS[t],i=tp[k],v=TYPES[k].label;
  const tag=tp.name.replace(/[^a-z0-9]/gi,"").toLowerCase();
  return {
    script:`[0-3 dtk] HOOK\n"Day ${n}: gacha nyuruh aku bikin ${v} soal ${tp.name}."\n\n[3-10 dtk] MASALAH\n"${i.problem}. Kamu pernah ngalamin?"\n\n[10-20 dtk] GACHA\n(tampilkan rekaman putaran mesin)\n"Keluarlah: ${i.title}!"\n\n[20-45 dtk] BUILD + DEMO\n1. ${i.features[0]}\n2. ${i.features[1]}\n3. ${i.features[2]}\n\n[45-60 dtk] CTA\n"Fitur apa yang harus aku tambah? Komen, besok Day ${n+1}."`,
    caption:`Day ${n} — ${i.title} 🎰\n\n${i.problem}, jadi aku bikin ${v} buat beresin itu.\n\n✅ ${i.features.join("\n✅ ")}\n\nMau coba? Komen "${i.title.split(" ")[0].toUpperCase()}".\n\n#Day${n} #BuildInPublic #GachaBuild #${tag} #ngoding #developerindonesia`,
    plan:`Target: selesai 1 hari\n\n[ ] 30 mnt  — sketsa 1 layar utama\n[ ] 2 jam   — ${i.features[0]}\n[ ] 1 jam   — ${i.features[1]}\n[ ] 1 jam   — ${i.features[2]}\n[ ] 30 mnt  — deploy (${TYPES[k].stack.at(-1)})\n[ ] 45 mnt  — rekam, edit, posting\n\nAturan: kalau mentok, potong fitur ke-3.`
  };
}
function renderKit(n,t,k){
  current={n,t,k};
  const c=content(n,t,k),names={script:"Naskah video",caption:"Caption",plan:"Rencana build"};
  $("#tabs").replaceChildren(...Object.entries(names).map(([key,label])=>{
    const b=document.createElement("button");
    b.className="tab";b.textContent=label;b.setAttribute("aria-selected",tab===key);
    b.onclick=()=>{tab=key;renderKit(n,t,k)};
    return b;
  }));
  $("#script").textContent=c[tab];
  $("#kit").hidden=false;
}
function wrap(x,text,y,max,lh){
  let line="";
  for(const w of text.split(" ")){
    if(x.measureText(line+w).width>max&&line){x.fillText(line.trim(),540,y);y+=lh;line=""}
    line+=w+" ";
  }
  x.fillText(line.trim(),540,y);return y+lh;
}
async function card(){
  const {n,t,k}=current,tp=TOPICS[t],i=tp[k];
  await document.fonts.ready;
  const c=document.createElement("canvas");c.width=1080;c.height=1920;
  const x=c.getContext("2d");
  const font=(s,w=800)=>x.font=`${w} ${s}px 'Bricolage Grotesque', sans-serif`;
  x.fillStyle="#fff3d6";x.fillRect(0,0,1080,1920);
  x.fillStyle=COLORS[tp.rarity];x.fillRect(0,0,1080,560);
  x.textAlign="center";x.fillStyle="#1d1a39";
  font(220);x.fillText(`DAY ${n}`,540,330,980);
  font(44);x.fillText(tp.rarity.toUpperCase(),540,440);
  font(180);x.fillText(tp.emoji,540,760);
  font(54,500);x.fillText(`${tp.name} · ${TYPES[k].label}`,540,880,980);
  font(100);let y=wrap(x,i.title,1030,940,110);
  font(46,500);y=wrap(x,i.problem,y+20,900,62);
  font(44);i.features.forEach((f,j)=>x.fillText(`✅ ${f}`,540,y+70+j*76,940));
  font(40,500);x.fillText("GachaBuild · satu gacha, satu karya",540,1840);
  const a=document.createElement("a");a.download=`day-${n}-gachabuild.png`;a.href=c.toDataURL("image/png");a.click();
  toast("Kartu diunduh");
}

// ---------- jurnal ----------
function renderLog(){
  const done=state.log.filter(e=>e.done).length;
  $("#dayNum").textContent=state.log.length+1;
  $("#pool").textContent=`${TOTAL-state.log.length} ide tersisa`;
  $("#stats").textContent=`${done} selesai · ${state.log.length} diambil · ${TOTAL} total`;
  $("#progress").style.width=`${done/TOTAL*100}%`;
  if(!state.log.length){$("#log").innerHTML=`<li><span></span><span>Belum ada karya. Putar gacha dan kunci Day 1.</span></li>`;return}
  $("#log").replaceChildren(...state.log.map((e,idx)=>{
    const tp=TOPICS[e.t],li=document.createElement("li");
    li.className=e.done?"done":"";
    li.innerHTML=`<span class="n">D${idx+1}</span><div><strong></strong><br><small></small></div>
      <div class="acts"><button class="chip" data-a="open">Buka</button><button class="chip" data-a="done">${e.done?"✔ Selesai":"Tandai selesai"}</button></div>
      <input type="url" placeholder="Tempel link demo / video" aria-label="Link Day ${idx+1}">`;
    li.querySelector("strong").textContent=tp[e.k].title;
    li.querySelector("small").textContent=`${tp.emoji} ${tp.name} · ${TYPES[e.k].label} · ${e.d||""}`;
    const inp=li.querySelector("input");inp.value=e.url||"";inp.onchange=()=>{e.url=inp.value;save()};
    li.querySelector("[data-a=done]").onclick=()=>{e.done=!e.done;save();renderLog();if(e.done)confetti(40)};
    li.querySelector("[data-a=open]").onclick=()=>{
      if(busy) return;
      show(tp);choose(e.k);renderKit(idx+1,e.t,e.k);
      const b=$("#take");b.disabled=true;b.textContent=`Day ${idx+1} ✔`;
    };
    return li;
  }).reverse());
}

// ---------- util ----------
let tt;
function toast(m){const e=$("#toast");e.textContent=m;e.classList.add("on");clearTimeout(tt);tt=setTimeout(()=>e.classList.remove("on"),2400)}
function confetti(n){
  if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cols=["#ff4d3d","#2f4bff","#ffc928","#2ec995"];
  for(let i=0;i<n;i++){
    const p=document.createElement("i");p.className="confetti";
    p.style.cssText=`left:${Math.random()*100}vw;background:${cols[i%4]};animation-duration:${1.6+Math.random()*1.8}s;animation-delay:${Math.random()*.4}s`;
    document.body.append(p);setTimeout(()=>p.remove(),4000);
  }
}
const soundUI=()=>{$("#sound").textContent=state.mute?"🔇 Senyap":"🔊 Suara";$("#sound").setAttribute("aria-pressed",!state.mute)};

$("#roll").onclick=roll;
$("#coin").onclick=()=>{const ks=Object.keys(TYPES).filter(k=>!used(topic.id,k));ks.length?choose(ks[Math.random()*ks.length|0]):toast("Topik ini sudah tuntas")};
$("#sound").onclick=()=>{state.mute=!state.mute;save();soundUI()};
$("#rec").onclick=e=>{const on=document.body.classList.toggle("recording");e.target.setAttribute("aria-pressed",on)};
$("#copy").onclick=async()=>{try{await navigator.clipboard.writeText($("#script").textContent);toast("Tersalin")}catch{toast("Gagal menyalin, blok teksnya manual")}};
$("#card").onclick=card;
$("#export").onclick=()=>{
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:"application/json"}));
  a.download="gachabuild-backup.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$("#import").onchange=async e=>{
  try{
    const s=JSON.parse(await e.target.files[0].text());
    if(!Array.isArray(s.log)||!s.log.every(isEntry)) throw 0;
    if(state.log.length&&!confirm("Ganti catatan sekarang dengan isi file?")) return;
    state={log:s.log,mute:!!s.mute};save();renderLog();soundUI();toast("Catatan dipulihkan");
  }catch{toast("File cadangan tidak valid")}
  finally{e.target.value=""}
};
$("#reset").onclick=()=>{if(confirm("Hapus semua catatan dan kembali ke Day 1?")){state.log=[];save();renderLog();$("#result").hidden=$("#kit").hidden=true}};
addEventListener("keydown",e=>{if(e.code==="Space"&&!e.target.closest("button,input,label,a")){e.preventDefault();roll()}});

fillGlobe();soundUI();renderLog();
