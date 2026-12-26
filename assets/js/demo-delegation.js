/* Each position is an owner. A proxy changes who casts a share, never its position.
   The same Association and matched turnout seeds drive the simulation and repeat table. */
(function () {
  "use strict";
  const A = window.Art, M = window.Models, host = document.querySelector('[data-demo="delegation"]');
  if (!host) return;
  /* Meeting 10 opens the page: four owners change their choice in it, the median of sixty such meetings. */
  const SEED0 = 10, REPEATS = 60, owners = new M.Association(A.rng(4), A.smallWorld);
  const keys = ["DH","HP2","HP1","CB"], ink = {DH:"#4777ae", HP2:"#a99ace", HP1:"#6fbfca", CB:"#8a7f6c"};
  const ids = Array.from({length:owners.n}, (_,i)=>i);
  const icon = '<svg aria-hidden="true" viewBox="0 0 24 28"><circle cx="12" cy="7.25" r="4.65"/><path d="M3.3 22.8c0-5.3 3.1-9 8.7-9s8.7 3.7 8.7 9q0 1.8-1.9 1.8H5.2q-1.9 0-1.9-1.8Z"/></svg>';
  const $ = sel => host.querySelector(sel);
  const pc = v => +(v * 100).toFixed(1) + "%";
  const reaches = (v,cut=.7) => v >= cut - 1e-10;
  const table = (name, headers, id) => '<details class="v-table"><summary>'+name+'</summary><div tabindex="0" role="region" aria-label="'+name+'" class="table-scroll"><table><thead><tr>'+headers.map(x=>'<th scope="col">'+x+'</th>').join("")+'</tr></thead><tbody id="'+id+'"></tbody></table></div></details>';
  const row = cells => "<tr>"+cells.map((s,i)=>i?"<td>"+s+"</td>":'<th scope="row">'+s+'</th>').join("")+"</tr>";
  host.innerHTML = '<div class="controls">' + A.range("att", "Expected attendance", 20, 100, 5, 65, ["20%", "100%"]) + A.choice("del", "Absent owners", [["1", "Give a proxy"], ["0", "Do not count"]]) +
    A.choice("opt", "Options on the table", [["CB,DH,HP1,HP2", "All four"], ["CB,HP1,HP2", "No district heating"], ["CB,HP1", "Two extremes"]]) + "</div>" +
    A.transport("Replay", "Progress of the meeting", 10, [A.button("new", "Another turnout", "bare", "again"), A.button("keep", "Keep for comparison", "bare", "keep"), A.button("reset", "Reset", "bare")]) +
    '<div class="stagebox council"><div class="c-pair"><section><h3>Who is represented?</h3><div class="c-line" data-count></div>'+
    '<div class="c-room" role="group" aria-label="Fifty owner shares. Use arrow keys to explore and Escape to clear.">'+ids.map(i=>'<button class="c-seat" type="button" data-i="'+i+'" tabindex="'+(i?-1:0)+'">'+icon+'</button>').join("")+'</div>'+
    '<div class="c-legend"><span>'+icon+'Attending</span><span class="by-proxy">'+icon+'By proxy</span><span class="absent">'+icon+'Unrepresented</span><span class="moved-key">Changed choice in the talks</span></div></section>'+
    '<section><h3>How the votes split</h3><div class="c-line" data-total></div><div class="c-bars"></div></section></div>'+
    '<p class="c-verdict" role="status"></p><p class="c-line" data-talks></p><div class="c-explore"><p data-explain aria-live="polite"></p><button class="c-clear" type="button" hidden>Clear selection</button></div>'+
    '<details class="v-table c-detail"><summary>Follow an owner\'s preferences</summary><p data-follow></p><div data-trace></div></details>'+
    table("Owner and proxy register",["Owner","Attendance","Represented by","Current choice"],"register")+
    '<section class="c-flow" aria-labelledby="flow-heading" hidden><h3 id="flow-heading"></h3><p class="c-flow-note"></p><div class="c-flow-chart"></div><div class="c-flow-select"></div><p class="c-flow-read" role="status"></p></section>'+
    '<div class="repeats"><h3>Does delegation change the outcome?</h3><p>Each pair has the same owners in the room and the same heating options. Move the threshold to count how many of the 60 meetings would pass at each level of support. This leaves the simulated votes unchanged.</p>'+
    '<div class="c-comparison"><div class="c-graph"><div class="c-head">Meetings reaching the threshold</div><div class="c-profile"></div>'+
    A.range("cut","Support threshold",50,100,1,70)+'</div>'+
    '<div class="c-runs" data-rep></div></div><p data-all role="status"></p>'+
    table("Results for all 60 pairs",["Meeting","Present","With proxies","Support","Without proxies","Support"],"pairs")+'</div></div>';

  const att = $("#att"), cut = $("#cut"), play = $('[data-do="play"] span'), keep = $('[data-do="keep"]');
  const seats = Array.from(host.querySelectorAll(".c-seat"));
  const line = A.Timeline(host, t=>{ run=false; at=t; draw(); });
  const kept = new A.Kept($(".stagebox"), ["Attendance target","Absent owners","Options","Usual winner","Reaches 70%","Mean support"],"Your comparison, 60 meetings each");
  let seed=SEED0, R, P, Q, at, absent, selected=null, run=false, tick=0, stop, pairs, config;
  const settings = () => ({att:+att.value/100, del:A.picked(host,"del")==="1", keys:A.picked(host,"opt").split(",")});
  function meet() {
    config=settings();
    R=owners.meet(A.rng(seed),config.att,config.del,config.keys);
    absent=ids.filter(i=>!R.here.includes(i));
    P=config.del ? absent.length : 0;
    Q=R.path.length-1;
    run=false; at=P+Q; tick=0;
    line.max(at);
    $('output[for="att"]').textContent=att.value+"%";
    att.setAttribute("aria-valuetext",att.value+"%");
    draw();
  }
  // Each represented owner supplies exactly one share to a ribbon, including proxies.
  // The left side uses the same representative and denominator as the right side.
  function shareFlow(reps, first, pick, t, total) {
    const pane=$(".c-flow"), graph=$(".c-flow-chart");
    const order=["DH","CB","HP1","HP2"].filter(k=>config.keys.includes(k));
    const keyName=k=>R.options.find(o=>o.key===k).name;
    const entries=[];
    reps.forEach((h,i)=>{if(h!==null) entries.push({i,h,a:first(h).key,b:pick(i).key});});
    const changes=entries.filter(q=>q.a!==q.b), movers=new Set(changes.map(q=>q.h));
    const current=at>=P, active=changes.length;
    const title=$("#flow-heading");
    title.textContent=current&&active?movers.size+" "+(movers.size===1?"owner shifts ":"owners shift ")+active+" "+(active===1?"vote":"votes"):"Where the votes go";
    const note=$(".c-flow-note");
    note.textContent=!current?"Assign the remaining proxies to see the starting distribution.":!active?
      (t===0?"Replay the talks to follow each option's support.":"No represented share has switched options since the first round."):
      "The ribbons compare each share's starting and current choices. Select a ribbon to identify its owners above.";
    const before=order.filter(k=>entries.some(q=>q.a===k));
    const after=order.filter(k=>entries.some(q=>q.b===k));
    const counts=(side,k)=>entries.filter(q=>q[side]===k).length;
    const compact=pane.parentElement.clientWidth<=695;
    const unit=158/total,gap=compact?50:24,W=500,H=158+gap*(Math.max(before.length,after.length)-1)+(compact?54:34);
    const layout=(side,list)=>{
      let y=(H-158-gap*(list.length-1))/2;
      return list.map(k=>{const n=counts(side,k),h=unit*n;const result={k,n,y,h,next:y};y+=h+gap;return result;});
    };
    const left=layout("a",before), right=layout("b",after);
    const titleFor=(a,b,n)=>n+" "+(n===1?"share":"shares")+(a===b?" for "+keyName(a).toLowerCase()+" in both rounds":" from "+keyName(a).toLowerCase()+" to "+keyName(b).toLowerCase());
    const series=[];
    for (const a of left)for(const b of right) {
      const match=entries.filter(q=>q.a===a.k&&q.b===b.k);if(!match.length)continue;
      const n=match.length,h=unit*n,y=a.next,z=b.next;
      a.next+=h;b.next+=h;
      const d="M0 "+y+"C205 "+y+" 295 "+z+" 500 "+z+"v"+h+"C295 "+(z+h)+" 205 "+(y+h)+" 0 "+(y+h)+"Z";
      series.push({match,n,y,z,h,d,from:a.k,to:b.k,description:titleFor(a.k,b.k,n)});
    }
    const label=(side,arr)=>'<div class="c-flow-side '+side+'">'+arr.map(r=>
      '<span style="top:'+100*(r.y+r.h/2)/H+'%"><span>'+keyName(r.k).replace("pump ","pump\u00a0")+'</span><b>'+r.n+'<small> '+(r.n===1?"vote":"votes")+'</small></b></span>').join("")+'</div>';
    const paths=series.map((q,i)=>{
      const same=q.from===q.to;
      return '<path class="c-stream" data-flow="'+i+'" fill="'+ink[q.to]+'" fill-opacity="'+(same?.195:.68)+'" d="'+q.d+'"><title>'+q.description+'</title></path>';
    }).join("");
    const caps=[...left.map(r=>[r,0]),...right.map(r=>[r,493])].map(([r,x])=>
      '<rect x="'+x+'" y="'+r.y+'" width="7" height="'+r.h+'" fill="'+ink[r.k]+'"/>').join("");
    graph.innerHTML='<div class="c-flow-axis"><span>Round 1</span><span>Round '+(t+1)+'</span></div><div class="c-flow-body" style="height:'+H+'px">'+label("from",left)+
      '<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true">'+paths+caps+'</svg>'+label("to",right)+'</div>';
    const summary=document.createElement("span");
    summary.className="sr";
    summary.textContent=series.map(q=>q.description+".").join(" ");
    graph.appendChild(summary);
    const shortcuts=$(".c-flow-select");
    const links=series.map((q,i)=>q.from===q.to?'':'<button type="button" data-flow="'+i+'">'+keyName(q.from)+' → '+keyName(q.to)+' <b>'+q.n+'</b></button>').join("");
    if(shortcuts.innerHTML!==links)shortcuts.innerHTML=links;
    const focus=q=>{
      seats.forEach((seat,i)=>seat.classList.toggle("flow-focus",!!q&&q.match.some(s=>s.i===i)));
      graph.querySelectorAll(".c-stream").forEach((el,k)=>el.classList.toggle("flow-dim",!!q&&series[k]!==q));
      $(".c-flow-read").textContent=q?q.description+". "+new Set(q.match.map(s=>s.h)).size+" in person, "+q.match.filter(s=>s.i!==s.h).length+" by proxy.":"";
    };
    pane.querySelectorAll("[data-flow]").forEach(el=>{
      const q=series[+el.dataset.flow];
      el.onpointerenter=e=>{if(e.pointerType==="mouse")focus(q);};
      el.onpointerleave=e=>{if(e.pointerType==="mouse"&&!el.matches(":focus"))focus(null);};
      el.onfocus=()=>focus(q);el.onblur=()=>focus(null);
      el.onclick=()=>focus(q);
      el.onkeydown=e=>{if(e.key==="Escape")focus(null);};
    });
    pane.onpointerdown=e=>{if(!e.target.closest("[data-flow]"))focus(null);};
    pane.onpointerleave=e=>{if(e.pointerType==="mouse"&&!pane.contains(document.activeElement))focus(null);};
    focus(null);
    pane.hidden=!current||!active;
  }
  function draw(){
    const n=Math.min(P,at), total=R.here.length+n, t=Math.max(0,at-P), s=R.path[t];
    const end=at===P+Q;
    line.set(at,at<P?"Proxy "+n+" of "+P:"Round "+(t+1)+" of "+(Q+1));
    A.relabel(play,run?"Pause":end?"Replay":"Play");
    const reps=ids.map(i=>R.here.includes(i)?i:absent.indexOf(i)<n?R.proxy[i]:null);
    const pick=i=>R.options[s.pick[R.here.indexOf(reps[i])]];
    const count={}, direct={};
    keys.forEach(k=>{count[k]=0; direct[k]=0;});
    const group=i=>ids.filter(j=>reps[j]===i);
    const ref=selected===null?null:reps[selected];
    const cells=[], first=i=>R.options[R.path[0].pick[R.here.indexOf(i)]];
    let moved=0;
    seats.forEach((b,i)=>{
      const h=reps[i], here=i===h, o=h===null?null:pick(i);
      if(o){count[o.key]++;if(here) direct[o.key]++;}
      b.classList.toggle("by-proxy",!here&&!!o);
      b.classList.toggle("absent",!o);
      const changed=here&&first(i)!==o;
      b.classList.toggle("moved",changed); if(changed) moved++;
      b.classList.toggle("muted",selected!==null&&i!==selected&&(ref===null||h!==ref));
      b.style.color=o?ink[o.key]:"";
      b.setAttribute("aria-pressed",i===selected?"true":"false");
      const who=here?"Self":o?"Owner "+(h+1):"Unrepresented";
      b.setAttribute("aria-label","Owner "+(i+1)+", "+(here?"attending":o?"represented by "+who:"unrepresented")+(o?", "+o.name:"")+(changed?", changed from "+first(i).name:""));
      cells.push(row([i+1,here?"Present":"Absent",who,o?o.name:"-"]));
    });
    $("#register").innerHTML=cells.join("");
    $("[data-count]").innerHTML="<strong>"+R.here.length+"</strong> attending &nbsp;·&nbsp; <strong>"+n+"</strong> by proxy &nbsp;·&nbsp; <strong>"+(absent.length-n)+"</strong> unrepresented";
    $("[data-total]").innerHTML="<strong>"+total+"</strong> shares counted &nbsp;·&nbsp; <strong>"+Math.ceil(total*.7-1e-9)+"</strong> needed for 70%";
    const opts=keys.map(k=>R.options.find(o=>o.key===k)).filter(Boolean);
    $(".c-bars").innerHTML=opts.map(({key:k,name},i)=>
      '<div class="c-vote" style="--colour:'+ink[k]+'"><div><span>'+name+'</span><span>'+count[k]+' <b>'+pc(count[k]/total)+'</b></span></div>'+
      '<div class="c-rail"><i style="width:'+100*count[k]/total+'%"></i>'+(i===opts.length-1?'<small>70%</small>':'')+'</div></div>').join("");
    const start={}; keys.forEach(k=>{start[k]=0;});
    ids.forEach(i=>{const h=reps[i]; if(h!==null) start[first(h).key]++;});
    shareFlow(reps, first, pick, t, total);
    const max=Math.max(...Object.values(count)), top=opts.filter(o=>count[o.key]===max), lead=top[0];
    const where=end?"":at<P?"Assigning proxies. ":"Round "+(t+1)+". ";
    $(".c-verdict").textContent=where+(top.length>1?top.map(o=>o.name).join(" and ")+" tie with "+max+" shares each.":lead.name+" "+(end?(reaches(max/total)?"reaches":"falls short of")+" the 70% threshold":"leads")+" with "+max+" of "+total+" shares ("+pc(max/total)+").")+
      (top.length===1&&n?" Of these, "+direct[lead.key]+" are cast in person and "+(max-direct[lead.key])+" by proxy.":"");
    $("[data-talks]").textContent=t===0?(at<P?"":"The talks start from here. In every round, owners move toward the people they trust."):
      moved?(moved===1?"One owner has":(["","","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten"][moved]||moved)+" owners have")+" changed their choice since the talks began"+(top.length===1&&start[lead.key]!==max?", and "+lead.name.toLowerCase()+" has moved from "+start[lead.key]+" to "+max+" shares.":"."):
      "Preferences have moved closer together, but nobody has changed their choice.";
    $(".c-clear").hidden=selected===null;
    let msg="Select an owner to see who casts their vote. Each figure represents one ownership share.";
    if(selected!==null){
      const i=selected;
      if(ref===null) msg="Owner "+(i+1)+" is absent. This share "+(config.del?"is waiting for a proxy.":"is excluded from the vote.");
      else {
        const others=group(ref).filter(j=>j!==ref);
        msg=(ref===i?"":"Owner "+(i+1)+" has delegated their vote. ")+"Owner "+(ref+1)+" votes for "+pick(i).name.toLowerCase()+
          (others.length?", carrying "+(others.length+1)+" shares including "+(others.length===1?"owner ":"owners ")+others.map(j=>j+1).join(", ")+".":", representing only their own share.");
      }
    }
    $("[data-explain]").textContent=msg;
    const example=R.here.reduce((a,b)=>group(b).length>group(a).length?b:a);
    const track=ref===null?example:ref, ix=R.here.indexOf(track);
    $("[data-follow]").textContent=(ref===null?"Example from the room. ":"")+"Owner "+(track+1)+" currently prefers "+pick(track).name.toLowerCase()+". The vertical mark is the starting position. The lilac bar shows the current position on a scale from 0 to 1.";
    $("[data-trace]").innerHTML='<div class="c-move"><span>Dimension</span><span>Start</span><span>Now</span></div>'+["Budget","Climate","Comfort"].map((item,i)=>{
      const a=R.path[0].v[ix][i], b=s.v[ix][i];
      return '<div class="c-move"><span>'+item+'</span><b>'+a.toFixed(3)+'</b><b>'+b.toFixed(3)+'</b><div class="c-rail"><i style="width:'+100*b+'%"></i><em style="left:'+100*a+'%"></em></div></div>';
    }).join("");
  }
  function summary(list) {
    const freq={}; list.forEach(m=>{freq[m.winner.name]=(freq[m.winner.name]||0)+1;});
    return {winner:Object.keys(freq).filter(n=>freq[n]===Math.max(...Object.values(freq))).join(" / "),
      mean:list.reduce((n,m)=>n+m.support,0)/list.length,
      successes:list.filter(m=>reaches(m.support)).length};
  }
  // Empirical survivor curve. A vertical drop occurs just after an observed vote share.
  // Moving the cut only reclassifies completed meetings. It does not rerun consensus.
  function profile(){
    if(!pairs)return;
    const plot=$(".c-profile"), W=plot.clientWidth, H=W>530?208:167;
    if(W<100)return;
    const u=W-16, x=s=>u*(s-.5)*2, y=n=>H-(H-12)*n/REPEATS;
    const line=(d,klass)=>'<path d="'+d+'" class="'+klass+'" fill="none"/>';
    const paths=pairs.map((list,j)=>{
      const points=list.map(m=>m.support).filter(v=>reaches(v,.5)).sort((a,b)=>a-b);
      let d="M0 "+y(points.length);
      points.forEach((v,i)=>{if(v<1-1e-10)d+="H"+Math.max(0,x(v))+"V"+y(points.length-i-1);});
      return line(d+"H"+u,j?"c-without":"c-with");
    });
    const grid=[0,20,40,60].map(n=>line("M0 "+y(n)+"H"+u,"c-rule")+'<text x="-10" y="'+(y(n)+4)+'" text-anchor="end">'+n+'</text>').join("");
    const ticks=[50,60,70,80,90,100].map(n=>'<text text-anchor="middle" x="'+x(n/100)+'" y="'+(H+24)+'">'+n+'%</text>').join("");
    const X=x(+cut.value/100);
    plot.innerHTML='<svg aria-hidden="true" width="'+W+'" height="'+(H+34)+'">'+grid+ticks+paths.join("")+line("M"+X+" 0V"+H,"c-cursor")+'</svg>';
  }
  function compare() {
    const threshold=+cut.value/100;
    $('output[for="cut"]').textContent=cut.value+"%";
    cut.setAttribute("aria-valuetext",cut.value+"%");
    if(!pairs)return;
    profile();
    const wins=pairs.map(list=>list.map(r=>reaches(r.support,threshold)));
    $("[data-rep]").innerHTML=pairs.map((list,i)=>{
      const successes=wins[i].filter(Boolean).length;
      return '<div class="c-stat"><span>'+(i?"Without proxies":"With proxies")+'</span><b>'+successes+' <small>of '+REPEATS+'</small></b><span>Mean support <strong>'+pc(summary(list).mean)+'</strong></span></div>';
    }).join("");
    const only=(j)=>wins[j].filter((v,i)=>v&&!wins[1-j][i]).length;
    const changes=only(0)+only(1), same=REPEATS-changes;
    $("[data-all]").textContent=changes?
      "At "+cut.value+"%, "+only(0)+" of 60 pass only with proxies, "+only(1)+" pass only without them, and "+same+" have the same outcome either way.":
      "At "+cut.value+"%, the same meetings pass with and without proxies. Move the threshold to compare other cutoffs.";
  }
  function repeat() {
    if(stop)stop();
    keep.disabled=true; pairs=null;
    const a=[], b=[], o=settings();
    $("#pairs").innerHTML=""; $("[data-rep]").innerHTML=""; $("[data-all]").textContent="Comparing 60 pairs of meetings…";
    stop=A.portions(REPEATS,2,i=>{
      [true,false].forEach(use=>{
        const m=owners.meet(A.rng(7000+i),o.att,use,o.keys);
        (use?a:b).push({present:m.here.length,support:m.support,winner:m.winner});
      });
    },()=>{
      pairs=[a,b]; keep.disabled=false;
      $("#pairs").innerHTML=a.map((m,i)=>row([i+1,m.present,m.winner.name,pc(m.support),b[i].winner.name,pc(b[i].support)])).join("");
      compare();
    });
  }
  function select(i,focus){
    selected=i;
    seats.forEach((b,j)=>b.tabIndex=j===(i??0)?0:-1);
    draw();
    if(focus)seats[i??0].focus({preventScroll:true});
  }
  $(".c-clear").onclick=()=>select(null,true);
  $(".c-room").addEventListener("keydown",e=>{
    if(e.key==="Escape"){select(null,true); return;}
    const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-10,ArrowDown:10}[e.key];
    if(d){ e.preventDefault();select(Math.min(ids.length-1,Math.max(0,+e.target.dataset.i+d)),true); }
  });
  seats.forEach((b,i)=>b.onclick=()=>select(i===selected?null:i,false));
  $('[data-do="play"]').onclick=()=>{
    if(at===P+Q)at=0;
    run=!run; tick=0; draw();
  };
  A.loop(host,(t,dt)=>{
    if(!run)return;
    tick+=dt*(at<P?5:1.55);
    if(tick>=1){tick-=1; at++; if(at>=P+Q)run=false; draw();}
  });
  $('[data-do="new"]').onclick=()=>{seed++; meet();};
  keep.onclick=()=>{
    if(!pairs)return;
    const s=summary(pairs[config.del?0:1]);
    kept.add([att.value+"%",config.del?"Give a proxy":"Do not count",$('input[name="opt"]:checked + span').textContent,s.winner,s.successes+" of 60",pc(s.mean)]);
  };
  $('[data-do="reset"]').onclick=()=>{
    att.value=65; cut.value=70; A.track(att); A.track(cut);
    $('input[name="del"]').checked=$('input[name="opt"]').checked=true;
    seed=SEED0; selected=null; seats.forEach((b,j)=>b.tabIndex=j?-1:0);
    kept.clear(); meet(); repeat(); compare();
  };
  att.oninput=()=>{meet();repeat();};
  cut.oninput=compare;
  host.addEventListener("change",e=>{if(e.target.type==="radio"){meet();if(e.target.name==="opt")repeat();}});
  const chart=$(".c-profile");
  function inspect(e){
    const bounds=chart.getBoundingClientRect();
    cut.value=Math.round(50+50*(e.clientX-bounds.left)/(bounds.width-16));
    A.track(cut); compare();
  }
  chart.addEventListener("pointerdown",e=>{chart.setPointerCapture(e.pointerId); inspect(e);});
  chart.addEventListener("pointermove",e=>{if(chart.hasPointerCapture(e.pointerId))inspect(e);});
  new ResizeObserver(profile).observe(chart);
  A.tracks(host); meet(); compare(); repeat();
  A.onResize(draw);
})();
