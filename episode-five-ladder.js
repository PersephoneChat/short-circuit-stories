const modeLabel = String.fromCharCode(65,85,84,79,78,79,77,79,85,83);
const pairs=[0,1,2,1,0,2,1,0,2,1];
const stages=[
  {name:'Relay intake', symbol:'R', lane:1},
  {name:'Lift driver', symbol:'L', lane:3},
  {name:'Phase control', symbol:'P', lane:2},
  {name:'Ian steering', symbol:'S', lane:0}
];
const start=[0,2,0,1,0,2,1,0,1,0];
const laneX=[25,78,131,184];
const rowY=i=>55+i*37;
const modeName=['straight','cross','test'];
const modeIcon=['II','×','⊣'];

function trace(modes) {
  const scan=[[0,1,2,3]];
  for (const [i,pair] of pairs.entries()) {
    const next=[...scan.at(-1)];
    if(modes[i]===1)[next[pair],next[pair+1]]=[next[pair+1],next[pair]];
    if(modes[i]===2)next[pair]=next[pair+1]=null;
    scan.push(next);
  }
  return scan;
}
export function mountLadder(head){
  const board=document.createElement('section');
  board.className='ladder-panel';
  board.setAttribute('aria-label','CloudKicker four-feed ladder board');
  board.innerHTML=`
    <div class="ladder-head"><div>CLOUDKICKER / FOUR-FEED LADDER<br>IAN RETROFIT &middot; BRING-UP 01–04</div>
      <button type="button" class="ladder-reset" title="Reset ladder" aria-label="Reset ladder">↺</button></div>
    <div class="ladder-face"><svg viewBox="0 0 285 482" aria-label="Four colored signal feeds and ten shifters" role="img"></svg></div>
    <div class="ladder-stages" role="group" aria-label="Module power controls"></div>
    <p class="ladder-status" role="status"></p>`;
  head.after(board);
  const face=board.querySelector('.ladder-face'),diagram=face.querySelector('svg');
  const stageBar=board.querySelector('.ladder-stages'),status=board.querySelector('.ladder-status');
  const switches=[], breakers=[], modes=[...start];
  let live=0, scan=trace(modes);
  const stageReady=i=>scan.at(-1)[stages[i].lane]===i;
  const routeClass=value=>value===null?'track-dim':`feed-${value}${value<live?' energized':''}`;
  const line=(value,x1,y1,x2,y2)=>`<path class="${routeClass(value)}" d="M${x1} ${y1}L${x2} ${y2}"/>`;

  function draw() {
    const shape=[];
    laneX.forEach((x,i)=>{
      shape.push(`<text x="${x}" y="15" text-anchor="middle">${stages[i].symbol} IN</text>`,line(i,x,24,x,rowY(0)-14));
    });
    pairs.forEach((pair,i)=>{
      const y=rowY(i), incoming=scan[i], mode=modes[i];
      laneX.forEach((x,n)=>shape.push(line(incoming[n],x,i===0?rowY(0)-14:rowY(i-1)+14,x,y-14)));
      const x=laneX[pair], other=laneX[pair+1];
      shape.push(`<rect x="${x-8}" y="${y-13}" width="${other-x+16}" height="26" rx="3" fill="#14271e" stroke="#6b8d77"/>`);
      laneX.forEach((at,n)=>{if(n!==pair&&n!==pair+1)shape.push(line(incoming[n],at,y-14,at,y+14));});
      if(mode===0) {
        shape.push(line(incoming[pair],x,y-14,x,y+14),line(incoming[pair+1],other,y-14,other,y+14));
      } else if(mode===1) {
        shape.push(line(incoming[pair],x,y-14,other,y+14),
          `<path class="jump-ground" d="M${other} ${y-14}L${x} ${y+14}"/>`,
          line(incoming[pair+1],other,y-14,x,y+14));
      } else {
        shape.push(line(incoming[pair],x,y-14,x+10,y-3),line(incoming[pair+1],other,y-14,other-10,y-3));
        shape.push(`<circle class="test-pad" cx="${x+10}" cy="${y-3}" r="3"/><circle class="test-pad" cx="${other-10}" cy="${y-3}" r="3"/>`);
        shape.push(line(null,x,y+8,x,y+14),line(null,other,y+8,other,y+14));
      }
    });
    laneX.forEach((x,lane)=>{
      const s=stages.findIndex(stage=>stage.lane===lane);
      shape.push(line(scan.at(-1)[lane],x,rowY(9)+14,x,430),
        `<text x="${x}" y="449" text-anchor="middle">${stages[s].symbol} OUT</text>`,
        `<text x="${x}" y="467" text-anchor="middle">STAGE ${s+1}</text>`);
    });
    diagram.innerHTML=shape.join('');
  }

  function render(message, flash) {
    draw();
    switches.forEach((node,i)=>{
      node.dataset.mode=modes[i];
      node.innerHTML=`<span>${String(i+1).padStart(2,'0')}</span>${modeIcon[modes[i]]} <small>${modeName[modes[i]]}</small>`;
      node.setAttribute('aria-label',`Shifter ${i+1}, ${modeName[modes[i]]}, rails ${pairs[i]+1} and ${pairs[i]+2}`);
    });
    breakers.forEach((node,i)=>{
      const powered=i<live;
      node.classList.toggle('powered',powered);
      node.classList.toggle('flash',i===flash);
      node.disabled=powered;
      node.innerHTML=`${String(i+1).padStart(2,'0')} ${stages[i].name}<span>${powered?'● POWERED':stageReady(i)?'○ TRACE READY':'○ STANDBY'}</span>`;
    });
    board.classList.toggle('completed',live===stages.length);
    status.textContent=live===stages.length?'CONTROL MODE: '+modeLabel:message;
  }

  pairs.forEach((_,i)=>{
    const node=document.createElement('button');node.type='button';node.className='ladder-shifter';
    node.style.top=rowY(i)/482*100+'%';
    function turn(direction){
      modes[i]=(modes[i]+direction+3)%3;
      scan=trace(modes);
      let drop=0;while(drop<live&&stageReady(drop))drop++;
      const lost=drop<live;
      live=drop;
      render(lost?`Stage ${drop+1} dropped. Later stages shut down with it.`:'Trace the feeds, then bring the stages online in order.');
    }
    node.addEventListener('click',()=>turn(1));
    node.addEventListener('keydown',event=>{
      if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
      event.preventDefault();turn(event.key==='ArrowLeft'?-1:1);
    });
    switches.push(node);face.append(node);
  });

  stages.forEach((stage,i)=>{
    const node=document.createElement('button');node.type='button';node.className='ladder-stage';
    node.addEventListener('click',()=>{
      if(i!==live){render(`Bring Stage ${live+1} online first.`);return;}
      if(!stageReady(i)){
        const incoming=scan.at(-1)[stage.lane];
        render(incoming===null?`Stage ${i+1}: no feed reaches the output.`
          : `Stage ${i+1} received ${stages[incoming].symbol}. It needs ${stage.symbol}.`);
        return;
      }
      live++;
      if(typeof navigator.vibrate==='function')navigator.vibrate(20);
      render(`Stage ${i+1} online: ${stage.name}.`,i);
    });
    breakers.push(node);stageBar.append(node);
  });

  board.querySelector('.ladder-reset').addEventListener('click',()=>{
    modes.splice(0,modes.length,...start);live=0;scan=trace(modes);
    render('Ladder reset. Bring the stages online in order.');
  });
  render('Match each input to its own output, then bring the stages online in order.');
  return ()=>live===stages.length;
}
