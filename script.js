/* ===== DISCLAIMER =====
   JS is organized by feature blocks: router, reaction, memory, aim, helpers.
   No external libs. Keep it readable & tweak-friendly.
========================================================= */

/* -------- mini router (nav + hash) -------- */
const views = document.querySelectorAll(".view");
const navBtns = document.querySelectorAll(".nav-btn");
function show(id){
  views.forEach(v=>v.classList.toggle("active", v.id===id));
  if(location.hash !== `#${id}`) history.pushState({}, "", `#${id}`);
}
navBtns.forEach(b=>b.addEventListener("click",()=>show(b.dataset.target)));
window.addEventListener("load", ()=>{
  const id = location.hash?.replace("#","") || "home";
  show(id);
});

/* -------- helper: toast/confetti (simple) -------- */
function toast(msg){
  const t = document.createElement("div");
  t.textContent = msg;
  t.style.cssText = `
    position:fixed; left:50%; top:16px; transform:translateX(-50%);
    background:#0f162f; color:#e8f7ff; border:1px solid #223058;
    padding:.6rem .9rem; border-radius:12px; z-index:9999; box-shadow:0 6px 22px #0008`;
  document.body.appendChild(t);
  setTimeout(()=>t.remove(), 1500);
}
function confetti(burst=24){
  for(let i=0;i<burst;i++){
    const c=document.createElement("div");
    c.style.cssText=`
      position:fixed; top:0; left:${Math.random()*100}vw;
      width:10px; height:10px; background:hsl(${Math.random()*360} 95% 60%);
      transform:translateY(-20px); border-radius:2px; z-index:9998;
      animation:fall ${2+Math.random()*2}s linear forwards`;
    document.body.appendChild(c);
    setTimeout(()=>c.remove(), 4500);
  }
}
const style = document.createElement("style");
style.textContent = `@keyframes fall{to{transform:translateY(100vh) rotate(720deg)}}`;
document.head.appendChild(style);

/* -------- Modal: How to -------- */
const howto = document.getElementById("howto");
document.getElementById("helpBtn").addEventListener("click",()=>howto.showModal());
document.getElementById("closeHowto").addEventListener("click",()=>howto.close());

/* ================= REACTION GAME ================= */
const reactBox = document.getElementById("reactBox");
const reactStart = document.getElementById("reactStart");
const reactLast = document.getElementById("reactLast");
const reactBest = document.getElementById("reactBest");

let reactState = "idle", startTime=0, timerId=null, bestTime=null;

reactStart.addEventListener("click", () => {
  if(timerId) clearTimeout(timerId);
  reactState = "waiting";
  reactBox.className = "react-box ready";
  reactBox.textContent = "Wait for GREEN…";
  const delay = 800 + Math.random()*1600;
  timerId = setTimeout(()=>{
    reactState = "go";
    startTime = performance.now();
    reactBox.className = "react-box go";
    reactBox.textContent = "CLICK!";
  }, delay);
});

reactBox.addEventListener("click", () => {
  if(reactState === "waiting"){
    toast("Too early! 💥");
    reactBox.className = "react-box";
    reactBox.textContent = "False start!";
    reactState = "idle";
    clearTimeout(timerId);
  } else if(reactState === "go"){
    const t = Math.round(performance.now() - startTime);
    reactLast.textContent = t;
    if(bestTime === null || t < bestTime){ bestTime = t; reactBest.textContent = t; confetti(16); }
    reactBox.className = "react-box";
    reactBox.textContent = `Nice! ${t} ms`;
    reactState = "idle";
  }
});

/* ================= MEMORY GAME ================= */
const memGrid = document.getElementById("memGrid");
const memNew = document.getElementById("memNew");
const memMoves = document.getElementById("memMoves");
const memTime = document.getElementById("memTime");
const memBest = document.getElementById("memBest");

const EMOJIS = ["🧠","🤖","⚙️","📊","🧮","🧪","📚","🛰️"];
let deck=[], first=null, lock=false, moves=0, t0=0, tick=null, bestRecord=null;

