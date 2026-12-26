/* A conceptual example for the opening comparison. This is separate from the
   research models. Thirty windows, a local confidence bound and a 70% vote. */
(function () {
  "use strict";
  const root = document.querySelector(".conversation");
  if (!root) return;
  const A = window.Art, D = window.Draw, $ = key => root.querySelector(key);
  const c = $("[data-windows]"), slider = $("#open"), ballot = $("[data-vote]");
  const count = 30, cols = 6, rows = 5, need = 21;
  const against = A.hex("#b6abc9"), favor = A.hex("#78a6d3");
  const distance = (i,j) => Math.hypot((i%cols)-(j%cols),Math.floor(i/cols)-Math.floor(j/cols));
  const neighbors = Array.from({length:count}, (_,i) =>
    Array.from({length:count}, (_,j) => j).filter(j => i!==j && distance(i,j)<=1.5));
  let seed = 5, initial, opinions, frozen = false, ready = false;
  A.tracks(root);
  function paint() {
    if (!ready || !root.open) return;
    const W = Math.min(430,c.parentElement.clientWidth), H = Math.round(W*.68);
    const g = A.fit(c,W,H), w=W*.72, x=(W-w)/2, y=H-8;
    D.ground(g,0,W,y,10);
    D.tree(g,x-9,y,H*.43,0);
    D.tree(g,x+w+10,y,H*.54,7);
    D.flats(g,x,y,w,H-19,cols,rows, i=>({lit:0, wash:1, tint:opinions[i]>=.5?favor:against}));
    D.hedge(g,x+w*.07,y,w*.2,H*.048,1);
  }
  function report() {
    const n = opinions.filter(v=>v>=.5).length;
    const result = frozen ? n+" of 30 vote yes. "+(n>=need?"The plan passes for the whole building.":"The plan falls short of 21 votes.") :
      n+" of 30 lean in favor of the plan.";
    $("[data-now]").textContent=result;
    c.setAttribute("aria-label", n+" owners in favor and "+(count-n)+" against");
    ballot.textContent = frozen?"Keep talking":"Take a vote";
    paint();
  }
  function discuss() {
    frozen = false;
    const bound = +slider.value/100;
    for (let t=0;t<12;t++) {
      opinions = opinions.map((op,i)=>{
        const heard = neighbors[i].filter(j=>Math.abs(opinions[j]-op)<=bound);
        const mean = heard.length?A.mean(heard.map(j=>opinions[j])):op;
        return op + .17*(mean-op) + .085*(initial[i]-op);
      });
    }
    report();
  }
  function begin() {
    const r = A.rng(seed++);
    initial = Array.from({length:count},()=>.06+.88*r());
    opinions = initial.slice();
    discuss();
  }
  slider.addEventListener("input",discuss);
  ballot.addEventListener("click",()=>{ if (frozen) discuss(); else { frozen = true; report(); } });
  $("[data-again]").addEventListener("click",begin);
  $("[data-news]").addEventListener("click",()=>{
    const k = opinions.indexOf(Math.min(...opinions));
    opinions.forEach((v,i)=>{
      const strength = .62*Math.exp(-distance(i,k)/2);
      opinions[i] += (1-v)*strength;
      initial[i] += (1-initial[i])*strength;
    });
    discuss();
  });
  root.addEventListener("toggle",paint);
  A.onResize(paint);
  begin();
  D.ready(()=>{ready = true; paint();});
})();
