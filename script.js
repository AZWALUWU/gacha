// Script engine. Every beat: [label, camera shot, voiceover, on-screen text]
const low = s => /^[A-Z][A-Z0-9]/.test(s) ? s : s[0].toLowerCase()+s.slice(1);
const list = f => `${low(f[0])}, ${low(f[1])}, and ${low(f[2])}`;

const HOOKS = {
  curiosity:["Curiosity loop", c=>`A gacha machine decides what I code, and today it did something weird.`],
  result:["Result first", c=>`This is ${c.i.title}. This morning it didn't exist.`],
  problem:["Name the pain", c=>c.i.problem],
  contrarian:["Contrarian", c=>`Stop waiting for a good app idea. I let a machine pick mine.`],
  question:["Direct question", c=>`Why is there still no simple fix for this?`],
  stakes:["Stakes", c=>`If I skip one day, this whole challenge is over. So here's Day ${c.n}.`],
  callout:["Audience call-out", c=>`This one is for ${c.tp.audience}. Don't scroll yet.`],
  promise:["Concrete promise", c=>`Three features, one day, one ${c.type}. Watch.`],
  twist:["Weird detail", c=>`I added one feature to this app that nobody asked for.`],
  callback:["Series callback", c=>c.prev?`Yesterday I built ${c.prev}. The machine just raised the difficulty.`:`Day 1. One machine, 108 ideas, no skipping.`]
};
const ANGLES = {
  reveal:{label:"Gacha reveal",hook:"curiosity"},
  problem:{label:"Problem first",hook:"problem"},
  coldopen:{label:"Cold open demo",hook:"result"},
  struggle:{label:"Build struggle",hook:"stakes"},
  vote:{label:"Audience decides",hook:"callout"}
};
const LENGTHS = {quick:"Quick ~20s", standard:"Standard ~35s", story:"Story ~50s"};

function beats(c, angle, len, hook){
  const {n,i,tp,type,prev}=c;
  const B = {
    hook:["HOOK", angle==="coldopen"?`Start mid-action: ${low(i.shot)}`:"Face close to camera. Move in the very first frame.", HOOKS[hook][1](c), `DAY ${n} · ${i.title}`],
    series:["SERIES", "Series badge on screen, same spot every day", prev?`Day ${n} of building whatever my gacha machine picks.`:`I'm starting a challenge: a gacha machine picks what I build, every day.`, `Day ${n}/108`],
    gacha:["THE SPIN", "Screen record the machine. Keep the sound.", `It landed on ${tp.name}. A ${tp.rarity} pull.`, `${tp.emoji} ${tp.rarity.toUpperCase()}`],
    problem:["PROBLEM", "Show the old, annoying way of doing it", i.problem, "The problem"],
    reveal:["REVEAL", "First look at the finished screen", `It's called ${i.title}: a ${type} for ${tp.audience}.`, i.title],
    features:["FEATURES", "One quick cut per feature", `It does three things: ${list(i.features)}.`, i.features.join(" · ")],
    demo:["MONEY SHOT", i.shot, `Now watch this.`, "Wait for it…"],
    twist:["TWIST", "Zoom in. Let the sound breathe.", `And the part nobody asked for: ${low(i.twist)}.`, "Secret feature"],
    struggle:["REAL TALK", "Show your error screen, or your tired face", `It wasn't smooth. [Say the bug or choice that actually slowed you down, and how you got past it.]`, "What went wrong"],
    vote:["YOUR CALL", "Point at three on-screen options", `Should version two get ${low(i.features[1])}, something new, or go in the trash? You decide.`, "A · B · C"],
    cta:["LOOP + CTA", "End on the same framing as your first frame", `Comment what I should add next. Tomorrow, the machine spins again.`, `Day ${n+1} → ?`]
  };
  const flow = {
    reveal:{quick:"hook series gacha reveal demo cta",standard:"hook series gacha problem reveal features demo cta",story:"hook series gacha problem reveal features struggle demo twist cta"},
    problem:{quick:"hook series reveal demo cta",standard:"hook series gacha reveal features demo twist cta",story:"hook series problem gacha reveal features struggle demo twist cta"},
    coldopen:{quick:"hook reveal series demo cta",standard:"hook reveal series problem features demo cta",story:"hook reveal series gacha problem features struggle demo twist cta"},
    struggle:{quick:"hook gacha reveal struggle cta",standard:"hook series gacha reveal struggle demo cta",story:"hook series gacha problem reveal struggle features demo twist cta"},
    vote:{quick:"hook series reveal demo vote",standard:"hook series gacha reveal features demo vote",story:"hook series gacha problem reveal features struggle demo twist vote"}
  };
  let keys = flow[angle][len].split(" ");
  if(hook==="problem") keys=keys.filter(k=>k!=="problem");
  let at=0;
  return keys.map(k=>{
    const [label,shot,vo,text]=B[k];
    const sec=Math.max(k==="demo"?5:2, vo.split(/\s+/).length/2.6);
    const from=at; at+=sec;
    return {label,shot,vo,text,from,to:at};
  });
}

function extras(c){
  const {n,i,tp,type}=c, tag=tp.name.replace(/[^a-z0-9]/gi,"").toLowerCase();
  const word=i.title.split(/[\s-]+/)[0].toUpperCase();
  return {
    "Caption":`Day ${n}: ${i.title} ${tp.emoji}\n\n${i.problem}\nSo the gacha made me build a ${type} for it.\n\n→ ${i.features.join("\n→ ")}\n\nComment "${word}" if you want to try it.\n\n#buildinpublic #${tag} #coding`,
    "Titles":`1. I let a gacha machine choose my app. Day ${n}\n2. Day ${n}: building ${i.title} in one day\n3. ${tp.name} has a problem, so I built this\n\nCover text: DAY ${n} / ${i.title.toUpperCase()}`,
    "Pinned comment":`New here? A machine picks what I build each day.\nDay 1 is on my profile.\nToday's vote: what should ${i.title} do next?\n(Add your demo link here.)`,
    "Build plan":`[ ] 30 min  sketch one main screen\n[ ] 2 h     ${i.features[0]}\n[ ] 1 h     ${i.features[1]}\n[ ] 1 h     ${i.features[2]}\n[ ] 45 min  twist: ${i.twist}\n[ ] 30 min  ship (${TYPES[c.k].stack.at(-1)})\n[ ] 45 min  film, edit, post\n\nRecord your screen the whole time: the bugs are footage.\nStuck? Cut the twist first, then feature 3.`
  };
}
