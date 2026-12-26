/* demo-voting.js: forty synthetic households in five communities talk, hear news and vote.
   The model is window.Models.Voting. The whole run is computed at once and then shown round by
   round. The network draws the contacts of the model; only the places are chosen here. Every
   household is a real button that lies over its mark, so it can be hovered, tapped and focused.
   Size shows commitment during the campaign, then vote at the ballot.
   Switching the palette leaves the model, selection, and playhead untouched. */
(function () {
  "use strict";
  var A = window.Art, M = window.Models, C = A.C, host = document.querySelector('[data-demo="voting"]'); if (!host) return;
  const REPEATS = 40, SEED0 = 11;
  host.innerHTML = '<div class="controls">' +
    A.choice("message", "The news", [["none", "No message"], ["positive", "Good news"], ["negative", "Bad news"]], "positive") +
    A.choice("timing", "When it arrives", [["early", "Rounds 10 and 15"], ["late", "Rounds 120 and 125"]]) +
    A.choice("target", "Who hears it first", [["leaders", "Five well-connected homes"], ["random", "Five homes at random"]]) +
    '<p class="fig-note" data-why hidden>Without a message there is nobody to tell and no moment to choose, so timing and recipients are switched off.</p></div>' +
    A.transport("Play", "Round", 150, [A.button("new", "New neighborhood", "bare", "again"), A.button("keep", "Keep for comparison", "bare", "keep"), A.button("reset", "Reset", "bare")]) +
    `<div class="stagebox">
      <div class="v-result">
        <h3 data-verdict></h3>
        <p data-reading></p>
      </div>
      <div class="v-pair">
        <div>
          <div class="v-head">
            <div class="v-palette"><h3>Five communities</h3>
              <fieldset><legend class="sr">Color households by</legend>
                <label><input type="radio" name="palette" value="group" checked><span>Community</span></label>
                <label><input type="radio" name="palette" value="opinion"><span data-hue>Opinion</span></label>
              </fieldset>
            </div>
            <div class="v-key" data-key></div>
          </div>
          <div class="v-scene" role="group" aria-label="Network of forty households. Left and right arrows move to the next household, up and down to the next community, Escape clears.">
            <canvas aria-hidden="true" data-net></canvas>
          </div>
          <div class="v-inspect"><p data-selection></p><button class="v-clear" type="button" data-do="clear" hidden>Clear</button></div>
        </div>
        <div>
          <div class="v-head">
            <h3>From opinion to commitment</h3>
            <div class="v-key"><span class="view-key">Mean opinion</span><span class="will-key">Mean commitment</span><span class="turn-key">0.6, turning point</span><span class="single-key" hidden>Selected home</span></div>
          </div>
          <canvas data-hist role="img" aria-label="Mean opinion and commitment in each community as the discussion unfolds. The table below lists exact readings for the chosen round."></canvas>
          <p class="v-caption"></p>
        </div>
      </div>
      <p class="sr" data-announce role="status"></p>
      <details class="v-table"><summary>Household data for this round</summary>
        <div tabindex="0" role="region" aria-label="Household values" class="table-scroll"><table><thead></thead><tbody></tbody></table></div>
      </details>
      <div class="repeats"><h3>Forty neighborhoods, same campaign</h3><div class="plot" data-rep></div><p data-all role="status"></p></div>
    </div>`;
  const $ = q => host.querySelector(q);
  const scene = $(".v-scene"), net = $("[data-net]"), hist = $("[data-hist]"), rep = $("[data-rep]"),
    all = $("[data-all]"), play = $('[data-do="play"] span'), keep = $('[data-do="keep"]'),
    groups = Array.from("ABCDE"), line = A.Timeline(host, seek);
  const kept = new A.Kept($(".stagebox"), ["News","Rounds","First to hear","Ballots held","Mean yes vote","Ended without a ballot"], "Your comparison, 40 neighborhoods each");
  const NEAR = 0.2, TURN = 0.6, FIRM = 0.9;
  const hues = ["#80a8d1","#93c6d1","#b6afcf","#e3d497","#96aabe"];
  let byGroup = true;
  const colors = {none:"#9183bd", message:"#3c679c", will:"#416893", gold:"#a99452"};
  let S, seed = SEED0, log, last, votes, at, speed = 0, acc = 0, pinned = -1, hover = -1, touched = false;
  let cancel, sums, base, gw, gh, W, H, HH, row, pw, X, graphLeft, graphRight;
  let P, mid, ties, unit, names, show = [], will = [], motes = [], ripples = [], wait = 0;
  const setting = () => ({message:A.picked(host,"message"), timing:A.picked(host,"timing"), target:A.picked(host,"target")});
  const community = i => groups[S.group[i]];
  const recipient = i => S.opt.message !== "none" && S.targets.includes(i);
  const ballot = () => at === last && votes !== null;
  const state = i => ballot() ? votes[i] === 1 : log[at].vi[i] >= FIRM;
  const selection = () => pinned >= 0 ? pinned : hover;
  const stateName = i => ballot() ? (state(i) ? "Yes" : "No") : (state(i) ? "Firm" : "Below 0.90");
  function begin() {
    S = new M.Voting(setting(), seed, A.rng, A.smallWorld);
    log = []; motes = []; ripples = [];
    do {
      const x = S.x.slice(), vi = S.vi.slice();
      const averages = groups.map((_,k) => [x,vi].map(a => A.mean(a.slice(8*k,8*k+8))));
      /* of all the talk in a round, the four exchanges that moved a listener most are kept for the picture */
      log.push({x, vi, averages, talk:S.talk.slice().sort((a,b) => b[2]-a[2]).slice(0,4)});
    } while (S.step());
    last = log.length - 1;
    votes = S.ballot();
    line.max(last);
    line.flags(S.opt.message === "none" ? [] : S.when.filter(t => t <= last), "News arrives");
    $(".v-caption").textContent = "Commitment builds up while a home's opinion is above 0.6. "+(S.opt.message === "none" ? "" : (S.opt.message === "negative" ? "Blue" : "Gold")+" lines mark the news. ")+"Select a round to go there.";
    if (W) { arrange(); }
    seek(last);
  }
  // Each household is a real button. Drawing on the canvas is independent of hit testing.
  const homes = Array.from({length:40}, (_,i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "v-home"; b.tabIndex = i ? -1 : 0;
    b.addEventListener("pointerenter", e => { if (e.pointerType === "mouse" && pinned < 0) { hover = i; render(); } });
    b.addEventListener("focus", () => { if (pinned < 0) { hover = i; render(); } });
    b.addEventListener("click", () => select(pinned === i ? -1 : i));
    b.addEventListener("keydown", e => {
      const step = {ArrowRight:1,ArrowDown:8,ArrowLeft:-1,ArrowUp:-8}[e.key];
      if (!step) return;
      e.preventDefault();
      const j = (i+step+40)%40;
      select(j); homes[j].focus({preventScroll:true});
    });
    scene.appendChild(b);
    return b;
  });
  function select(i) {
    pinned = i; hover = -1;
    homes.forEach((b,j) => {b.tabIndex = j === Math.max(0,i) ? 0 : -1;});
    render();
  }
  scene.addEventListener("pointerleave", () => { if (hover >= 0) { hover = -1; render(); } });
  scene.addEventListener("focusout", () => { if (hover >= 0) { hover = -1; render(); } });
  host.addEventListener("keydown", e => { if (e.key === "Escape") select(-1); });
  function settle() { show = log[at].x.slice(); will = log[at].vi.slice(); }
  function size() {
    W = scene.clientWidth; pw = hist.parentElement.clientWidth;
    const single = W > hist.parentElement.offsetLeft - scene.offsetLeft; // the two pictures stand below each other
    H = Math.round(W < 480 ? Math.min(660, W*1.79) : single ? W*.74 : Math.max(490, Math.min(560, W*1.01)));
    row = single ? 88 : H/5; HH = Math.round(row*5);
    gw = A.fit(net,W,H); gh = A.fit(hist,pw,HH+28);
    graphLeft = 43; graphRight = pw-43;
    X = t => graphLeft + t*(graphRight-graphLeft)/150;
    if (S) arrange();
  }

  /* Fixed positions within five neighborhoods. Geometry has no influence on the model.
     Each entry in the adjacency list contributes exactly one undirected path. */
  function arrange() {
    const narrow = W < 480, wide = W / H > 1.2;
    const anchors = narrow ? [[.245,.205],[.755,.205],[.77,.515],[.50,.815],[.23,.515]] :
      wide ? [[.18,.34],[.5,.30],[.82,.34],[.67,.726],[.33,.726]] :
      [[.266,.225],[.734,.225],[.816,.573],[.50,.786],[.184,.573]];
    mid = anchors.map(([x,y])=>[x*W,y*H]);
    unit = narrow ? Math.min(W*.109,H*.067,38) : wide ? Math.min(W*.071,H*.089,49) : Math.min(H*.086,W*.088,49);
    const shape = [[-1.11,.02],[-.81,-.96],[.18,-1.13],[1.13,-.45],[.93,.69],[.01,1.15],[-.96,1.01],[.02,-.04]];
    const tilt=[-.17,.13,-.18,.05,.22];
    P=S.group.map((k,i)=>{
      const [x,y]=shape[i%8], a=tilt[k];
      return [mid[k][0]+unit*(x*Math.cos(a)-y*Math.sin(a)),mid[k][1]+unit*(x*Math.sin(a)+y*Math.cos(a))];
    });
    ties=[];
    S.adj.forEach((ns,a)=>ns.forEach(b=>{
      if(a>=b)return;
      const p=P[a], z=P[b], u=S.group[a], v=S.group[b], same=u===v;
      const mx=(p[0]+z[0])/2, my=(p[1]+z[1])/2;
      const sign= (z[0]-p[0])*(my-mid[u][1])-(z[1]-p[1])*(mx-mid[u][0])>0?1:-1;
      const center=same?[mx-(z[1]-p[1])*.145*sign,my+(z[0]-p[0])*.145*sign]:
        [(mid[u][0]+mid[v][0])*.42+W*.08,(mid[u][1]+mid[v][1])*.42+H*.08];
      if(narrow && !same && (u===3||v===3)) { center[0]=W*.5; center[1]=H*.565; }
      const pull=(q,d)=>q[d]+(center[d]-q[d])*(same?.64:.80);
      ties.push({a,b,own:same?u:-1,c:[pull(p,0),pull(p,1),pull(z,0),pull(z,1)]});
    }));
    homes.forEach((b,i)=>{
      const s=Math.max(24,unit*.85);
      Object.assign(b.style,{left:(P[i][0]-s/2)+"px",top:(P[i][1]-s/2)+"px",width:s+"px",height:s+"px"});
    });
    names=mid.map(([x,y],k)=>{
      const up=k<(wide?3:2), offset=unit*1.52;
      return [Math.max(52,Math.min(W-52,x)),up?Math.max(18,y-offset-29):Math.min(H-25,y+offset+20)];
    });
  }
  /* A single flat fill per household. Size and tabular values remain readable without color. */
  const STOPS = [[0,"#a395c9"],[.38,"#beb5d7"],[.53,"#d1cae1"],[.6,"#cedde7"],[.64,"#a6cde2"],[.72,"#7ba8d0"],[1,"#4576b1"]].map(([v,c])=>[v,A.hex(c)]);
  function view(v) {
    v=Math.max(0,Math.min(1,v)); let i=1; while(STOPS[i][0]<v)i++;
    const [a,p]=STOPS[i-1],[b,q]=STOPS[i]; return A.css(A.mix(p,q,(v-a)/(b-a)));
  }
  const YES="#81a9d2", NO="#b9afce";
  const call=()=>S.opt.message==="negative" ? "#536da3" : "#b19e56";
  function radius(v,firm) { return unit*(firm?.327:.148+.092*Math.sqrt(Math.max(0,Math.min(1,v)))); }
  function curve(g,t) { g.beginPath(); g.moveTo(...P[t.a]); g.bezierCurveTo(...t.c,...P[t.b]); g.stroke(); }
  function along(t,u) { const p=P[t.a], z=P[t.b], c=t.c, v=1-u; return [0,1].map(d => v*v*v*p[d]+3*v*v*u*c[d]+3*v*u*u*c[d+2]+u*u*u*z[d]); }
  function network() {
    const g=gw, j=selection(), r=log[at], end=ballot();
    const linked=i=>j<0||i===j||S.adj[j].includes(i);
    g.clearRect(0,0,W,H);g.lineCap="round";
    [false,true].forEach(front=>ties.forEach(t=>{
      const mine=j>=0&&(t.a===j||t.b===j); if(mine!==front)return;
      const far=Math.abs(r.x[t.a]-r.x[t.b])>NEAR, local=t.own>=0;
      g.strokeStyle=mine?(far?"#91a1bb":"#647899"):A.css([131,153,186],(local?.44:.21)*(j>=0?.21:1));
      g.lineWidth=mine?1.85:local?1.05:.95;
      if(far)g.setLineDash([1,4]);curve(g,t);if(far)g.setLineDash([]);
    }));
    motes.forEach(m=>{
      const [x,y]=along(m.tie,m.back?1-A.ease(m.t):A.ease(m.t));
      g.globalAlpha=Math.min(1,5*Math.min(m.t,1-m.t))*(j>=0&&m.tie.a!==j&&m.tie.b!==j?.15:1);
      A.disc(g,x,y,unit*.072,byGroup?hues[S.group[m.back?m.tie.b:m.tie.a]]:view(m.v));g.globalAlpha=1;
    });
    P.forEach(([x,y],i)=>{
      const b=homes[i], firm=state(i), size=end?unit*(firm?.314:.204):radius(will[i],firm);
      const caption="Household "+(i+1)+", community "+community(i)+", "+stateName(i)+", opinion "+r.x[i].toFixed(2)+", commitment "+r.vi[i].toFixed(2)+(recipient(i)?", first to hear":"");
      if(!speed && b.getAttribute("aria-label")!==caption)b.setAttribute("aria-label",caption);
      if(b.getAttribute("aria-pressed")!==String(i===pinned))b.setAttribute("aria-pressed",String(i===pinned));
      const fill=byGroup?hues[S.group[i]]:end?(firm?YES:NO):view(show[i]);
      g.globalAlpha=linked(i)?1:.22;
      A.disc(g,x,y,size,fill);
      if (end && !firm && byGroup) stroke(g,x-size*.53,y,x+size*.53,y,C.ink,1.65);
      if(recipient(i)){
        const d=size*.8+3.8, pulse=ripples.find(q=>q.i===i);
        const w=(W<480?4.8:5.7)*(pulse?1+.7*Math.sin(Math.PI*pulse.t):1);
        g.save();g.translate(x+d,y-d);g.rotate(Math.PI/4);g.fillStyle=call();g.fillRect(-w/2,-w/2,w,w);g.restore();
      }
      if(i===j)stroke(g,x-size*.63,y+size+4,x+size*.63,y+size+4,C.ink,2.4);
      g.globalAlpha=1;
    });
    groups.forEach((name,k)=>{
      const [x,y]=names[k], n=S.group.filter((q,i)=>q===k&&state(i)).length;
      g.globalAlpha=j>=0&&S.group[j]!==k?.58:1;
      A.text(g,"Community "+name,x,y,{size:W<480?14:16.5,serif:true,align:"center",halo:C.paper});
      A.text(g,n+" of 8 "+(end?"yes":"firm"),x,y+18,{size:13,weight:570,align:"center",fill:C.ink2,halo:C.paper});
      g.globalAlpha=1;
    });
  }
  let keyed="";
  function legend(end) {
    const news=S.opt.message!=="none",id=[end,S.opt.message,byGroup].join();if(id===keyed)return;keyed=id;
    const svg=(w,d)=>'<svg width="'+w+'" height="18" viewBox="0 0 '+w+' 18" aria-hidden="true">'+d+'</svg>';
    const dot=(x,q,c)=>'<circle cx="'+x+'" cy="9" r="'+q+'" fill="'+c+'"/>';
    $("[data-hue]").textContent=end?"Vote":"Opinion";
    const sizeKey='<span>'+svg(36,[[4,2.7],[14,4.2],[28,6.6]].map(q=>dot(q[0],q[1],"#90aaca")).join(""))+'Commitment</span><span>Largest size ≥ 0.90</span>';
    const voteKey=byGroup ?
      '<span>'+svg(16,dot(8,7,"#91abca"))+'Yes</span><span>'+svg(14,dot(7,4.7,"#91abca")+'<path d="M4.3 9h5.4" stroke="#293751" stroke-width="1.5"/>')+'No</span>':
      '<span>'+svg(16,dot(8,7,YES))+'Yes</span><span>'+svg(14,dot(7,4.7,NO))+'No</span>';
    const rampKey=byGroup?"":'<span>Against'+svg(70,[.1,.42,.55,.65,.73,.92].map((v,i)=>dot(6+11.5*i,4.8,view(v))).join(""))+'In favor</span>';
    $("[data-key]").innerHTML=(end?voteKey:rampKey+sizeKey)+
      (news?'<span>'+svg(12,'<path d="M6 4L11 9L6 14L1 9Z" fill="'+call()+'"/>')+'First to hear</span>':"");
  }

  function stroke(g,x,y,x1,y1,color,w) {
    g.beginPath(); g.strokeStyle = color; g.lineWidth = w; g.moveTo(x,y); g.lineTo(x1,y1); g.stroke();
  }
  /* ---- one panel per community: commitment as a filled shape, opinion as a line over it */
  function histories() {
    const g = gh, j = selection(), r = log[at];
    g.clearRect(0,0,pw,HH+28); g.lineCap="round"; g.lineJoin="round";
    $(".single-key").hidden = j<0;
    for (let k=0;k<5;k++) {
      const y = v => row*(k+.84-v*.66), highlighted = j>=0 && S.group[j]===k;
      g.globalAlpha = j>=0 && !highlighted ? .5 : 1;
      if (byGroup) stroke(g,7,y(.27)+12,18,y(.27)+12,hues[k],4);
      A.text(g,groups[k],5,y(.27)+6,{size:16.5,serif:true,fill:C.ink,halo:0});
      [0,1].forEach(v => {
        stroke(g,graphLeft,y(v),graphRight,y(v),"#d8e1e6",1);
        A.text(g,v,graphLeft-6,y(v)+4,{align:"right",size:12,fill:C.ink2,halo:0});
      });
      A.text(g,"0.6",graphLeft-6,y(TURN)+4,{align:"right",size:12,weight:650,fill:C.ink2,halo:0});
      const path = value => { g.beginPath(); for (let t=0;t<=at;t++) g.lineTo(X(t),y(value(t))); };
      path(t => log[t].averages[k][1]);
      g.strokeStyle = "#628fbe"; g.lineWidth = 2.05; g.stroke();
      g.lineTo(X(at),y(0)); g.lineTo(X(0),y(0)); g.closePath();
      const wash = g.createLinearGradient(0,y(1),0,y(0));
      wash.addColorStop(0,"rgba(147,187,220,.32)");
      wash.addColorStop(1,"rgba(147,187,220,.025)");
      g.fillStyle=wash; g.fill();
      g.setLineDash([4,4]); stroke(g,graphLeft,y(TURN),graphRight,y(TURN),"#8793ab",1.1); g.setLineDash([]);
      if (S.opt.message!=="none") S.when.filter(t=>t<=last).forEach(t => stroke(g,X(t),y(1)-4,X(t),y(0),S.opt.message==="negative" ? "#7f8fb8" : "#c6b471",1.5));
      path(t => log[t].averages[k][0]); g.strokeStyle = C.paper; g.lineWidth = 4.6; g.stroke();
      g.strokeStyle = C.ink; g.lineWidth = 2.1; g.stroke();
      if (highlighted) [["vi",colors.will],["x",C.ink]].forEach(([m,color]) => { path(t => log[t][m][j]); g.strokeStyle = color; g.lineWidth = 1.7; g.setLineDash([2,4]); g.stroke(); g.setLineDash([]); });
      const a = r.averages[k];
      [0,1].forEach(m => {
        const labelY = Math.abs(y(a[0])-y(a[1]))<17 ? y((a[0]+a[1])/2)+((m===0?a[0]>=a[1]:a[1]>a[0])?-9:9) : y(a[m]);
        A.text(g,a[m].toFixed(2),pw-1,Math.max(y(1)-4,Math.min(y(0)+4,labelY))+4,{size:13,weight:680,align:"right",fill:m?colors.will:C.ink,halo:0});
      });
      if (at<150) stroke(g,X(at),y(1)-3,X(at),y(0)+3,"#63738b",1.3);
      g.globalAlpha = 1;
    }
    [0,50,100,150].forEach(t => A.text(g,t===0?"Round 0":t,X(t),HH+14,{size:13,weight:560,align:t===0?"left":"center",fill:C.ink2,halo:0}));
  }
  hist.addEventListener("click", e => {
    const t = (e.clientX-hist.getBoundingClientRect().left-graphLeft)*150/(graphRight-graphLeft);
    seek(Math.round(t));
  });
  function details() {
    if (!$(".v-table").open) return;
    $(".v-table thead").innerHTML = "<tr>"+["Home","Community","Opinion","Commitment","Contacts","First to hear",ballot()?"Vote":"Commitment ≥ 0.90"].map(s=>'<th scope="col">'+s+'</th>').join("")+"</tr>";
    $(".v-table tbody").innerHTML = homes.map((_,i) => '<tr><th scope="row">'+(i+1)+'</th>'+
      [community(i),log[at].x[i].toFixed(3),log[at].vi[i].toFixed(3),S.adj[i].map(n=>n+1).join(", "),recipient(i)?"Yes":"No",state(i)?"Yes":"No"].map(s=>"<td>"+s+"</td>").join("")+"</tr>").join("");
  }
  $(".v-table").addEventListener("toggle",details);
  function render() {
    const j = selection(), r = log[at], n = homes.filter((_,i)=>state(i)).length;
    const final = ballot(), ended = at===last && !votes;
    const title = ended ? "No ballot" : n+" of 40 "+(final ? "voted yes" : "firmly in favor");
    $("[data-verdict]").textContent = title;
    $("[data-reading]").textContent = ended ? "Talks ended in round "+last+". This run is excluded from vote averages." : final ?
      (n*2.5)+"% support · "+(n>=28?"The proposal passed.":"The proposal fell short.")+" The vote requires 70%." :
      "Round "+at+" · Firm means a commitment of 0.90 or more.";
    legend(final);
    $(".v-clear").hidden = pinned<0;
    const p = $("[data-selection]");
    if (j>=0) {
      const close = S.adj[j].filter(i=>Math.abs(r.x[i]-r.x[j])<=.2).length;
      p.innerHTML = "<b>Home "+(j+1)+" · "+community(j)+"</b> &nbsp; Opinion "+r.x[j].toFixed(2)+" · Commitment "+r.vi[j].toFixed(2)+".<br>"+"It listens to "+close+" of its "+S.adj[j].length+" contacts (solid lines)."+(close<S.adj[j].length?" The others hold views too far from its own (dotted).":"");
    } else p.textContent = "Each circle is a household. Select one to trace its contacts and follow its opinion over time.";
    if (!speed) $("[data-announce]").textContent = "Round "+at+". "+title+". "+(j>=0?p.textContent:"");
    line.set(at, "Round "+at+" of "+last);
    network(); histories(); details();
  }
  function seek(t) {
    speed = 0; acc = 0; at = Math.max(0, Math.min(t,last)); motes = []; ripples = []; settle();
    A.relabel(play, at===last?"Replay":"Play"); render();
  }
  function start() {
    if (at===last) { at=0; settle(); }
    speed=A.reduced?8:13; acc=0; A.relabel(play,"Pause"); render();
  }
  A.loop(host, (t,dt) => {
    let busy = speed>0 || motes.length>0 || ripples.length>0;
    if (speed) {
      acc+=dt*speed;
      const before=at;
      while (acc>=1 && at<last) {
        acc--; at++;
        if (!A.reduced && S.opt.message!=="none" && S.when.includes(at)) S.targets.forEach(i => ripples.push({i,t:0}));
      }
      if (at!==before) {
        if(A.reduced)settle();
        if (at>=last) { speed=0; A.relabel(play,"Replay"); }
        render();
      }
    }
    /* now and then, one of the exchanges of this round travels along its contact */
    wait-=dt;
    const talk=log[at].talk;
    if (!A.reduced && speed && wait<=0 && motes.length<12 && talk.length) {
      wait=.12;
      const [from,to]=talk[Math.floor(t*9)%talk.length], tie=ties.find(q => q.a===from&&q.b===to || q.a===to&&q.b===from);
      if (tie && !motes.some(m => m.tie===tie)) motes.push({tie, back:tie.a!==from, v:log[at].x[from], t:0});
    }
    motes.forEach(m => {m.t+=dt/.95;}); motes=motes.filter(m => m.t<1);
    ripples.forEach(r => {r.t+=dt/1.1;}); ripples=ripples.filter(r => r.t<1);
    const k=Math.min(1,dt*7);
    log[at].x.forEach((v,i) => {
      const a=v-show[i], b=log[at].vi[i]-will[i];
      if (Math.abs(a)>.004 || Math.abs(b)>.004) busy=true;
      show[i]+=a*k; will[i]+=b*k;
    });
    if (busy) network();
  });
  /* forty neighborhoods with the chosen campaign, and the same forty without a message */
  function many(opt, done) {
    var out = []; return A.portions(REPEATS, 2, function (i) { var V = new M.Voting(opt, 500 + i, A.rng, A.smallWorld); while (V.step()); var b = V.ballot(); out.push(b && A.mean(b)); }, function () { done(out); });
  }
  // Pair simulations by seed. The two sides of a comparison always use the same order.
  const share = v => v === null ? "No ballot" : +(100*v).toFixed(1)+"%";
  let runs, pickedRun = -1;
  function compare() {
    if (cancel) cancel();
    sums=null; runs=null; keep.disabled=true; rep.replaceChildren();
    all.textContent="Running forty neighborhoods.";
    const o = setting();
    function finish(v) {
      sums=v; keep.disabled=false;
      const paired = o.message!=="none";
      runs=base.map((value,i)=>({i, a:value, b:v[i]})).sort((p,q)=>(p.a??2)-(q.a??2)||p.i-q.i);
      pickedRun=-1;
      function summary(values,title) {
        const held=values.filter(n=>n!==null);
        const avg=held.length?share(A.mean(held)):"-";
        return '<div><strong>'+title+'</strong> '+(held.length?'<b>'+avg+'</b> mean yes &nbsp;·&nbsp; '+held.length+' ballots':'No ballots held')+'</div>';
      }
      rep.innerHTML = '<div class="v-summaries">'+summary(base,"No message")+(paired?summary(v,o.message==="positive"?"Good news":"Bad news"):"")+
        '</div><canvas tabindex="0" role="img" aria-label="Share of yes votes by neighborhood, sorted by support without a message. Use left and right arrow keys to inspect runs."></canvas>'+
        '<div class="v-hint" role="status"></div><details class="v-table"><summary>Results by neighborhood</summary><div class="table-scroll" tabindex="0" role="region" aria-label="Results for all runs">'+
        '<table><thead><tr><th scope="col">Neighborhood</th><th scope="col">No message</th>'+(paired?'<th scope="col">Campaign</th>':'')+'</tr></thead><tbody>'+
        runs.map(r=>'<tr><th scope="row">'+(r.i+1)+'</th><td>'+share(r.a)+'</td>'+(paired?'<td>'+share(r.b)+'</td>':'')+'</tr>').join("")+'</tbody></table></div></details>';
      const c=rep.querySelector("canvas");
      function inspect(i) {pickedRun=Math.max(-1,Math.min(39,i)); plot();}
      function point(e) {inspect(Math.floor((e.clientX-c.getBoundingClientRect().left-62)*40/(c.clientWidth-70)));}
      c.addEventListener("pointermove", e=>{if(e.pointerType==="mouse") point(e);});
      c.addEventListener("click", point);
      c.addEventListener("pointerleave",e=>{if(e.pointerType==="mouse") inspect(-1);});
      c.addEventListener("keydown",e=>{
        if (!["ArrowLeft","ArrowRight","Escape"].includes(e.key)) return;
        e.preventDefault(); inspect(e.key==="Escape"?-1:(pickedRun<0?0:(pickedRun+(e.key==="ArrowLeft"?39:1))%40));
      });
      plot();
      const missed=v.filter(n=>n===null).length;
      all.textContent=(paired?"Each pair uses the same homes and random draws. ":"")+
        (missed?missed+(missed===1?" discussion ended":" discussions ended")+" without a ballot. ":"")+"Means include completed ballots only.";
    }
    function next() { if (o.message==="none") finish(base); else cancel=many(o,finish); }
    if (base) next(); else cancel=many({message:"none",timing:"early",target:"leaders"},v=>{base=v; next();});
  }
  function plot() {
    if (!runs) return;
    const c=rep.querySelector("canvas"), width=rep.clientWidth, stride=(width-70)/40, unit=Math.min(12,stride*.78);
    const paired = S.opt.message!=="none", missing=runs.some(r=>r.a===null||r.b===null);
    const g=A.fit(c,width,missing?264:228), y=v=>v===null?246:211-188*v;
    const ticks=[1,.7,.5,.25,0]; if (missing) ticks.push(null);
    ticks.forEach(v=>{
      const mark=v===.7;
      if (mark) g.setLineDash([5,4]);
      stroke(g,62,y(v),width-4,y(v),mark?"#807443":"#dce4ea",mark?1.4:1);
      g.setLineDash([]);
      A.text(g,share(v),0,y(v)+4,{weight:mark?700:550,size:13,fill:mark?"#716339":C.ink2,halo:0});
    });
    runs.forEach(({a,b},i)=>{
      const x=62+(i+.5)*stride, half=unit/2;
      if (i===pickedRun) stroke(g,x,10,x,missing?256:221,"#deebf7",stride*.98);
      if (paired && a!==null && b!==null) stroke(g,x,y(a),x,y(b),i===pickedRun?C.ink:"#adbfca",i===pickedRun?2.3:1.35);
      const both=paired&&a===b;
      stroke(g,x-half,y(a),x+(both?0:half),y(a),colors.none,4.5);
      if (paired) stroke(g,x-(both?0:half),y(b),x+half,y(b),colors.message,4.5);
    });
    const r=runs[pickedRun];
    rep.querySelector(".v-hint").textContent=r?"Neighborhood "+(r.i+1)+" · No message "+share(r.a)+(paired?" · Campaign "+share(r.b):""):
      "Sorted by support without a message. Select a neighborhood to read its result.";
  }
  function change() {
    var none = A.picked(host, "message") === "none"; $("[data-why]").hidden = !none;
    ["timing", "target"].forEach(function (n) { host.querySelectorAll('input[name="' + n + '"]').forEach(function (i) { i.disabled = none; }); });
    begin(); compare();
  }
  host.addEventListener("change", e => {
    if (e.target.name === "palette") {
      byGroup = e.target.value === "group";
      render();
    } else change();
  });
  ["pointerdown","keydown"].forEach(n => host.addEventListener(n, () => { touched = true; }));
  host.addEventListener("click", function (e) {
    var b = e.target.closest("[data-do]"); if (!b) return; var d = b.dataset.do;
    if (d === "clear") { select(-1); homes[0].focus({preventScroll:true}); select(-1); }
    if (d === "play") { if (speed) seek(at); else start(); }
    if (d === "new") { seed++; pinned=hover=-1; begin(); select(-1); }
    if (d === "reset") { byGroup=true; $('input[value="group"]').checked=true; seed = SEED0; select(-1); host.querySelector('input[value="positive"]').checked = host.querySelector('input[value="early"]').checked = host.querySelector('input[value="leaders"]').checked = true; kept.clear(); change(); }
    if (d === "keep" && sums) { var o = setting(), v = sums.filter(function (q) { return q !== null; }), none = o.message === "none"; kept.add([{ none: "None", positive: "Good", negative: "Bad" }[o.message], none ? "-" : o.timing === "early" ? "10, 15" : "120, 125", none ? "-" : o.target === "leaders" ? "Well-connected" : "Random", v.length + " of 40", v.length ? share(A.mean(v)) : "-", 40 - v.length]); }
  });


  keep.disabled = true;
  size();
  begin();
  A.onResize(() => { size(); render(); plot(); });
  A.whenSeen(host, () => { if (!base && !cancel) compare(); }, "450px");
  /* the discussion plays once when it comes into view, unless a visitor is already using it */
  A.whenSeen(scene, () => { if (!touched && !A.reduced) start(); }, "0px 0px -35% 0px");
})();
