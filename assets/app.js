const STORE_KEY = "vlotvast_mvp_v1";

const defaultState = {
  settings: {
    pin: "1234",
    voicePref: "female",
    sessionRounds: 12, // NOT timed; just number of rounds
    numbersEnabled: { min: 0, max: 10 },
    lettersEnabled: { lowercase: true, uppercase: false },
    writingMode: { followPath: true, free: true },
    calmMode: true,
    requireGoodForSticker: true,
    stickerThreshold: 0.70
  },
  profiles: {
    activeId: "p1",
    list: [
      { id:"p1", name:"Kind 1" }
    ]
  },
  perProfile: {
    "p1": {
      stats: { numbers:{}, letters:{} },
      sessions: { completed:0, good:0 },
      rewards: { stickers:[], specials:[] }
    }
  }
};

const ANIMALS = [
  { id:"panda", name:"Panda", emo:"🐼" },
  { id:"fox", name:"Vos", emo:"🦊" },
  { id:"lion", name:"Leeuw", emo:"🦁" },
  { id:"turtle", name:"Schildpad", emo:"🐢" },
  { id:"whale", name:"Walvis", emo:"🐳" },
  { id:"frog", name:"Kikker", emo:"🐸" },
  { id:"cat", name:"Kat", emo:"🐱" },
  { id:"dog", name:"Hond", emo:"🐶" },
  { id:"penguin", name:"Pinguïn", emo:"🐧" },
  { id:"owl", name:"Uil", emo:"🦉" },
  { id:"bee", name:"Bij", emo:"🐝" },
  { id:"ladybug", name:"Lieveheersbeestje", emo:"🐞" },
  { id:"dino", name:"Dino", emo:"🦖" },
];

const SPECIALS = [
  { id:"unicorn", name:"Unicorn", emo:"🦄" },
  { id:"rare_dino", name:"Zeldzame dino", emo:"🦕" },
];

function structuredCloneSafe(o){ return JSON.parse(JSON.stringify(o)); }

function mergeDeep(target, source){
  for(const k of Object.keys(source||{})){
    if(source[k] && typeof source[k] === "object" && !Array.isArray(source[k])){
      target[k] = mergeDeep(target[k] || {}, source[k]);
    } else {
      target[k] = source[k];
    }
  }
  return target;
}

function loadState(){
  try{
    const raw = localStorage.getItem(STORE_KEY);
    if(!raw) return structuredCloneSafe(defaultState);
    const obj = JSON.parse(raw);
    return mergeDeep(structuredCloneSafe(defaultState), obj);
  }catch(e){
    return structuredCloneSafe(defaultState);
  }
}
function saveState(state){
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
}

function getActiveProfile(state){
  const id = state.profiles.activeId;
  if(!state.perProfile[id]){
    state.perProfile[id] = { stats:{numbers:{},letters:{}}, sessions:{completed:0,good:0}, rewards:{stickers:[],specials:[]} };
  }
  return state.perProfile[id];
}

function ensureStat(map, key){
  if(!map[key]) map[key] = { seen:0, correct:0, streak:0, wrote:0 };
  return map[key];
}

function clamp(n,a,b){ return Math.max(a, Math.min(b,n)); }
function choice(arr){ return arr[Math.floor(Math.random()*arr.length)]; }
function shuffle(arr){
  const a = arr.slice();
  for(let i=a.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1));
    [a[i],a[j]] = [a[j],a[i]];
  }
  return a;
}

function pickAdaptiveKey(keys, statsMap){
  const weights = keys.map(k=>{
    const s = ensureStat(statsMap, k);
    const acc = s.seen ? (s.correct / s.seen) : 0.0;
    const need = 1.2 - acc; // 0..1.2
    const streakPenalty = clamp(1.0 - (s.streak*0.15), 0.35, 1.0);
    const w = (0.25 + need) * streakPenalty;
    return clamp(w, 0.10, 2.5);
  });
  const total = weights.reduce((a,b)=>a+b,0);
  let r = Math.random()*total;
  for(let i=0;i<keys.length;i++){
    r -= weights[i];
    if(r<=0) return keys[i];
  }
  return keys[keys.length-1];
}

function setToast(el, kind, msg){
  el.classList.remove("good","bad","show");
  el.classList.add(kind === "good" ? "good" : "bad");
  el.textContent = msg;
  el.classList.add("show");
}

function speakNL(text, voicePref="female"){
  if(!("speechSynthesis" in window)) return;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "nl-NL";
  const voices = speechSynthesis.getVoices ? speechSynthesis.getVoices() : [];
  const nlVoices = voices.filter(v => (v.lang||"").toLowerCase().startsWith("nl"));
  let picked = null;
  if(nlVoices.length){
    if((voicePref||"").toLowerCase() === "female"){
      const femaleHints = ["female","vrouw","fem","ellen","anna","claire","saskia","xander","kiki","lotte"];
      picked = nlVoices.find(v => femaleHints.some(h => (v.name||"").toLowerCase().includes(h)));
    }
    picked = picked || nlVoices[0];
  }
  if(picked) utter.voice = picked;
  utter.rate = 0.95;
  utter.pitch = 1.05;
  utter.volume = 1.0;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utter);
}
if("speechSynthesis" in window){ window.speechSynthesis.onvoiceschanged = ()=>{}; }

function unlockSticker(profile){
  const owned = new Set(profile.rewards.stickers);
  const candidates = ANIMALS.filter(a => !owned.has(a.id));
  const pick = candidates.length ? choice(candidates) : choice(ANIMALS);
  if(!owned.has(pick.id)) profile.rewards.stickers.push(pick.id);
  return pick;
}

function maybeUnlockSpecial(profile){
  const owned = new Set(profile.rewards.specials);
  // simple rule: every 5 stickers -> unlock next special if available
  if(profile.rewards.stickers.length > 0 && profile.rewards.stickers.length % 5 === 0){
    const cand = SPECIALS.filter(s => !owned.has(s.id));
    if(cand.length){
      const pick = cand[0];
      profile.rewards.specials.push(pick.id);
      return pick;
    }
  }
  return null;
}

function byId(id){
  return ANIMALS.find(a=>a.id===id) || SPECIALS.find(s=>s.id===id);
}

function ensureServiceWorker(){
  if("serviceWorker" in navigator){
    navigator.serviceWorker.register("./sw.js").catch(()=>{});
  }
}
