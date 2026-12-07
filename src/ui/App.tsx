import{useEffect,useRef,useState}from'react';
import{Game,newGame,availableMoves,COLS,SUITS,RANKS,RANK_NAMES,SUIT_NAMES,Card}from'../engine/spider';
import{parseCommand,Command,COL_WORDS}from'../voice/parser';
import{listenContinuous,speak,voiceSupported,MicState,Heard}from'../voice/speech';
const SAVE='ps-save',STATS='ps-stats';
const stats=()=>({started:0,won:0,lost:0,best:0,bestTime:0,moves:0,byMode:{} as Record<string,number>,...JSON.parse(localStorage.getItem(STATS)||'{}')});
const bump=(f:(s:any)=>void)=>{const s=stats();f(s);localStorage.setItem(STATS,JSON.stringify(s))};
const name=(c:Card)=>`${RANK_NAMES[c.rank]} de ${SUIT_NAMES[c.suit]}`;
const MIC:Record<MicState,string>={off:'🎤 Desligado',waiting:'🎤 Aguardando',listening:'🔴 Escutando',processing:'⏳ Processando',ok:'✅ Reconhecido',error:'⚠️ Erro'};
export default function App(){
  const g=useRef<Game|null>(null);const[,tick]=useState(0);const re=()=>tick(n=>n+1);
  const[screen,setScreen]=useState<'menu'|'game'>('menu');const[suits,setSuits]=useState<1|2|3|4>(1);
  const[sel,setSel]=useState<{c:number;i:number}|null>(null);const[msg,setMsg]=useState('');
  const[mic,setMic]=useState<MicState>('off');const[heard,setHeard]=useState('');const[voice,setVoice]=useState(true);
  const[secs,setSecs]=useState(0);const[paused,setPaused]=useState(false);const pend=useRef<Command|null>(null);
  const say=(t:string)=>{setMsg(t);speak(t,voice)};
  const saved=!!localStorage.getItem(SAVE);
  useEffect(()=>{if(screen!=='game'||paused)return;const t=setInterval(()=>setSecs(s=>s+1),1000);return()=>clearInterval(t)},[screen,paused]);
  useEffect(()=>{if(g.current)localStorage.setItem(SAVE,JSON.stringify({g:g.current.serialize(),secs}))});
  const start=(n:1|2|3|4)=>{if(g.current&&!g.current.won&&g.current.state.moves>0)bump(s=>s.lost++);
    g.current=new Game(newGame(n));setSuits(n);setSecs(0);setSel(null);bump(s=>{s.started++;s.byMode[n]=(s.byMode[n]||0)+1});setScreen('game');say('Nova partida.')};
  const cont=()=>{const o=JSON.parse(localStorage.getItem(SAVE)!);g.current=Game.restore(o.g);setSecs(o.secs);setScreen('game')};
  const after=(r:any,ok:string)=>{
    if('error' in r){say(r.error);return}
    setSel(null);const G=g.current!;
    if(G.won){bump(s=>{s.won++;s.best=Math.max(s.best,G.state.score);s.bestTime=s.bestTime?Math.min(s.bestTime,secs):secs;s.moves+=G.state.moves});localStorage.removeItem(SAVE);say('Parabéns! Você venceu a partida!')}
    else say(r.info==='seq'?'Parabéns! Você completou uma sequência.':ok);re();
  };
  const doMove=(c:number,i:number,d:number)=>after(g.current!.move(c,i,d),'OK');
  const doDeal=()=>{const G=g.current!;const r=G.deal();after(r,'Distribuindo')};
  function run(cmd:Command){
    const G=g.current;if(!G)return;const s=G.state;
    switch(cmd.type){
      case'move':{
        const{from,to}=cmd;
        if(from.col<0||to.col<0)return say('Não consegui identificar a coluna. Repita o comando.');
        const f=s.cols[from.col];
        if(from.pos<1||from.pos>f.length)return say('Não existe uma carta nessa posição.');
        if(!f[from.pos-1].up){const u=f.findIndex(c=>c.up);return say(`${COLS[from.col]}${from.pos} está virada para baixo. Na coluna ${COLS[from.col]}, as cartas abertas começam na posição ${u+1}.`)}
        const t=s.cols[to.col];
        if(to.pos!==t.length&&to.pos!==t.length+1)return say(`Destino inválido. A coluna ${COLS[to.col]} termina na posição ${t.length}.`);
        return doMove(from.col,from.pos-1,to.col)}
      case'deal':return doDeal();
      case'undo':return say(G.undo()?'Movimento desfeito.':'Nada para desfazer.'),re();
      case'redo':return say(G.redo()?'Movimento refeito.':'Nada para refazer.'),re();
      case'restart':return start(suits);
      case'pause':setPaused(true);return say('Jogo pausado.');
      case'resume':setPaused(false);return say('Jogo continuado.');
      case'repeat':return say('Diga: origem A5, destino B6. Ou: distribuir cartas, desfazer, ler tabuleiro.');
      case'moves':{const m=availableMoves(s);return say(m.length?`Há ${m.length} movimentos. Por exemplo: origem ${COLS[m[0].c]}${m[0].i+1}, destino ${COLS[m[0].d]}${s.cols[m[0].d].length||1}.`:'Não há movimentos entre as colunas.'+(s.stock.length?' Tente distribuir cartas.':''))}
      case'ask-col':{const col=s.cols[cmd.col];if(!col)return say('Coluna inválida.');
        const up=col.filter(c=>c.up);return say(col.length?`Coluna ${COLS[cmd.col]}: ${col.length-up.length} ocultas e abertas: ${up.map(name).join(', ')}.`:`Coluna ${COLS[cmd.col]} vazia.`)}
      case'ask-card':{const c=s.cols[cmd.ref.col]?.[cmd.ref.pos-1];return say(!c?'Não existe uma carta nessa posição.':c.up?name(c):'Essa carta está virada para baixo.')}
      case'read':return say(s.cols.map((c,i)=>`${COLS[i]}: ${c.length?name(c.at(-1)!):'vazia'}`).join('. '));
      case'start':return start((cmd.n??suits) as 1|2|3|4);
      case'suits':return say('Para trocar os naipes, volte ao menu.');
      case'menu':return setScreen('menu');
      default:return say('Não entendi');
    }
  }
  function onHeard(h:Heard){
    setHeard(h.text);
    const cmd=parseCommand(h.text);
    if(cmd.type==='yes'&&pend.current){const p=pend.current;pend.current=null;return run(p)}
    if(cmd.type==='no'&&pend.current){pend.current=null;return say('Cancelado.')}
    if(cmd.type==='yes'||cmd.type==='no')return;
    if(screen==='menu'){
      if(cmd.type==='start')return start((cmd.n??suits) as 1|2|3|4);
      if(cmd.type==='suits'){setSuits(cmd.n as 1|2|3|4);return say(`${cmd.n} naipe${cmd.n>1?'s':''}.`)}
      if(cmd.type==='resume'&&saved)return cont();
      return say('No menu, diga: iniciar partida, continuar partida, ou de um a quatro naipes.');
    }
    if(cmd.type==='unknown')return say('Não entendi');
    if(cmd.type==='move'&&(cmd.weak||h.confidence<0.6)){pend.current=cmd;const{from,to}=cmd;return say(`Entendi origem ${COLS[from.col]}${from.pos}, destino ${COLS[to.col]}${to.pos}. Confirma?`)}
    run(cmd);
  }
  const handler=useRef<(h:Heard)=>void>(()=>{});handler.current=onHeard;
  const stopRef=useRef<(()=>void)|null>(null);const[on,setOn]=useState(false);
  const stopMic=()=>{stopRef.current?.();stopRef.current=null;setOn(false);setMic('off')};
  const toggleMic=()=>{if(on)return stopMic();stopRef.current=listenContinuous(setMic,h=>handler.current(h));setOn(true)};
  useEffect(()=>()=>stopRef.current?.(),[]);
  useEffect(()=>{if(voiceSupported()){stopRef.current=listenContinuous(setMic,h=>handler.current(h));setOn(true)}},[]);
  useEffect(()=>{if(mic==='error')setOn(false)},[mic]);
  const boardRef=useRef<HTMLDivElement>(null);const[dim,setDim]=useState({w:90,h:500});
  useEffect(()=>{const f=()=>{const top=boardRef.current?.getBoundingClientRect().top??150;setDim({w:(window.innerWidth-24)/10,h:window.innerHeight-top-8})};f();window.addEventListener('resize',f);return()=>window.removeEventListener('resize',f)},[screen,msg,heard,paused]);
  function click(c:number,i:number){
    if(!g.current||paused)return;const col=g.current.state.cols[c];
    if(sel){if(sel.c===c){setSel(null);return}doMove(sel.c,sel.i,c);return}
    if(i>=0&&col[i]?.up)setSel({c,i});
  }
  if(screen==='menu'){const st=stats();return(<div className="menu"><h1>♠ PACIÊNCIA SALVADOR ♥</h1><p>Spider Solitaire com comandos de voz</p>
    <p>Naipes: {[1,2,3,4].map(n=><button key={n} className={n===suits?'':'alt'} onClick={()=>setSuits(n as any)}>{n}</button>)}<br/>{['Fácil','Médio','Difícil','Especialista'][suits-1]}</p>
    <button disabled={!voiceSupported()} onClick={toggleMic}>{on?'🎤 Microfone ligado':'🎤 Ligar microfone'}</button> {MIC[mic]}
    <div className="msg">{heard&&`Ouvi: “${heard}” → `}{msg||'Diga: iniciar partida'}</div>
    <button onClick={()=>start(suits)}>Iniciar partida</button>{saved&&<button className="alt" onClick={cont}>Continuar partida</button>}
    <p>Partidas: {st.started} · Vitórias: {st.won} · Derrotas: {st.lost}<br/>Melhor pontuação: {st.best} · Menor tempo: {st.bestTime}s</p>
    <label><input type="checkbox" checked={voice} onChange={e=>setVoice(e.target.checked)}/> Respostas faladas</label>
    <details><summary>Ajuda</summary><p>Fale “Origem A5, destino B6”, “distribuir cartas”, “desfazer”, “ler tabuleiro”, “o que tem na coluna A”. Ou toque na carta e depois na coluna de destino. No menu, diga “iniciar partida”, “continuar partida” ou “dois naipes”. Para as letras E e F, prefira dizer “Elefante” e “Faca”. Reconhecimento de voz exige Chrome/Edge/Android e microfone.</p></details></div>)}
  const G=g.current!,s=G.state;
  return(<div><div className="bar"><b>Pontos {s.score}</b><span>Mov. {s.moves}</span><span>⏱ {Math.floor(secs/60)}:{String(secs%60).padStart(2,'0')}</span><span>Seq. {s.done}/8</span><div className="stock" onClick={doDeal} title="Distribuir cartas">{Array.from({length:Math.ceil(s.stock.length/10)},(_,k)=><div key={k} className="pile"/>)}<span>{s.stock.length?`${s.stock.length} cartas`:'Monte vazio'}</span></div><span>{MIC[mic]}</span></div>
    <div className="bar"><button disabled={!voiceSupported()} onClick={toggleMic}>{on?'🎤 Microfone ligado (tocar p/ desligar)':'🎤 Ligar microfone'}</button><button className="alt" onClick={doDeal}>Distribuir</button><button className="alt" onClick={()=>{G.undo();re()}}>Desfazer</button><button className="alt" onClick={()=>{G.redo();re()}}>Refazer</button><button className="alt" onClick={()=>setPaused(!paused)}>{paused?'Continuar':'Pausar'}</button><button className="alt" onClick={()=>start(suits)}>Reiniciar</button><button className="alt" onClick={()=>setScreen('menu')}>Menu</button></div>
    {!voiceSupported()&&<div className="msg">Seu navegador não suporta reconhecimento de voz. Use toque/mouse ou abra no Chrome.</div>}
    <div className="msg">{heard&&`Ouvi: “${heard}” → `}{msg}</div>
    <div className="board" ref={boardRef} style={{['--w' as any]:`${dim.w}px`,...(paused?{visibility:'hidden' as const}:{})}}>{s.cols.map((col,c)=>{
      const H=dim.w*1.4,su0=dim.w*.35,sd0=dim.w*.16;
      const need=col.reduce((a,k,i)=>i<col.length-1?a+(k.up?su0:sd0):a,0);
      const f=Math.max(Math.min(1,need>0?(dim.h-H-40)/need:1),.28),su=su0*f,sd=sd0*f;
      return(<div key={c} className="col" onClick={()=>click(c,-1)}><b><u>{COLS[c]}</u> <i>{COL_WORDS[c]}</i></b>
        {col.map((k,i)=>{const p=col[i-1],step=p?(p.up?su:sd):0;
          return(<div key={k.id} onClick={e=>{e.stopPropagation();click(c,i)}} style={{marginTop:i?step-H:0,['--s' as any]:`${su}px`}} className={`card ${k.up?(k.suit===1||k.suit===2?'red':''):'down'} ${sel&&sel.c===c&&i>=sel.i?'sel':''}`}>{RANKS[k.rank]}{SUITS[k.suit]}<span className="lab">{dim.w<70?`${COLS[c]}${i+1}`:`${COL_WORDS[c]} ${i+1}`}</span></div>)})}</div>)})}</div></div>);
}
