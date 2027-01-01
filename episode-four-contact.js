const rowClues = [3,3,1,7,3,2,4];
const colClues = [1,2,6,5,6,2,1];
const recoveredEmpty = new Set([38,45]);
const matchLabel = String.fromCharCode(104, 117, 109, 97, 110);
export function mountContactRecovery(head) {
  const panel = document.createElement('section');
  panel.className='contact-recovery';
  panel.setAttribute('aria-label','GlobeTec seven by seven sensor recovery');
  panel.innerHTML=`
    <div class="contact-header">
      <div><strong>GLOBETEC / FIELD RECOVERY</strong><br>DISASTER RELIEF MODEL 6B</div>
      <span>PORT CHARLOTTE<br>EAST WATER STATION</span>
    </div>
    <div class="contact-tools" role="group" aria-label="Grid controls">
      <button class="contact-fill" type="button" aria-label="Fill mode" title="Fill mode" aria-pressed="true">&#9632;</button>
      <button class="contact-cross" type="button" aria-label="Cross-out mode" title="Cross-out mode" aria-pressed="false">&#215;</button>
      <button class="contact-reset" type="button" aria-label="Reset sensor grid" title="Reset sensor grid">&#8635;</button>
    </div>
    <div class="contact-grid" aria-label="Contact scan"></div>
    <p class="contact-status" role="status">THERMAL MASK INCOMPLETE</p>`;
  head.after(panel);
  const grid=panel.querySelector('.contact-grid'),status=panel.querySelector('.contact-status');
  const fill=panel.querySelector('.contact-fill'),cross=panel.querySelector('.contact-cross');
  const reset=panel.querySelector('.contact-reset'),size=7;
  const cells=[],clueRows=[],clueCols=[];
  let mode=1, solved=false;
  grid.append(document.createElement('span'));
  function clue(total){
    const span=document.createElement('span');
    span.className='axis-clue';
    span.textContent=total;
    span.setAttribute('aria-label',`${total} filled squares`);
    return span;
  }
  for(const total of colClues){const marker=clue(total);clueCols.push(marker);grid.append(marker);}
  for(let r=0;r<size;r++){
    const marker=clue(rowClues[r]);clueRows.push(marker);grid.append(marker);
    for(let c=0;c<size;c++){
      const node=document.createElement('button');node.className='contact-cell';node.type='button';
      const i=cells.length, locked=recoveredEmpty.has(i);
      const cell={node,r,c,locked,state:locked?2:0};cells.push(cell);
      if(locked)node.dataset.locked='';
      node.addEventListener('click',()=>change(cell,mode));
      node.addEventListener('contextmenu',event=>{event.preventDefault();change(cell,2);});
      node.addEventListener('keydown',event=>{
        if(event.key==='x'||event.key==='X'){event.preventDefault();change(cell,2);return;}
        const next={ArrowLeft:c>0?i-1:null,ArrowRight:c<size-1?i+1:null,ArrowUp:r>0?i-size:null,ArrowDown:r<size-1?i+size:null}[event.key];
        if(next!=null){event.preventDefault();cells[next].node.focus();}
      });
      grid.append(node);
    }
  }
  function change(cell,next) {
    if(solved||cell.locked)return;
    cell.state=cell.state===next?0:next;
    render();
  }
  function render() {
    const checks=[];
    for(let i=0;i<size;i++){
      const row=cells.filter(cell=>cell.r===i&&cell.state===1).length===rowClues[i];
      const col=cells.filter(cell=>cell.c===i&&cell.state===1).length===colClues[i];
      checks.push(row,col);
      clueRows[i].classList.toggle('complete',row);
      clueCols[i].classList.toggle('complete',col);
    }
    solved=checks.every(Boolean);
    for(const cell of cells){
      cell.node.dataset.state=cell.state;
      cell.node.textContent=cell.state===2?'×':'';
      cell.node.disabled=solved;
      cell.node.setAttribute('aria-label',`Row ${cell.r+1}, column ${cell.c+1}, ${cell.locked?'confirmed empty':['unmarked','filled','crossed out'][cell.state]}`);
    }
    panel.classList.toggle('restored',solved);
    status.textContent=solved?'Symbol match: '+matchLabel:'THERMAL MASK INCOMPLETE';
  }
  function pick(next){
    mode=next;fill.setAttribute('aria-pressed',String(mode===1));cross.setAttribute('aria-pressed',String(mode===2));
  }
  fill.addEventListener('click',()=>pick(1));cross.addEventListener('click',()=>pick(2));
  reset.addEventListener('click',()=>{for(const cell of cells) cell.state=cell.locked?2:0;pick(1);render();});
  render();
  return ()=>solved;
}
