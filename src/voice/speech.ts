import{findRefs,normalize}from'./parser';
export type MicState='off'|'waiting'|'listening'|'processing'|'ok'|'error';
export type Heard={text:string;confidence:number};
let speaking=false,token=0;
export function voiceSupported(){const w=window as any;return !!(w.SpeechRecognition||w.webkitSpeechRecognition)}
/** Escuta contínua. Junta os pedaços da frase e só responde depois de uma pausa de silêncio. */
export function listenContinuous(onState:(s:MicState)=>void,onHeard:(h:Heard)=>void):()=>void{
  const w=window as any,R=w.SpeechRecognition||w.webkitSpeechRecognition;
  if(!R){onState('error');return()=>{}}
  let active=true,r:any=null,fails=0,buf='',minC=1,timer:any=null;
  const clear=()=>{if(timer){clearTimeout(timer);timer=null}};
  const flush=()=>{timer=null;const text=buf.trim(),c=minC;buf='';minC=1;if(!text)return;onState('processing');onHeard({text,confidence:c})};
  const start=()=>{
    if(!active)return;
    r=new R();r.lang='pt-BR';r.continuous=true;r.interimResults=true;r.maxAlternatives=3;
    r.onstart=()=>onState('waiting');
    r.onspeechstart=()=>{onState('listening');clear()};
    r.onspeechend=()=>{if(buf.trim()&&!timer)timer=setTimeout(flush,1200)};
    r.onresult=(e:any)=>{
      fails=0;let pending=false;
      for(let i=e.resultIndex;i<e.results.length;i++){
        if(speaking)continue;
        const res=e.results[i];
        if(!res.isFinal){pending=true;continue}
        buf+=' '+res[0].transcript;minC=Math.min(minC,res[0].confidence||0.8);
      }
      clear();
      if(pending||!buf.trim())return;
      timer=setTimeout(flush,findRefs(normalize(buf)).length>=2?600:1200);
    };
    r.onerror=(e:any)=>{
      if(e.error==='not-allowed'||e.error==='service-not-allowed'){active=false;onState('error')}
      else if(e.error!=='no-speech'&&e.error!=='aborted')fails++;
    };
    r.onend=()=>{if(active)setTimeout(start,Math.min(200+fails*500,5000)+(speaking?500:0))};
    try{r.start()}catch{setTimeout(start,500)}
  };
  start();
  return()=>{active=false;clear();buf='';try{r.stop()}catch{}onState('off')};
}
export function speak(t:string,enabled=true){
  if(!enabled||!('speechSynthesis' in window))return;
  const my=++token;speaking=true;speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(t);u.lang='pt-BR';
  u.onend=u.onerror=()=>setTimeout(()=>{if(my===token)speaking=false},500);
  speechSynthesis.speak(u);
}
