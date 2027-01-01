const padStamps = ['M', 'E', 'M', 'O', 'R', 'I', 'E', 'S'];
const columns = 12, rows = 10;
const cell = (r,c) => r * columns + c;
const mainPath = [
  [0,0],[1,0],[2,0],[2,1],[2,2],[3,2],[4,2],[4,3],[4,4],[3,4],[2,4],[1,4],[1,5],[1,6],
  [2,6],[3,6],[3,7],[3,8],[4,8],[5,8],[5,9],[5,10],[6,10],[7,10],[7,9],[8,9],[9,9],[9,10],[9,11]
].map(([r,c])=>cell(r,c));
const start=mainPath[0], finish=mainPath.at(-1);
const engraving = new Map();
[[2,0],[4,2],[3,4],[1,6],[3,8],[5,10],[7,9],[9,10]].forEach(([r,c],i)=>engraving.set(cell(r,c),padStamps[i]));
const decoys=[
  { path:[[0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[0,6],[0,7]], letters:'RECORDS' },
  { path:[[2,1],[3,1],[3,0],[4,0],[5,0],[5,1],[6,1],[6,0]], letters:'EMORIAL' },
  { path:[[4,2],[5,2],[5,3],[6,3],[7,3],[7,4],[8,4],[8,3]], letters:'MORABLE' },
  { path:[[3,8],[2,8]], letters:'Y' }
];
const passages = [];
const used = new Set(mainPath);
const ends = new Set([finish]);
function trace(path) { path.slice(1).forEach((to,i)=>passages.push([path[i],to])); }
trace(mainPath);
for (const {path,letters} of decoys) {
  const cells=path.map(([r,c])=>cell(r,c));
  trace(cells);
  cells.slice(1).forEach((node,i)=>{used.add(node);engraving.set(node,letters[i]);});
  ends.add(cells.at(-1));
}
const neighbors = n => {
  const c=n%columns;
  return [n>=columns?n-columns:null,n<columns*(rows-1)?n+columns:null,c>0?n-1:null,c<columns-1?n+1:null].filter(v=>v!==null);
};
// Extend only into unused pads so decoys cannot reconnect to the output route.
let seed=8623;
const draw=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)%n;
while(passages.length<110){
  const candidates=[...used].filter(n=>!ends.has(n)).flatMap(n=>neighbors(n).filter(to=>!used.has(to)).map(to=>[n,to]));
  if(!candidates.length) break;
  const edge=candidates[draw(candidates.length)];
  passages.push(edge);used.add(edge[1]);
  engraving.set(edge[1],'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[draw(26)]);
}
const keyIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="8" r="4"/><path d="m11 11 9 9m-3-3 2-2m-5-1 2-2"/></svg>';
const catchIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10h14v9H5zm3 0V7a4 4 0 0 1 8 0v3m-4 4v2"/></svg>';
const center = n => [(n % columns) * 10 + 5, Math.floor(n / columns) * 10 + 5];
const percent = n => [(n % columns + .5) / columns * 100, (Math.floor(n / columns) + .5) / rows * 100];
export function mountKeyway(head) {
  const board = document.createElement('section');
  board.className = 'keyway';
  board.setAttribute('aria-label','Goldwing’s brass key maze');
  board.innerHTML = `
    <div class="keyway-head"><strong>M. GOLDWING / DRAWER INTERLOCK<br>PCB REV 04 &nbsp; / &nbsp; IN → OUT</strong>
      <button type="button" class="key-reset" aria-label="Return key to start" title="Return key to start">&#8635;</button></div>
    <div class="key-window"><div class="key-grid">
      <svg class="key-track" viewBox="0 0 120 100" aria-hidden="true"></svg>
    </div></div>
    <p class="key-readout" role="status" aria-label="Letters traced"></p>`;
  head.after(board);
  const grid = board.querySelector('.key-grid');
  const viewport = board.querySelector('.key-window');
  const track = board.querySelector('.key-track');
  const readout = board.querySelector('.key-readout');
  const links = new Map();
  const lines = passages.map(([a,b]) => {
    const [x1,y1]=center(a),[x2,y2]=center(b);
    const line=document.createElementNS('http://www.w3.org/2000/svg','line');
    for (const [name,value] of Object.entries({x1,y1,x2,y2})) line.setAttribute(name,value);
    track.append(line);
    if(!links.has(a)) links.set(a,[]);
    if(!links.has(b)) links.set(b,[]);
    links.get(a).push(b);links.get(b).push(a);
    return line;
  });
  let route=[start], opened=false;
  const move = (to, focus) => {
    if (opened || !links.get(route.at(-1)).includes(to)) return;
    if (route.at(-2)===to) route.pop(); else route.push(to);
    if(to===finish){opened=true;board.classList.add('open');navigator.vibrate?.(15);}
    render();
    const left=percent(to)[0]*grid.clientWidth/100;
    if(left>viewport.scrollLeft+viewport.clientWidth-35) viewport.scrollLeft=left-viewport.clientWidth+35;
    if(left<viewport.scrollLeft+35) viewport.scrollLeft=Math.max(0,left-35);
    if(focus) nodes.get(to).focus({preventScroll:true});
  };
  const nodes=new Map();
  for(let n=0;n<rows*columns;n++) if(!used.has(n)){
    const component=document.createElement('span');component.className='key-component';
    component.setAttribute('aria-hidden','true');
    const [x,y]=percent(n);component.style.left=x+'%';component.style.top=y+'%';grid.append(component);
  }
  for(const n of [...links.keys()]){
    const button=document.createElement('button');button.type='button';button.className='key-node';
    const [x,y]=percent(n);button.style.left=x+'%';button.style.top=y+'%';
    if(n===start||n===finish){button.classList.add('endpoint');button.dataset.tag=n===start?'IN':'OUT';}
    if(!engraving.has(n)&&n!==start)button.classList.add('via');
    button.addEventListener('click',()=>move(n,false));
    button.addEventListener('keydown', e=>{
      const offset={ArrowUp:-columns,ArrowRight:1,ArrowDown:columns,ArrowLeft:-1}[e.key];
      if(offset===undefined) return;
      e.preventDefault();
      move(route.at(-1)+offset,true);
    });
    nodes.set(n,button);grid.append(button);
  }
  function render() {
    const here=route.at(-1);
    for(const [n,node] of nodes) {
      const letter=engraving.get(n)??'';
      node.innerHTML=n===finish?catchIcon:n===here||n===start?keyIcon:letter;
      node.classList.toggle('current',n===here);
      node.classList.toggle('on-path',route.includes(n));
      node.tabIndex=n===here?0:-1;
      const pad=n===start?'input pad':n===finish?'output pad':letter?'pad '+letter:'unmarked pad';
      node.setAttribute('aria-label',n===here?'Brass key at '+pad:pad);
    }
    for(let i=0;i<passages.length;i++){
      const [a,b]=passages[i];const j=route.indexOf(a);
      lines[i].classList.toggle('live',j>=0&&route[j+1]===b);
    }
    readout.textContent=route.slice(1).map(n=>engraving.get(n)??'').join('');
  }
  board.querySelector('.key-reset').addEventListener('click',()=>{
    route=[start];opened=false;viewport.scrollLeft=0;board.classList.remove('open');render();
  });
  render();
  return () => opened;
}