function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]] } return a; }
function newGame(){
  deck = shuffle([...EMOJIS, ...EMOJIS]);
  memGrid.innerHTML = "";
  moves=0; memMoves.textContent=0;
  if(tick) clearInterval(tick); memTime.textContent="0.0"; t0=performance.now();
  tick = setInterval(()=>{ memTime.textContent=((performance.now()-t0)/1000).toFixed(1)}, 100);
  first=null; lock=false;
  deck.forEach((emo,i)=>{
    const card = document.createElement("button");
    card.className = "card";
    card.setAttribute("aria-label","memory card");
    card.dataset.index = i;
    card.dataset.emoji = emo;
    card.innerHTML = `
      <div class="face front">★</div>
      <div class="face back">${emo}</div>`;
    card.addEventListener("click", onFlip);
    memGrid.appendChild(card);
  });
}
function onFlip(e){
  const card = e.currentTarget;
  if(lock || card.classList.contains("matched") || card.classList.contains("flip")) return;
  card.classList.add("flip");
  if(!first){ first = card; return; }
  moves++; memMoves.textContent=moves;
  if(card.dataset.emoji === first.dataset.emoji){
    // match
    setTimeout(()=>{ card.classList.add("matched"); first.classList.add("matched"); first=null; checkWin(); }, 150);
  } else {
    lock = true;
    setTimeout(()=>{ card.classList.remove("flip"); first.classList.remove("flip"); first=null; lock=false; }, 550);
  }
}
function checkWin(){
  const left = memGrid.querySelectorAll(".card:not(.matched)").length;
  if(left===0){
    clearInterval(tick);
    const timeTaken = parseFloat(memTime.textContent);
    const score = `${moves} moves • ${timeTaken}s`;
    if(!bestRecord || timeTaken < bestRecord.time || (timeTaken===bestRecord.time && moves<bestRecord.moves)){
      bestRecord = {time: timeTaken, moves};
      memBest.textContent = `${moves}/${timeTaken}s`;
      confetti(28);
    }
    toast(`GG! ${score}`);
  }
}
memNew.addEventListener("click", newGame);
window.addEventListener("load", newGame);

/* ================= AIM TRAINER ================= */
const arena = document.getElementById("aimArena");
const aimStart = document.getElementById("aimStart");
const aimScoreEl = document.getElementById("aimScore");
const aimTimeEl = document.getElementById("aimTime");
const aimBestEl = document.getElementById("aimBest");
let aimScore=0, aimBest=0, aimTime=30, aimTimer=null, spawnTimer=null, running=false;

function spawnTarget(){
  const t = document.createElement("div");
  const r = Math.random();
  t.className = "target " + (r<0.35 ? "t-l" : r<0.75 ? "t-m" : "t-s");
  const rect = arena.getBoundingClientRect();
  const w = t.classList.contains("t-l")?58:t.classList.contains("t-m")?40:26;
  const x = Math.random()*(rect.width - w);
  const y = Math.random()*(rect.height - w);
  t.style.left = x+"px"; t.style.top = y+"px";
  t.textContent = ""; // clean visual
  t.addEventListener("click",(e)=>{
    e.stopPropagation();
    let pts = t.classList.contains("t-s")?3:t.classList.contains("t-m")?2:1;
    aimScore += pts; aimScoreEl.textContent = aimScore;
    t.remove();
  });
  arena.appendChild(t);
  // auto-despawn
  setTimeout(()=>t.remove(), 1400);
}

function startAim(){
  if(running) return;
  running=true; aimScore=0; aimTime=30;
  aimScoreEl.textContent=aimScore; aimTimeEl.textContent=aimTime;
  spawnTimer = setInterval(spawnTarget, 450);
  aimTimer = setInterval(()=>{
    aimTime--; aimTimeEl.textContent = aimTime;
    if(aimTime<=0){ endAim(); }
  }, 1000);
}
function endAim(){
  running=false;
  clearInterval(spawnTimer); clearInterval(aimTimer);
  arena.querySelectorAll(".target").forEach(t=>t.remove());
  if(aimScore>aimBest){ aimBest=aimScore; aimBestEl.textContent=aimBest; confetti(24); }
  toast(`Score: ${aimScore}`);
}
aimStart.addEventListener("click", startAim);

/* -------- Smooth anchor buttons on hero -------- */
document.querySelectorAll('a[href^="#"]').forEach(a=>{
  a.addEventListener("click", (e)=>{
    const id = a.getAttribute("href").slice(1);
    const el = document.getElementById(id);
    if(el){ e.preventDefault(); show(id); window.scrollTo({top:0, behavior:"smooth"}); }
  });
});
