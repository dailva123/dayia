
const $=s=>document.querySelector(s);
const app=$('#app');
const KEY='meucoreano2';
const DEF={diag:null,skill:null,self:[],srs:{},days:[],m:{},vlv:1};
let st;try{st=Object.assign({},DEF,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){st=Object.assign({},DEF)}
if(!st.m)st.m={};if(!st.rv)st.rv={};
const GS=(window.google&&google.script&&google.script.run)?google.script.run:null;
if(GS)document.body.classList.add('audio');
let syncT=null;
function save(){st.ts=Date.now();try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}
 if(GS){clearTimeout(syncT);syncT=setTimeout(()=>{GS.withFailureHandler(()=>{}).saveState(JSON.stringify(st))},1500)}}
/* --- áudio (ElevenLabs pelo Apps Script) --- */
const AUD={},LSA='mcA5:',pend={},URLS={};let curAudio=null,curEl=null;
function audUrl(t,b){if(URLS[t])return URLS[t];try{const bin=atob(b),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);URLS[t]=URL.createObjectURL(new Blob([u],{type:'audio/mpeg'}))}catch(e){URLS[t]='data:audio/mpeg;base64,'+b}return URLS[t]}
const norm=t=>String(t).replace(/\s*\(.*?\)\s*/g,' ').trim();
/* frases que a voz lia errado: manda a escrita do jeito que se fala */
const FALA_FIX={'밥 먹었어?':'밤 머거써?','밥 먹었어':'밤 머거써','밥 먹었어요?':'밤 머거써요?','밥 먹었습니까?':'밤 머걷씀니까?','먹었어?':'머거써?','먹었어':'머거써'};
const FALA=t=>FALA_FIX[String(t).trim()]||t;
function audGet(t){t=FALA(t);if(AUD[t])return AUD[t];try{const v=localStorage.getItem(LSA+t);if(v){AUD[t]=v;return v}}catch(e){}return null}
function audPut(t,b){t=FALA(t);AUD[t]=b;try{localStorage.setItem(LSA+t,b)}catch(e){try{Object.keys(localStorage).filter(k=>k.indexOf(LSA)===0).slice(0,40).forEach(k=>localStorage.removeItem(k));localStorage.setItem(LSA+t,b)}catch(e2){}}}
function fetchAud(t,cb,slow){t=FALA(t);const k=slow?t+'|lento':t;if(pend[k]){pend[k].push(cb);return}pend[k]=[cb];
 GS.withSuccessHandler(b=>{audPut(k,b);const c=pend[k];delete pend[k];c.forEach(f=>f&&f(b))}).withFailureHandler(()=>{if(!fetchAud._r)fetchAud._r={};if(!fetchAud._r[k]){fetchAud._r[k]=1;setTimeout(()=>{GS.withSuccessHandler(b=>{audPut(k,b);const c=pend[k]||[];delete pend[k];c.forEach(f=>f&&f(b))}).withFailureHandler(()=>{const c=pend[k]||[];delete pend[k];c.forEach(f=>f&&f(null))}).getAudio(t,!!slow)},2500);return}const c=pend[k];delete pend[k];c.forEach(f=>f&&f(null))}).getAudio(t,!!slow)}
let lastTap={t:'',at:0};
function sayTap(t,el){const n=norm(t),now=Date.now(),dbl=lastTap.t===n&&now-lastTap.at<800;lastTap={t:n,at:dbl?0:now};say(t,el,!!st.slow||dbl)}
function renderSlow(){const b=$('#slowBtn');if(b)b.setAttribute('aria-pressed',st.slow?'true':'false')}
$('#slowBtn').onclick=()=>{st.slow=!st.slow;save();renderSlow();toast(st.slow?'🐢 Modo devagar ligado':'Voz no ritmo normal')};
/* letras e sílabas soltas: a voz do celular (coreana) fala o som exato; a voz da internet erra sílaba sozinha */
const JCON='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',JVOG='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const jamoSil=t=>[...t].map(c=>{const i=JCON.indexOf(c);if(i>=0)return String.fromCharCode(0xAC00+i*588);const v=JVOG.indexOf(c);if(v>=0)return String.fromCharCode(0xAC00+11*588+v*28);return c}).join('');
let VOZKO=null;function vozKo(){if(!('speechSynthesis' in window))return null;if(VOZKO)return VOZKO;const vs=speechSynthesis.getVoices().filter(v=>/^ko/i.test(v.lang));VOZKO=vs.find(v=>/google|yuna|heami|sun-?hi|natural/i.test(v.name))||vs[0]||null;return VOZKO}
try{if('speechSynthesis' in window){speechSynthesis.getVoices();speechSynthesis.onvoiceschanged=()=>{VOZKO=null;vozKo()}}}catch(e){}
function falaCurta(t,el,slow){const v=vozKo();if(!v)return false;try{if(curAudio){curAudio.onpause=null;curAudio.pause()}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.voice=v;u.lang=v.lang;u.rate=slow?0.6:0.8;if(el){el.classList.add('on');u.onend=u.onerror=()=>el.classList.remove('on')}speechSynthesis.speak(u);return true}catch(e){return false}}
function say(t,el,slow){if(!GS||!t)return;t=norm(t);if(/^[ㄱ-ㅣ가-힣]{1,2}$/.test(t)){t=jamoSil(t);if(falaCurta(t,el,slow))return}const k=slow?t+'|lento':t;
 const play=b=>{try{if(curAudio){curAudio.onpause=null;curAudio.pause()}if(curEl)curEl.classList.remove('on');const a=new Audio();a.preload='auto';a.src=audUrl(k,b);curAudio=a;curEl=el||null;if(el)el.classList.add('on');const off=()=>{if(el)el.classList.remove('on')};a.onended=off;a.onpause=off;a.onerror=off;const go=()=>{a.currentTime=0;a.play().catch(off)};if(a.readyState>=3)go();else a.addEventListener('canplaythrough',go,{once:true});a.load()}catch(e){}};
 const c=audGet(k);if(c)return play(c);
 if(el)el.classList.add('loading');
 fetchAud(t,b=>{if(el)el.classList.remove('loading');if(b)play(b);else toast('O áudio está demorando. Toque de novo em alguns segundos 🔊')},slow)}
let pfT=null,pfQ=[],pfBusy=0;
function pump(){while(pfBusy<2&&pfQ.length){const t=pfQ.shift();pfBusy++;fetchAud(t,()=>{pfBusy--;pump()})}}
const KOSEL='.blk,.opt.ko,.piece,.k2,.kw b,.final,.sentence,td.ko,.decomp .last,.mstep .ko,.answer,.note-item .k,.item .k,.bub .k,.vchips button,.card .big,.ko-tap';
function koText(el){const c=el.cloneNode(true);c.querySelectorAll('small,.snd,.tr,.who,.slot').forEach(x=>x.remove());const t=(c.textContent||'').replace(/[^\uAC00-\uD7A3\u3131-\u318E\s]/g,' ').replace(/\s+/g,' ').trim();return /[\uAC00-\uD7A3]/.test(t)?t:''}
document.addEventListener('click',e=>{if(e.target.closest('[data-say]'))return;const el=e.target.closest(KOSEL);if(!el||!app.contains(el))return;if(LP.abriu){LP.abriu=false;return}const t=koText(el);if(t){sayTap(t,null);if(meanOk(el))dicaSegurar()}},true);
/* significado só quando a pessoa pedir: segurar o dedo em cima do coreano */
const LP={t:null,abriu:false,x:0,y:0};
document.addEventListener('pointerdown',e=>{const el=e.target.closest(KOSEL);if(!el||!app.contains(el)||e.target.closest('[data-say]'))return;LP.x=e.clientX;LP.y=e.clientY;clearTimeout(LP.t);LP.t=setTimeout(()=>{const t=koText(el);if(t){LP.abriu=true;showMean(t);if(navigator.vibrate)try{navigator.vibrate(15)}catch(x){}}},480)},true);
['pointerup','pointercancel'].forEach(ev=>document.addEventListener(ev,()=>clearTimeout(LP.t),true));
document.addEventListener('pointermove',e=>{if(Math.abs(e.clientX-LP.x)+Math.abs(e.clientY-LP.y)>12)clearTimeout(LP.t)},true);
document.addEventListener('contextmenu',e=>{if(e.target.closest(KOSEL)&&app.contains(e.target))e.preventDefault()},true);
function dicaSegurar(){try{const n=+(localStorage.getItem('mc_dica_seg')||0);if(n>=3)return;localStorage.setItem('mc_dica_seg',n+1)}catch(x){return}setTimeout(()=>toast('Dica: segure o dedo no coreano para ver o significado 📖'),700)}
function prefetch(){if(!GS)return;clearTimeout(pfT);pfT=setTimeout(()=>{const a=[...document.querySelectorAll('[data-say]')].map(e=>norm(e.dataset.say)).concat([...app.querySelectorAll(KOSEL)].map(koText));pfQ=[...new Set(a)].filter(t=>t&&!audGet(t)&&!pend[t]).slice(0,24);pump()},400)}
if(GS)new MutationObserver(prefetch).observe(app,{childList:true,subtree:true});
const MIC='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9.5" cy="7.6" r="3.4" fill="currentColor"/><path d="M5.6 8.4C5.3 4.9 7.2 2.6 9.6 2.6s4.3 2.1 4 5.6c-.1 1.4-.5 2.6-1 3.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M3 21c.5-3.9 3.1-6.2 6.5-6.2 1.1 0 2.1.2 3 .7" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><rect x="15.4" y="10.6" width="3.6" height="6" rx="1.8" fill="currentColor"/><path d="M14 14.8a3.2 3.2 0 0 0 6.4 0M17.2 18v2.6M15.6 20.6h3.2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
const FSP={"커피 주세요": "Um café, por favor (educado)", "커피 줘": "Me dá um café (íntimo)", "커피 내놔": "Passa o café! (grosseiro)", "밥 먹었어?": "Já comeu? (íntimo)", "식사하셨습니까?": "O(a) senhor(a) já fez a refeição? (formal, com respeito)", "밥 먹었습니까?": "Já comeu? (formal, mas estranho entre amigas)", "처음 뵙겠습니다": "Prazer em conhecê-lo (formal)", "반가워": "Prazer! / Que bom te ver (íntimo)", "안녕": "Oi / Tchau (íntimo)", "죄송합니다": "Peço desculpas (formal)", "미안해": "Desculpa (íntimo)", "미안": "Foi mal (bem íntimo)", "잘 가": "Tchau, vai com cuidado (íntimo)", "안녕히 가십시오": "Vá em paz (formal, para quem vai embora)", "안녕히 계세요": "Fique em paz (educado, dito por quem vai embora)", "얼마예요?": "Quanto custa? (educado)", "얼마야?": "Quanto é? (íntimo)", "얼마냐?": "Quanto é, hein? (rude)", "네": "Sim (educado/formal)", "응": "É, sim (íntimo)", "어": "Hã, é (bem íntimo)", "할아버지께서 주무세요": "O vovô está dormindo (com respeito)", "할아버지가 자요": "O vovô dorme (educado, sem respeito ao avô)", "할아버지가 자": "O vovô dorme (íntimo)", "식사하셨어요?": "O senhor já fez a refeição? (com respeito)", "밥 먹었어요?": "Já comeu? (educado, simples demais para o chefe)", "연세가 어떻게 되세요?": "Qual é a idade da senhora? (com respeito)", "몇 살이야?": "Quantos anos você tem? (íntimo)", "나이가 몇 살이에요?": "Quantos anos você tem? (educado, simples demais)", "성함이 어떻게 되세요?": "Qual é o seu nome? (com respeito)", "이름이 뭐야?": "Qual é o seu nome? (íntimo)", "이름이 뭐예요?": "Qual é o seu nome? (educado)", "아버지께서 집에 계세요": "Meu pai está em casa (com respeito)", "아버지가 집에 있어": "O pai está em casa (íntimo)", "아빠가 집에 있다": "O papai está em casa (escrita, sem respeito)", "어머님, 이거 드세요": "Sogra, coma isto, por favor (com respeito)", "엄마, 이거 먹어": "Mãe, come isso (íntimo)", "이거 먹어요": "Come isto (educado, sem respeito)"};
let PTM=null;function ptOf(k){if(!PTM){PTM=new Map();const add=(a,b)=>{if(a&&b){const n=String(a).replace(/[.!?…\s]+$/,'').trim();if(!PTM.has(n))PTM.set(n,b)}};Object.entries(FSP).forEach(([a,b])=>add(a,b));DL.forEach(x=>x.l.forEach(y=>add(y[1],y[2])));S.forEach(x=>(x.a||[]).forEach(a=>add(a,x.pt)));W.forEach(w=>add(w.k,w.m));DRX.forEach(x=>add(x[0],x[1]));FR.forEach(x=>{add(x.k,x.m);add(x.ex,x.ept)});FP.forEach(r=>r.slice(1).forEach(x=>add(x,r[0])))}return PTM.get(String(k).replace(/[.!?…\s]+$/,'').trim())}
function revealPt(root){(root||document).querySelectorAll('.opt.ko').forEach(b=>{if(b.querySelector('.opt-pt'))return;const t=ptOf(b.dataset.a||b.dataset.o||b.textContent);if(t)b.insertAdjacentHTML('beforeend',`<span class="opt-pt">${t}</span>`)})}
/* ===== Significado: toque no coreano e veja a frase explicada palavra por palavra ===== */
const COMMON='나|eu (íntimo);저|eu (educado);제가|eu (educado, antes de 가);내가|eu (íntimo, antes de 가);너|você (íntimo);제|meu, minha (educado);내|meu, minha (íntimo);우리|nós, nosso(a);당신|você (casais, ou escrita);이|este, esta;그|esse, essa · ele;이거|isto;그거|isso;저거|aquilo;이건|isto (tópico);그건|isso (tópico);것|coisa;거|coisa (fala);뭐|o quê;뭔데|o que é?;왜|por quê;어디|onde;언제|quando;누구|quem;누가|quem (sujeito);어떻게|como;얼마|quanto;얼마나|quanto, quão;몇|quantos;진짜|de verdade;정말|realmente;너무|demais, muito;좀|um pouco (suaviza o pedido);조금|um pouco;많이|muito;다|tudo;안|não (antes do verbo);못|não consigo (antes do verbo);또|de novo;더|mais;같이|juntos;그냥|só, simplesmente;지금|agora;오늘|hoje;내일|amanhã;어제|ontem;아직|ainda;벌써|já;이미|já;빨리|rápido;천천히|devagar;잘|bem;꼭|sem falta;제발|por favor (implorando);근데|mas, aliás;그런데|mas, aliás;그래서|por isso;그럼|então;그리고|e;하지만|mas;그래도|mesmo assim;그래|tá bom, é;아|ah;아이고|ai, nossa;헐|caramba;응|sim (íntimo);아니|não (íntimo);여기|aqui;거기|aí;저기|lá;집|casa;사람|pessoa;말|fala, palavra;일|trabalho;아침|manhã · café da manhã;점심|almoço · meio-dia;저녁|noite · jantar;때|hora, quando;때문에|por causa de;동안|durante;전|antes;후|depois;다음|próximo(a);처음|primeira vez;혹시|por acaso;계속|sem parar;다시|de novo;먼저|primeiro;이제|agora (a partir de agora);항상|sempre;가끔|às vezes;있다|ter, estar, haver;없다|não ter, não haver;하다|fazer;되다|tornar-se, dar certo;싶다|querer (depois de -고);말다|parar, não fazer (마세요 = não faça);주다|dar · fazer algo para alguém;드리다|dar (com respeito);보다|ver · do que;가다|ir;오다|vir;먹다|comer;마시다|beber;알다|saber;모르다|não saber;좋다|ser bom, gostar;싫다|não gostar;괜찮다|estar tudo bem;미안하다|sentir muito, desculpar-se;고맙다|agradecer;감사하다|agradecer (formal);죄송하다|pedir desculpas (formal);이다|ser;아니다|não ser;같다|parecer, ser igual;말하다|falar;보내다|mandar;기다리다|esperar;만나다|encontrar;사다|comprar;살다|viver, morar;자다|dormir;일하다|trabalhar;공부하다|estudar;좋아하다|gostar de;사랑하다|amar;생각하다|pensar;생각|pensamento, ideia;걱정|preocupação;결혼|casamento;회사|empresa;친구|amigo(a);엄마|mãe;아빠|pai;언니|irmã mais velha (de mulher);오빠|irmão mais velho (de mulher);동생|irmão(ã) mais novo(a);할머니|avó;할아버지|avô;선생님|professor(a), doutor(a);팀장님|chefe da equipe;부장님|gerente, diretor;회의|reunião;돈|dinheiro;밥|arroz, comida;물|água;시간|tempo, hora;오랜만|faz tempo;혼자|sozinho(a);모두|todos;다들|todo mundo;서로|um ao outro;가지다|pegar, ter, segurar;가져오다|trazer;가져가다|levar;데리다|ficar junto de alguém (데리고 = levando alguém);찾다|procurar, achar;받다|receber;읽다|ler;쓰다|escrever, usar;듣다|ouvir;걸리다|levar (tempo) · pegar (doença);수|possibilidade (em -(으)ㄹ 수 있다 = conseguir);게|coisa (= 것이) · ou final de promessa;요즘|ultimamente;달|mês · lua;번|vez · número;열|dez · febre;원|won (dinheiro coreano);중|meio, durante, entre;잠|sono;감기|resfriado;약|remédio;진행|andamento;관심|interesse;최선|o melhor (최선을 다하다 = fazer o possível);일요일|domingo;월요일|segunda-feira;토요일|sábado;금요일|sexta-feira;한|um (antes de contador);두|dois (antes de contador);세|três (antes de contador);석|três (antes de 달);화|raiva (화를 내다 = ficar bravo);카드|cartão;분|minuto · pessoa (com respeito);시|hora (no relógio);삼십|trinta;이십|vinte;십|dez;백|cem;천|mil;만|dez mil · só;그게|isso (sujeito);다른|outro(a);잠깐|um momento;팀|equipe;퍼센트|por cento;교환하다|trocar;체크카드|cartão de débito;부치다|despachar (mala);탑승|embarque;음식|comida;음료|bebida;밤|noite;원룸|quitinete;따로|separado;지난주|semana passada;다음 주|semana que vem;번호|número;도착하다|chegar;프로젝트|projeto;귀사|sua empresa (formal);비전|visão;새로운|novo(a);새롭다|ser novo;김치찌개|ensopado de kimchi;역|estação;지하철|metrô;걸어가다|ir a pé;년|ano;그렇게|assim, desse jeito;이렇게|assim, deste jeito;생기다|surgir · ter aparência;정신|mente, juízo;종일|o dia todo;하루|um dia;완전|totalmente;짜증|irritação;에이|ah, qual é;길|caminho, rua · trânsito;계산하다|pagar a conta;데이|Day;체크아웃|check-out;열한|onze;끝|fim, ponta;해야|precisa fazer (해야 하다/돼요);가야|precisa ir;옷|roupa;사이즈|tamanho;맞다|servir, estar certo;틀리다|estar errado;크다|ser grande;작다|ser pequeno;많다|ser muito;적다|ser pouco;아프다|doer, estar doente;바쁘다|estar ocupado(a);힘들다|ser difícil, cansativo;어렵다|ser difícil;쉽다|ser fácil;예쁘다|ser bonita;재미있다|ser divertido;맛있다|ser gostoso;정도|mais ou menos;쯤|por volta de';
const PART=[['께서','sujeito, com respeito (substitui 이/가)'],['에서','onde a ação acontece · de onde vem'],['에게','para alguém'],['한테','para alguém (fala do dia a dia)'],['까지','até'],['부터','desde, a partir de'],['보다','do que (comparação)'],['처럼','como, igual a'],['이랑','com (fala do dia a dia)'],['하고','com, e'],['밖에','só (com frase negativa)'],['마다','cada'],['으로','de/com/para: transporte, ferramenta, direção'],['로','de/com/para: transporte, ferramenta, direção'],['랑','com (fala do dia a dia)'],['께','para alguém, com respeito'],['은','tópico: o assunto da frase'],['는','tópico: o assunto da frase'],['이','sujeito: quem faz ou quem "é"'],['가','sujeito: quem faz ou quem "é"'],['을','objeto: o que recebe a ação'],['를','objeto: o que recebe a ação'],['도','também'],['만','só, apenas'],['의','de (posse)'],['에','para (destino) · em (lugar, horário)'],['요','deixa a fala educada']];
const COP=[['이에요','é (educado)'],['예요','é (educado)'],['입니다','é (formal)'],['입니까','é? (formal)'],['이야','é (íntimo)'],['야','é (íntimo) · ou chamando alguém'],['이세요','é (com respeito)'],['세요','é (com respeito)']];
let MD=null;
function mdict(){if(MD)return MD;MD=new Map();const add=(k,m)=>{k=String(k||'').replace(/[.!?…,]/g,'').trim();if(k&&m&&!MD.has(k))MD.set(k,m)};
 W.forEach(w=>add(w.k,w.m));COMMON.split(';').forEach(p=>{const[k,m]=p.split('|');add(k,m)});DL.forEach(x=>(x.kw||[]).forEach(k=>add(k[0],k[1])));
 S.forEach(x=>(x.b||[]).forEach(b=>add(b[0],b[3])));VB.forEach(v=>add(v.res,v.m));DRX.forEach(x=>add(x[0],x[1]));FR.forEach(x=>add(x.k,x.m));FRW.split(';').forEach(p=>{const[k,m]=p.split('|');add(k,m)});return MD}
const fin=ch=>ch&&/[가-힣]/.test(ch)?decompose(ch)[2]:'';
const ini=ch=>ch&&/[가-힣]/.test(ch)?decompose(ch)[0]:'';
function endInfo(t){t=t.replace(/[?!.]/g,'');const n=t.length,p=i=>t[n-i],F=i=>fin(t[n-i]);
 if(/습니다$|니다$/.test(t))return F(4)==='ㅆ'||(t.endsWith('니다')&&F(3)==='ㅆ')?'passado · formal':(t.endsWith('겠습니다')?'vou fazer · formal':'presente · formal');
 if(/습니까$|니까$/.test(t)&&(F(3)==='ㅂ'||t.endsWith('습니까')))return 'pergunta · formal';
 if(/셨어요$|셨어$/.test(t))return 'passado · com respeito';
 if(/세요$/.test(t))return 'com respeito (ou pedindo com educação)';
 if(/시죠$|시지요$/.test(t))return 'sugestão · com respeito';
 if(/게요$/.test(t)&&F(3)==='ㄹ')return 'promessa: "eu vou…" · educado';
 if(/게$/.test(t)&&F(2)==='ㄹ')return 'promessa: "eu vou…" · íntimo';
 if(/까요$/.test(t)&&F(3)==='ㄹ')return 'convite: "vamos…?" · educado';
 if(/까$/.test(t)&&F(2)==='ㄹ')return 'convite: "vamos…?" · íntimo';
 if(/다며$|대요$|래요$|다면서$/.test(t))return '"disseram que…"';
 if(/거예요$|거야$|겁니다$/.test(t))return 'futuro ("vai…")';
 if(/잖아요$|잖아$/.test(t))return '"você sabe que…"';
 if(/네요$/.test(t))return 'surpresa ("nossa, …!")';
 if(/데요$|데$/.test(t)&&['ㄴ','ㅆ'].includes(F(t.endsWith('데요')?3:2))||/는데요?$/.test(t))return 'dá contexto ("é que…")';
 if(/지만$/.test(t))return 'mas';
 if(/서$/.test(t)&&n>=2)return 'porque';
 if(/니까$/.test(t))return 'porque, já que';
 if(/면$/.test(t)&&n>=2)return 'se';
 if(/고$/.test(t)&&n>=2)return 'e (junta com a próxima ação)';
 if(/지$|죠$/.test(t))return '"né?"';
 if(/자$/.test(t)&&n>=2)return '"vamos…" (íntimo)';
 if(/있어요$|있어$|있습니다$|있어요\?$/.test(t))return 'presente · '+(t.endsWith('니다')?'formal':t.endsWith('요')?'educado':'íntimo');
 if(/요$/.test(t))return F(3)==='ㅆ'||F(2)==='ㅆ'?'passado · educado':'presente · educado';
 if(F(2)==='ㅆ')return 'passado · íntimo';
 if(/다$/.test(t))return 'forma do dicionário';
 const v=decompose(t[n-1])[1];if(['ㅓ','ㅏ','ㅐ','ㅕ','ㅘ','ㅝ','ㅙ','ㅚ'].includes(v)&&!fin(t[n-1]))return 'presente · íntimo';
 return ''}
function verbOf(t,d){let best=null,bs=-1;for(const[k,m]of d){if(!k.endsWith('다')||k.length<2||k.includes(' ')||k.endsWith('니다'))continue;const r=k.slice(0,-1);let ok=false;
 if(t.startsWith(r)&&t.length>r.length)ok=true;
 else if(r.endsWith('하')&&r.length>=2&&t.startsWith(r.slice(0,-1))&&'해했할합하한'.includes(t[r.length-1]||''))ok=true;
 else if(r.length>=2&&t.startsWith(r.slice(0,-1))&&t.length>=r.length&&ini(t[r.length-1])===ini(r[r.length-1])&&(['','ㄹ','ㅆ','ㄴ','ㅂ'].includes(fin(t[r.length-1]))||fin(t[r.length-1])===fin(r[r.length-1])))ok=true;
 else if(r.length===1&&t.length<=3&&ini(t[0])===ini(r)&&decompose(t[0])[1]===decompose(r)[1]&&['','ㄹ','ㅆ','ㄴ','ㅂ'].includes(fin(t[0])))ok=true;
 if(ok){const sc=r.length+(t.startsWith(r)?0.5:0);if(sc>bs){bs=sc;best=[k,m]}}}return best}
function explainTok(t,d){const c=t.replace(/[?!.,…~]/g,'');if(!c)return null;
 if(d.has(c))return{w:t,m:d.get(c)};
 const EO={'고':'final -고: e (junta duas ações)','서':'final -아서/어서: porque','면':'final "-(으)면": se, quando','지만':'final "-지만": mas','세요':'final "-(으)세요": pedido gentil ou com respeito','습니다':'final formal','어요':'final educado (presente)','아요':'final educado (presente)','해요':'final educado de 하다'};if(EO[c])return{w:t,tags:[EO[c]]};
 const pa=PART.find(p=>p[0]===c);if(pa)return{w:t,tags:['partícula: '+pa[1]]};
 for(const[s,e]of COP){if(c.endsWith(s)&&c.length>s.length){const b=c.slice(0,-s.length);if(d.has(b))return{w:t,m:d.get(b),tags:[s+' = '+e]}}}
 for(const[s,e]of PART){if(c.endsWith(s)&&c.length>s.length){const b=c.slice(0,-s.length);if(d.has(b))return{w:t,m:d.get(b),tags:[s+' = '+e]};
  for(const[s2,e2]of PART){if(b.endsWith(s2)&&b.length>s2.length&&d.has(b.slice(0,-s2.length)))return{w:t,m:d.get(b.slice(0,-s2.length)),tags:[s2+' = '+e2,s+' = '+e]}}}}
 const nm=c.match(/^([\d.,]+[%만천]?)(.*)$/);if(nm){const rest=nm[2]?explainTok(nm[2],d):null;return{w:t,m:nm[1]+(rest&&rest.m?' '+rest.m:(nm[2]?' '+nm[2]:'')),tags:rest&&rest.tags||[]}}
 const v=verbOf(c,d);if(v){const e=endInfo(c);return{w:t,m:v[0]+' · '+v[1],tags:e?[e]:[]}}
 for(const[s,e]of PART){if(c.endsWith(s)&&c.length>s.length&&s.length>=2)return{w:t,tags:[s+' = '+e]}}
 const e=endInfo(c);return{w:t,tags:e?['final: '+e]:[]}}
const COMBO=[['가지고','오','가지고 오다 = trazer','pegar + vir = trazer'],['가지고','가','가지고 가다 = levar','pegar + ir = levar'],['데리고','오','데리고 오다 = trazer alguém','levar junto + vir'],['데리고','가','데리고 가다 = levar alguém','levar junto + ir']];
function comboOf(a,b,d){if(!b)return null;const ca=a.replace(/[?!.,…~]/g,''),cb=b.replace(/[?!.,…~]/g,'');const e=endInfo(cb);
 for(const[x,y,m,lit]of COMBO)if(ca===x&&cb.startsWith(y))return{w:a+' '+b,m,tags:[lit].concat(e?[e]:[])};
 if(ca.endsWith('고')&&ca.length>1){const v=verbOf(ca,d)||(d.has(ca.slice(0,-1)+'다')?[ca.slice(0,-1)+'다',d.get(ca.slice(0,-1)+'다')]:null);const pm=v?String(v[1]).split(/[,·(]/)[0].trim():'';const inf=pm||ca;const ger=pm?pm.split(' ').map((w,i)=>i?w:w.replace(/ar$/,'ando').replace(/er$/,'endo').replace(/ir$/,'indo').replace(/or$/,'ondo')).join(' '):ca;
  if(cb.startsWith('싶'))return{w:a+' '+b,m:'querer '+inf,tags:['-고 싶다 = querer'].concat(e?[e]:[])};
  if(cb.startsWith('있')||cb.startsWith('계'))return{w:a+' '+b,m:'estar '+ger+' (agora)',tags:['-고 있다 = estar fazendo agora'].concat(e?[e]:[])}}
 return null}

const SI={'ㄱ':'g','ㄲ':'kk','ㄴ':'n','ㄷ':'d','ㄸ':'tt','ㄹ':'r','ㅁ':'m','ㅂ':'b','ㅃ':'pp','ㅅ':'s','ㅆ':'ss','ㅇ':'','ㅈ':'j','ㅉ':'jj','ㅊ':'tch','ㅋ':'k','ㅌ':'t','ㅍ':'p','ㅎ':'h'};
const SV={'ㅏ':'a','ㅐ':'e','ㅑ':'ia','ㅒ':'ie','ㅓ':'ó','ㅔ':'e','ㅕ':'ió','ㅖ':'ie','ㅗ':'o','ㅘ':'wa','ㅙ':'we','ㅚ':'we','ㅛ':'io','ㅜ':'u','ㅝ':'wó','ㅞ':'we','ㅟ':'wi','ㅠ':'iu','ㅡ':'u','ㅢ':'ui','ㅣ':'i'};
const SF={'ㄱ':'k','ㄲ':'k','ㄳ':'k','ㄴ':'n','ㄵ':'n','ㄶ':'n','ㄷ':'t','ㄹ':'l','ㄺ':'k','ㄻ':'m','ㄼ':'l','ㄽ':'l','ㄾ':'l','ㄿ':'p','ㅀ':'l','ㅁ':'m','ㅂ':'p','ㅄ':'p','ㅅ':'t','ㅆ':'t','ㅇ':'ng','ㅈ':'t','ㅊ':'t','ㅋ':'k','ㅌ':'t','ㅍ':'p','ㅎ':'t'};
function sylSom(ch){const[a,b,c]=decompose(ch);let i=SI[a]||'',v=SV[b]||'';if(a==='ㅅ'&&(b==='ㅣ'||b==='ㅟ'))i='x';if(a==='ㄱ'&&/^[ei]/.test(v))i='gu';return i+v+(c?SF[c]||'':'')}
function sylRows(t){const cs=[...t].filter(c=>/[가-힣]/.test(c));if(!cs.length||cs.length>40)return '';
 return `<div class="msyl"><b style="font-size:13px;color:var(--muted)">🔤 Sílaba por sílaba</b><div class="msyl-g">${cs.map(ch=>{const[a,b,c]=decompose(ch);return `<span class="msy" data-say="${ch}"><b class="ko">${ch}</b><i>${sylSom(ch)}</i><small>${a}${a==='ㅇ'?'(mudo)':''}+${b}${c?'+'+c:''}</small></span>`}).join('')}</div><p class="hint" style="font-size:11.5px;margin-top:4px">Som de cada sílaba sozinha. Na fala corrida algumas se juntam (ex.: 했어 soa "héçó").</p></div>`}
function showMean(txt){const d=mdict();const t=txt.trim();if(!t)return;const pt=ptOf(t);
 const toks=t.split(/\s+/),rows=[];for(let i=0;i<toks.length;i++){const cmb=comboOf(toks[i],toks[i+1],d);if(cmb){rows.push(cmb);i++;continue}const two=i+1<toks.length?toks[i]+' '+toks[i+1]:'';if(two&&d.has(two.replace(/[?!.,]/g,''))){rows.push({w:two,m:d.get(two.replace(/[?!.,]/g,''))});i++;continue}const r=explainTok(toks[i],d);if(r)rows.push(r)}
 let el=document.getElementById('mean');if(!el){el=document.createElement('div');el.id='mean';el.className='mean';document.body.appendChild(el);el.addEventListener('click',e=>{if(e.target===el||e.target.closest('.mx'))el.hidden=true})}
 el.innerHTML=`<div class="mean-card" role="dialog" aria-label="Significado"><div class="row" style="justify-content:space-between;align-items:center"><b style="font-size:13px;color:var(--muted)">📖 O que significa</b><button class="mx btn small" aria-label="Fechar">✕</button></div>
 <div class="mk">${esc(t)} ${snd(t)}</div>${pt?`<div class="mpt">${esc(pt)}</div>`:''}${sylRows(t)}
 ${rows.length>1||!pt?`<div class="mrows">${rows.map(r=>`<div class="mrow"><span class="mw">${esc(r.w)} ${snd(r.w)}</span><span class="mm">${r.m?`<span>${esc(r.m)}</span>`:(r.tags&&r.tags.length?'':'<span class="hint">—</span>')}${(r.tags||[]).map(g=>`<span class="mtag">${esc(g)}</span>`).join('')}</span></div>`).join('')}</div>`:''}
 <p class="hint" style="font-size:12px;margin-top:10px"><b style="font-size:13px;color:var(--muted)">📖 Palavra por palavra</b> logo acima. Toque em cada parte para ouvir. Explicação automática: alguma palavra pode ficar sem detalhe.</p></div>`;el.hidden=false}
function meanOk(el){if(document.body.dataset.r==='numeros')return false;if(el.matches('.blk,.piece,.vchips button,.decomp .last,.card .big'))return false;if(el.matches('.opt.ko')){const o=el.closest('.opts');return !!(o&&o.querySelector('.right'))}return true}

const snd=t=>`<span class="snd" role="button" tabindex="0" aria-label="Ouvir" data-say="${String(t).replace(/"/g,'&quot;')}">${MIC}</span>`;
document.addEventListener('click',e=>{const b=e.target.closest('[data-say]');if(b){e.stopPropagation();sayTap(b.dataset.say,b)}},true);
const today=()=>new Date().toISOString().slice(0,10);
function touchDay(){const t=today();if(!st.days.includes(t)){st.days.push(t);st.days=st.days.slice(-60);save()}renderStreak()}
function streak(){let n=0;const d=new Date();for(;;){const k=d.toISOString().slice(0,10);if(st.days.includes(k)){n++;d.setDate(d.getDate()-1)}else{if(n===0&&k===today()){d.setDate(d.getDate()-1);continue}break}}return n}
function renderStreak(){const n=streak();$('#streak').textContent=n?`🔥 ${n} ${n>1?'dias':'dia'}`:'';$('#streak').hidden=!n}
let tt;function toast(t){const e=$('#toast');e.textContent=t;e.style.opacity=1;clearTimeout(tt);tt=setTimeout(()=>e.style.opacity=0,1900)}
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pickR=a=>a[Math.floor(Math.random()*a.length)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ================= Conteúdo ================= */

/* --- Montar frases: [palavra, partícula, função, significado] --- */
const S=[
 // Nível 1
 {lv:1,pt:'Eu bebo café.',o:['Eu','bebo','café'],b:[['저','는','sujeito','eu'],['커피','를','objeto','café'],['마셔요','','verbo','bebo']],a:['저는 커피를 마셔요']},
 {lv:1,pt:'Eu estudo coreano.',o:['Eu','estudo','coreano'],b:[['저','는','sujeito','eu'],['한국어','를','objeto','coreano'],['공부해요','','verbo','estudo']],a:['저는 한국어를 공부해요']},
 {lv:1,pt:'Meu amigo lê um livro.',o:['Amigo','lê','livro'],b:[['친구','가','sujeito','amigo'],['책','을','objeto','livro'],['읽어요','','verbo','lê']],a:['친구가 책을 읽어요']},
 {lv:1,pt:'Hoje eu vou para a escola.',o:['Hoje','eu','vou','p/ escola'],b:[['저','는','sujeito','eu'],['오늘','','tempo','hoje'],['학교','에','lugar','p/ escola'],['가요','','verbo','vou']],a:['저는 오늘 학교에 가요','오늘 저는 학교에 가요']},
 {lv:1,pt:'Eu trabalho na empresa.',o:['Eu','trabalho','na empresa'],b:[['저','는','sujeito','eu'],['회사','에서','lugar','na empresa'],['일해요','','verbo','trabalho']],a:['저는 회사에서 일해요']},
 {lv:1,pt:'Amanhã eu descanso em casa.',o:['Amanhã','eu','descanso','em casa'],b:[['저','는','sujeito','eu'],['내일','','tempo','amanhã'],['집','에서','lugar','em casa'],['쉬어요','','verbo','descanso']],a:['저는 내일 집에서 쉬어요','내일 저는 집에서 쉬어요']},
 {lv:1,pt:'Eu aprendo coreano no Brasil.',o:['Eu','aprendo','coreano','no Brasil'],b:[['저','는','sujeito','eu'],['브라질','에서','lugar','no Brasil'],['한국어','를','objeto','coreano'],['배워요','','verbo','aprendo']],a:['저는 브라질에서 한국어를 배워요','저는 한국어를 브라질에서 배워요']},
 // Nível 2
 {lv:2,pt:'Ontem eu comi pão.',o:['Ontem','eu','comi','pão'],b:[['저','는','sujeito','eu'],['어제','','tempo','ontem'],['빵','을','objeto','pão'],['먹었어요','','verbo','comi']],a:['저는 어제 빵을 먹었어요','어제 저는 빵을 먹었어요']},
 {lv:2,pt:'Eu quero ir para a Coreia.',o:['Eu','quero ir','p/ Coreia'],b:[['저','는','sujeito','eu'],['한국','에','lugar','p/ Coreia'],['가고 싶어요','','verbo','quero ir']],a:['저는 한국에 가고 싶어요']},
 {lv:2,pt:'Eu não bebo café.',o:['Eu','não bebo','café'],b:[['저','는','sujeito','eu'],['커피','를','objeto','café'],['안 마셔요','','verbo','não bebo']],a:['저는 커피를 안 마셔요']},
 {lv:2,pt:'Minha amiga não come carne.',o:['Amiga','não come','carne'],b:[['친구','가','sujeito','amiga'],['고기','를','objeto','carne'],['안 먹어요','','verbo','não come']],a:['친구가 고기를 안 먹어요']},
 {lv:2,pt:'Eu assisti a um filme em casa.',o:['Eu','assisti','filme','em casa'],b:[['저','는','sujeito','eu'],['집','에서','lugar','em casa'],['영화','를','objeto','filme'],['봤어요','','verbo','assisti']],a:['저는 집에서 영화를 봤어요','저는 영화를 집에서 봤어요']},
 {lv:2,pt:'Amanhã vou encontrar uma amiga.',o:['Amanhã','vou encontrar','amiga'],b:[['저','는','sujeito','eu'],['내일','','tempo','amanhã'],['친구','를','objeto','amiga'],['만날 거예요','','verbo','vou encontrar']],a:['저는 내일 친구를 만날 거예요','내일 저는 친구를 만날 거예요']},
 {lv:2,pt:'Meu irmão estudou na biblioteca.',o:['Irmão','estudou','na biblioteca'],b:[['동생','이','sujeito','irmão'],['도서관','에서','lugar','na biblioteca'],['공부했어요','','verbo','estudou']],a:['동생이 도서관에서 공부했어요']},
 // Nível 3
 {lv:3,pt:'Eu também gosto de café.',o:['Eu também','gosto','café'],b:[['저','도','sujeito','eu também'],['커피','를','objeto','café'],['좋아해요','','verbo','gosto']],a:['저도 커피를 좋아해요']},
 {lv:3,pt:'Hoje vou para a empresa de ônibus.',o:['Hoje','vou','p/ empresa','de ônibus'],b:[['저','는','sujeito','eu'],['오늘','','tempo','hoje'],['버스','로','detalhe','de ônibus'],['회사','에','lugar','p/ empresa'],['가요','','verbo','vou']],a:['저는 오늘 버스로 회사에 가요','오늘 저는 버스로 회사에 가요','저는 오늘 회사에 버스로 가요']},
 {lv:3,pt:'Eu dou um presente para a minha mãe.',o:['Eu','dou','presente','p/ mãe'],b:[['저','는','sujeito','eu'],['엄마','에게','detalhe','p/ mãe'],['선물','을','objeto','presente'],['줘요','','verbo','dou']],a:['저는 엄마에게 선물을 줘요','저는 선물을 엄마에게 줘요']},
 {lv:3,pt:'Eu almoço com a minha colega.',o:['Eu','almoço','com colega'],b:[['저','는','sujeito','eu'],['동료','하고','detalhe','com colega'],['점심','을','objeto','almoço'],['먹어요','','verbo','como']],a:['저는 동료하고 점심을 먹어요']},
 {lv:3,pt:'Coreano é difícil, mas é divertido.',o:['Coreano','é difícil, mas','é divertido'],b:[['한국어','는','sujeito','coreano'],['어렵지만','','detalhe','é difícil, mas'],['재미있어요','','verbo','é divertido']],a:['한국어는 어렵지만 재미있어요']},
 // Nível 4
 {lv:4,pt:'Como estou ocupada, não posso ir à reunião.',o:['Como estou ocupada','não posso ir','à reunião'],b:[['저','는','sujeito','eu'],['바빠서','','detalhe','porque estou ocupada'],['회의','에','lugar','à reunião'],['못 가요','','verbo','não posso ir']],a:['저는 바빠서 회의에 못 가요','바빠서 저는 회의에 못 가요']},
 {lv:4,pt:'Se tiver tempo amanhã, vamos tomar um café.',o:['Se tiver tempo','amanhã','vamos tomar','um café'],b:[['내일','','tempo','amanhã'],['시간이 있으면','','detalhe','se tiver tempo'],['커피 한잔','','objeto','um café'],['해요','','verbo','vamos tomar']],a:['내일 시간이 있으면 커피 한잔 해요','시간이 있으면 내일 커피 한잔 해요']},
 {lv:4,pt:'Estudei muito, mas a prova foi difícil.',o:['Estudei muito','mas','a prova','foi difícil'],b:[['저','는','sujeito','eu'],['열심히','','detalhe','muito (com esforço)'],['공부했지만','','verbo','estudei, mas'],['시험','이','sujeito','a prova'],['어려웠어요','','verbo','foi difícil']],a:['저는 열심히 공부했지만 시험이 어려웠어요']},
 {lv:4,pt:'Por favor, envie o contrato até amanhã.',o:['Envie','o contrato','até amanhã'],b:[['내일','까지','tempo','até amanhã'],['계약서','를','objeto','o contrato'],['보내 주세요','','verbo','envie, por favor']],a:['내일까지 계약서를 보내 주세요','계약서를 내일까지 보내 주세요']},
 {lv:4,pt:'O cliente pediu reembolso porque o produto tinha defeito.',o:['O cliente','pediu','reembolso','porque o produto tinha defeito'],b:[['제품에 문제가 있어서','','detalhe','porque o produto tinha problema'],['고객','이','sujeito','o cliente'],['환불','을','objeto','reembolso'],['요청했어요','','verbo','pediu']],a:['제품에 문제가 있어서 고객이 환불을 요청했어요','고객이 제품에 문제가 있어서 환불을 요청했어요']},
 {lv:4,pt:'Eu acho que este plano é importante.',o:['Eu','acho','que este plano','é importante'],b:[['저','는','sujeito','eu'],['이 계획','이','sujeito','este plano'],['중요하다고','','detalhe','que é importante'],['생각해요','','verbo','acho']],a:['저는 이 계획이 중요하다고 생각해요']},
 {lv:4,pt:'O médico disse para eu descansar em casa.',o:['O médico','disse','para descansar','em casa'],b:[['의사 선생님','이','sujeito','o médico'],['집','에서','lugar','em casa'],['쉬라고','','detalhe','para descansar'],['하셨어요','','verbo','disse (com respeito)']],a:['의사 선생님이 집에서 쉬라고 하셨어요']},
 {lv:4,pt:'Depois do trabalho, vou ao hospital com minha mãe.',o:['Depois do trabalho','vou','ao hospital','com minha mãe'],b:[['퇴근 후','에','tempo','depois do trabalho'],['엄마','하고','detalhe','com a mãe'],['병원','에','lugar','ao hospital'],['갈 거예요','','verbo','vou']],a:['퇴근 후에 엄마하고 병원에 갈 거예요','엄마하고 퇴근 후에 병원에 갈 거예요']}
,
 // Nível 5
 {lv:5,pt:'Agora eu estou estudando coreano.',o:['Agora','eu','estou estudando','coreano'],b:[['저','는','sujeito','eu'],['지금','','tempo','agora'],['한국어','를','objeto','coreano'],['공부하고 있어요','','verbo','estou estudando']],a:['저는 지금 한국어를 공부하고 있어요','지금 저는 한국어를 공부하고 있어요']},
 {lv:5,pt:'No ano que vem vou viajar para a Coreia.',o:['No ano que vem','vou viajar','p/ Coreia'],b:[['저','는','sujeito','eu'],['내년','에','tempo','no ano que vem'],['한국','으로','lugar','p/ Coreia'],['여행 갈 거예요','','verbo','vou viajar']],a:['저는 내년에 한국으로 여행 갈 거예요','내년에 저는 한국으로 여행 갈 거예요']},
 {lv:5,pt:'Eu consigo ler coreano.',o:['Eu','consigo ler','coreano'],b:[['저','는','sujeito','eu'],['한국어','를','objeto','coreano'],['읽을 수 있어요','','verbo','consigo ler']],a:['저는 한국어를 읽을 수 있어요']},
 {lv:5,pt:'Preciso terminar o relatório até amanhã.',o:['Preciso terminar','o relatório','até amanhã'],b:[['내일','까지','tempo','até amanhã'],['보고서','를','objeto','o relatório'],['끝내야 돼요','','verbo','preciso terminar']],a:['내일까지 보고서를 끝내야 돼요','보고서를 내일까지 끝내야 돼요']},
 {lv:5,pt:'Eu já comi kimchi (alguma vez).',o:['Eu','já comi','kimchi'],b:[['저','는','sujeito','eu'],['김치','를','objeto','kimchi'],['먹어 본 적 있어요','','verbo','já comi']],a:['저는 김치를 먹어 본 적 있어요']},
 {lv:5,pt:'Hoje o tempo está quente demais.',o:['Hoje','o tempo','está','quente demais'],b:[['오늘','','tempo','hoje'],['날씨','가','sujeito','o tempo'],['너무','','detalhe','demais'],['더워요','','verbo','está quente']],a:['오늘 날씨가 너무 더워요','날씨가 오늘 너무 더워요']},
 {lv:5,pt:'Eu ouço música coreana todos os dias.',o:['Eu','ouço','música coreana','todos os dias'],b:[['저','는','sujeito','eu'],['매일','','tempo','todos os dias'],['한국 노래','를','objeto','música coreana'],['들어요','','verbo','ouço']],a:['저는 매일 한국 노래를 들어요','매일 저는 한국 노래를 들어요']},
 {lv:5,pt:'A pessoa que conheci ontem é médica.',o:['A pessoa','que conheci ontem','é médica'],b:[['어제 만난','','detalhe','que conheci ontem'],['사람','이','sujeito','a pessoa'],['의사예요','','verbo','é médica']],a:['어제 만난 사람이 의사예요']},
 {lv:5,pt:'Não consigo ir porque estou doente.',o:['Não consigo ir','porque estou doente'],b:[['저','는','sujeito','eu'],['아파서','','detalhe','porque estou doente'],['갈 수 없어요','','verbo','não consigo ir']],a:['저는 아파서 갈 수 없어요','아파서 저는 갈 수 없어요']},
 {lv:6,pt:'Espere um pouco aqui, por favor.',o:['Espere, por favor','um pouco','aqui'],b:[['여기','에서','lugar','aqui'],['잠깐만','','tempo','um pouco'],['기다려 주세요','','verbo','espere, por favor']],a:['여기에서 잠깐만 기다려 주세요','잠깐만 여기에서 기다려 주세요']},
 {lv:6,pt:'Eu te ligo amanhã (prometo).',o:['Eu','te ligo','amanhã'],b:[['제','가','sujeito','eu'],['내일','','tempo','amanhã'],['전화할게요','','verbo','vou ligar (prometo)']],a:['제가 내일 전화할게요','내일 제가 전화할게요']},
 {lv:6,pt:'Vamos almoçar juntos no sábado?',o:['Vamos almoçar','juntos','no sábado?'],b:[['토요일','에','tempo','no sábado'],['같이','','detalhe','juntos'],['점심','을','objeto','almoço'],['먹을까요','','verbo','vamos comer?']],a:['토요일에 같이 점심을 먹을까요','같이 토요일에 점심을 먹을까요']},
 {lv:6,pt:'A vovó está dormindo no quarto.',o:['A vovó','está dormindo','no quarto'],b:[['할머니','께서','sujeito','a vovó (com respeito)'],['방','에서','lugar','no quarto'],['주무세요','','verbo','está dormindo (respeito)']],a:['할머니께서 방에서 주무세요']},
 {lv:6,pt:'Não conte isso para a mamãe, por favor.',o:['Não conte','isso','para a mamãe'],b:[['엄마','한테','detalhe','para a mamãe'],['그 말','을','objeto','isso (essa fala)'],['하지 마세요','','verbo','não diga, por favor']],a:['엄마한테 그 말을 하지 마세요','그 말을 엄마한테 하지 마세요']},
 {lv:6,pt:'Hoje eu não quero sair.',o:['Hoje','eu','não quero sair'],b:[['저','는','sujeito','eu'],['오늘','은','tempo','hoje (quanto a hoje)'],['나가고 싶지 않아요','','verbo','não quero sair']],a:['저는 오늘은 나가고 싶지 않아요','오늘은 저는 나가고 싶지 않아요']},
 {lv:6,pt:'Fale mais devagar, por favor.',o:['Fale','mais','devagar, por favor'],b:[['조금','','detalhe','um pouco'],['더','','detalhe','mais'],['천천히','','detalhe','devagar'],['말해 주세요','','verbo','fale, por favor']],a:['조금 더 천천히 말해 주세요']},
 {lv:6,pt:'Eu sou mais alta do que a minha irmã.',o:['Eu','sou mais alta','do que a irmã'],b:[['제','가','sujeito','eu'],['언니','보다','detalhe','do que a irmã mais velha'],['키','가','sujeito','altura'],['더 커요','','verbo','é maior']],a:['제가 언니보다 키가 더 커요','언니보다 제가 키가 더 커요']}
].map((x,i)=>Object.assign(x,{id:'s'+i}));

/* --- Partículas --- */
const PQ=[
 [1,'커피','objeto','마셔요','Bebo café'],[1,'책','objeto','읽어요','Leio um livro'],[1,'밥','objeto','먹어요','Como (arroz)'],[1,'사과','objeto','먹어요','Como uma maçã'],
 [1,'한국어','objeto','공부해요','Estudo coreano'],[1,'영화','objeto','봐요','Assisto a um filme'],[1,'물','objeto','마셔요','Bebo água'],
 [1,'친구','sujeito','와요','O amigo vem'],[1,'엄마','sujeito','요리해요','A mãe cozinha'],[1,'선생님','sujeito','말해요','O professor fala'],[1,'날씨','sujeito','좋아요','O tempo está bom'],[1,'집','sujeito','커요','A casa é grande'],
 [1,'저','topico','브라질 사람이에요','Eu sou brasileira'],[1,'동생','topico','학생이에요','Meu irmão é estudante'],[1,'오늘','topico','토요일이에요','Hoje é sábado'],[1,'한국어','topico','어려워요','Coreano é difícil'],
 [2,'학교','lugar:에','가요','Vou para a escola'],[2,'한국','lugar:에','가고 싶어요','Quero ir para a Coreia'],[2,'집','lugar:에서','쉬어요','Descanso em casa'],[2,'회사','lugar:에서','일해요','Trabalho na empresa'],
 [2,'카페','lugar:에서','공부해요','Estudo no café'],[2,'도서관','lugar:에서','책을 읽어요','Leio na biblioteca'],[2,'시장','lugar:에','가요','Vou ao mercado'],[2,'집','lugar:에','있어요','Estou em casa'],[2,'공원','lugar:에서','산책해요','Passeio no parque'],
 [3,'저','x:도:도,는,가:도 = também. Ele entra NO LUGAR de 은/는 e 이/가 (nunca juntos): 저도, e não 저는도.','커피를 좋아해요','Eu também gosto de café'],
 [3,'친구','x:하고:하고,에서,를:하고 = com (alguém), ou "e" entre pessoas e coisas: 친구하고 = com a amiga. Na fala também se usa (이)랑.','같이 가요','Vou junto com a amiga'],
 [3,'엄마','x:에게:에게,에서,을:에게 = para uma PESSOA (quem recebe algo). Para lugares, use 에. Na fala do dia a dia também se diz 한테.','선물을 줘요','Dou um presente para a mãe'],
 [3,'버스','x:로:로,으로,에:(으)로 = de/com: o meio de transporte, a ferramenta ou o idioma usado. 버스 termina em vogal, então fica 버스로 (de ônibus).','회사에 가요','Vou de ônibus para a empresa'],
 [3,'지하철','x:로:로,으로,에서:(으)로 = de (meio de transporte). 철 tem 받침, mas é ㄹ: depois de ㄹ usa-se 로, e não 으로. É a exceção da regra: 지하철로, 연필로.','출근해요','Vou ao trabalho de metrô'],
 [3,'손','x:으로:으로,로,에:(으)로 = com (a ferramenta ou a parte do corpo usada). 손 termina em consoante (ㄴ), então fica 손으로 (com a mão).','먹어요','Como com a mão'],
 [3,'선생님','x:에게:에게,이,을:에게 = para alguém (a pessoa que recebe a pergunta). Com pessoas respeitadas também se usa 께: 선생님께.','질문해요','Pergunto para o professor'],
 [3,'동생','x:도:도,을,에:도 = também. Ele substitui o 이/가: 동생도, e não 동생이도.','학생이에요','Meu irmão também é estudante'],
 [3,'아침','x:부터:부터,까지,에서:부터 = a partir de, desde (tempo). Combina com 까지: 아침부터 저녁까지 = da manhã até a noite.','일해요','Trabalho desde a manhã'],
 [3,'저녁','x:까지:까지,부터,로:까지 = até (um horário ou um lugar). Ex.: 저녁까지 = até a noite; 역까지 = até a estação.','기다려요','Espero até a noite'],
 [4,'친구','x:랑:랑,이랑,를:(이)랑 = com, o jeito falado do 하고. 친구 termina em vogal, então fica 친구랑.','영화 봤어요','Vi um filme com a amiga'],
 [4,'동생','x:이랑:이랑,랑,을:(이)랑 = com. 생 termina em consoante (ㅇ), então fica 동생이랑.','놀았어요','Brinquei com o irmão mais novo'],
 [4,'친구','x:한테:한테,에,를:한테 = para alguém. É o jeito falado do 에게, muito usado no dia a dia.','전화했어요','Liguei para a amiga'],
 [4,'할머니','x:께:께,에게,한테:께 = para alguém que merece respeito (avós, pais, chefe). É a forma respeitosa de 에게/한테.','선물을 드렸어요','Dei um presente para a avó'],
 [4,'커피','x:만:만,도,를:만 = só, apenas. 커피만 = só café. Ele substitui o 을/를.','마셔요','Só bebo café'],
 [4,'저','x:의:의,가,를:의 = de (posse). 저의 가방 = a minha bolsa. Na fala, 저의 vira 제: 제 가방.','가방이에요','É a minha bolsa'],
 [4,'어제','x:보다:보다,부터,까지:보다 = do que (comparação). 어제보다 = do que ontem. Costuma vir com 더 (mais).','더 추워요','Está mais frio do que ontem'],
 [4,'언니','x:처럼:처럼,보다,만:처럼 = como, igual a. 언니처럼 = como a minha irmã mais velha.','예뻐요','É bonita como a irmã mais velha']
].map((x,i)=>({lv:x[0],n:x[1],t:x[2],rest:x[3],pt:x[4],id:'p'+i}));

/* --- Verbos --- */
const VB=[
 [1,'가다','ir','가','아요','가요',['가아요','가어요'],'ㅏ + 아 se juntam: 가요'],
 [1,'먹다','comer','먹','어요','먹어요',['먹아요','먹요'],'Vogal ㅓ (não é ㅏ nem ㅗ) → 어요'],
 [1,'보다','ver','보','아요','봐요',['보어요','보요'],'Vogal ㅗ → 아요, e ㅗ + 아 viram 와'],
 [1,'마시다','beber','마시','어요','마셔요',['마시아요','마시요'],'ㅣ + 어 viram 여'],
 [1,'하다','fazer','하','해요','해요',['하요','하아요'],'하다 é especial: sempre vira 해요'],
 [1,'공부하다','estudar','공부하','해요','공부해요',['공부하요','공부하아요'],'Todo verbo com 하다 vira 해요'],
 [1,'읽다','ler','읽','어요','읽어요',['읽아요','읽요'],'Vogal ㅣ → 어요'],
 [1,'만나다','encontrar','만나','아요','만나요',['만나어요','만나아요'],'ㅏ + 아 se juntam'],
 [1,'오다','vir','오','아요','와요',['오어요','오요'],'ㅗ + 아 viram 와'],
 [1,'배우다','aprender','배우','어요','배워요',['배우아요','배우요'],'ㅜ + 어 viram 워'],
 [1,'살다','morar','살','아요','살아요',['살어요','살요'],'Vogal ㅏ → 아요'],
 [1,'좋다','ser bom','좋','아요','좋아요',['좋어요','좋요'],'Vogal ㅗ → 아요'],
 [2,'가다','ir','가','았어요','갔어요',['가었어요','갔아요'],'Passado: ㅏ/ㅗ → 았어요. 가 + 았 se juntam: 갔어요'],
 [2,'먹다','comer','먹','었어요','먹었어요',['먹았어요','먹어요'],'Vogal ㅓ → 었어요'],
 [2,'보다','ver','보','았어요','봤어요',['보었어요','봐요'],'ㅗ + 았 viram 왔: 봤어요'],
 [2,'마시다','beber','마시','었어요','마셨어요',['마시았어요','마셔요'],'ㅣ + 었 viram 였: 마셨어요'],
 [2,'하다','fazer','하','했어요','했어요',['하았어요','해요'],'하다 → 했어요'],
 [2,'일하다','trabalhar','일하','했어요','일했어요',['일하았어요','일해요'],'Verbo com 하다 → 했어요'],
 [2,'읽다','ler','읽','었어요','읽었어요',['읽았어요','읽어요'],'Vogal ㅣ → 었어요'],
 [2,'만나다','encontrar','만나','았어요','만났어요',['만나었어요','만나요'],'나 + 았 viram 났'],
 [2,'오다','vir','오','았어요','왔어요',['오었어요','와요'],'오 + 았 viram 왔'],
 [2,'배우다','aprender','배우','었어요','배웠어요',['배우았어요','배워요'],'우 + 었 viram 웠'],
 [3,'가다','quero ir','가','고 싶어요','가고 싶어요',['가요 싶어요','가고 싶다요'],'Querer: raiz + 고 싶어요','Como se diz "quero ir"?'],
 [3,'먹다','quero comer','먹','고 싶어요','먹고 싶어요',['먹어 싶어요','먹고 있어요'],'Querer: raiz + 고 싶어요. (먹고 있어요 = estou comendo)','Como se diz "quero comer"?'],
 [3,'보다','sinto saudade / quero ver','보','고 싶어요','보고 싶어요',['봐 싶어요','보고 싶다요'],'보고 싶어요 também quer dizer "sinto saudade"','Como se diz "sinto sua falta"?'],
 [3,'배우다','quero aprender','배우','고 싶어요','배우고 싶어요',['배워 싶어요','배우요 싶어요'],'Querer: raiz + 고 싶어요','Como se diz "quero aprender"?'],
 [3,'가다','não vou','안','가요','안 가요',['가요 안','안가다'],'안 antes do verbo = não','Como se diz "não vou"?'],
 [3,'먹다','não como','안','먹어요','안 먹어요',['먹어요 안','안 먹다요'],'안 antes do verbo = não','Como se diz "não como"?'],
 [3,'가다','não posso ir','못','가요','못 가요',['안 가요','가요 못'],'못 = não consigo / não posso (안 = não quero)','Como se diz "não posso ir"?'],
 [3,'공부하다','não estudo','공부 안','해요','공부 안 해요',['공부해요 안','공부 안 하다요'],'Com 하다, o 안 vai antes do 해요','Como se diz "não estudo"?'],
 [4,'바쁘다','porque estou ocupada','바쁘','아서','바빠서',['바쁘어서','바쁘서'],'-아서/어서 = porque. O ㅡ some: 바쁘 + 아서 = 바빠서','Como se diz "porque estou ocupada"?'],
 [4,'아프다','porque estou doente','아프','아서','아파서',['아프어서','아프서'],'O ㅡ some: 아프 + 아서 = 아파서','Como se diz "porque estou doente"?'],
 [4,'늦다','porque me atrasei','늦','어서','늦어서',['늦아서','늦서'],'Vogal ㅡ → 어서','Como se diz "porque me atrasei"?'],
 [4,'피곤하다','porque estou cansada','피곤하','해서','피곤해서',['피곤하어서','피곤하서'],'Com 하다 → 해서','Como se diz "porque estou cansada"?'],
 [4,'비싸다','é caro, mas…','비싸','지만','비싸지만',['비싸만','비싸서지만'],'-지만 = mas. Cola direto na raiz','Como se diz "é caro, mas…"?'],
 [4,'좋다','é bom, mas…','좋','지만','좋지만',['좋아지만','좋만'],'-지만 cola direto na raiz','Como se diz "é bom, mas…"?'],
 [4,'가다','se eu for','가','면','가면',['가으면','갔면'],'-(으)면 = se. Raiz termina em vogal → 면','Como se diz "se eu for"?'],
 [4,'먹다','se eu comer','먹','으면','먹으면',['먹면','먹어면'],'Raiz termina em consoante → 으면','Como se diz "se eu comer"?'],
 [4,'공부하다','estudo e (depois)…','공부하','고','공부하고',['공부해고','공부하서'],'-고 = e, ligando duas ações. Cola direto na raiz','Como se diz "estudo e…"?']
,
 [5,'가다','vou (futuro)','가','ㄹ 거예요','갈 거예요',['가을 거예요','갔 거예요'],'Futuro: raiz terminada em vogal + ㄹ 거예요 (o ㄹ entra embaixo)','Como se diz "vou (amanhã)"?'],
 [5,'먹다','vou comer','먹','을 거예요','먹을 거예요',['먹 거예요','먹을 거요'],'Raiz terminada em consoante + 을 거예요','Como se diz "vou comer"?'],
 [5,'공부하다','vou estudar','공부하','ㄹ 거예요','공부할 거예요',['공부하을 거예요','공부해 거예요'],'하 + ㄹ = 할','Como se diz "vou estudar"?'],
 [5,'만나다','vou encontrar','만나','ㄹ 거예요','만날 거예요',['만나을 거예요','만나 거예요'],'나 + ㄹ = 날','Como se diz "vou encontrar"?'],
 [5,'먹다','estou comendo','먹','고 있어요','먹고 있어요',['먹어 있어요','먹고 싶어요'],'"Estou fazendo": raiz + 고 있어요. (먹고 싶어요 = quero comer)','Como se diz "estou comendo"?'],
 [5,'공부하다','estou estudando','공부하','고 있어요','공부하고 있어요',['공부해 있어요','공부하고 싶어요'],'Raiz + 고 있어요','Como se diz "estou estudando"?'],
 [5,'기다리다','estou esperando','기다리','고 있어요','기다리고 있어요',['기다려 있어요','기다리고 싶어요'],'Raiz + 고 있어요','Como se diz "estou esperando"?'],
 [6,'하다','consigo fazer','하','ㄹ 수 있어요','할 수 있어요',['하을 수 있어요','해 수 있어요'],'Consigo / posso: raiz com vogal + ㄹ 수 있어요','Como se diz "consigo fazer"?'],
 [6,'읽다','consigo ler','읽','을 수 있어요','읽을 수 있어요',['읽 수 있어요','읽어 수 있어요'],'Raiz com consoante + 을 수 있어요','Como se diz "consigo ler"?'],
 [6,'가다','não consigo ir','가','ㄹ 수 없어요','갈 수 없어요',['갈 수 있어요','가을 수 없어요'],'Não consigo: ㄹ/을 수 없어요','Como se diz "não consigo ir"?'],
 [6,'가다','preciso ir','가','야 돼요','가야 돼요',['가아야 돼요','갈 돼요'],'Preciso / tenho que: forma com 아/어 + 야 돼요. 가 + 아야 = 가야','Como se diz "preciso ir"?'],
 [6,'먹다','preciso comer','먹','어야 돼요','먹어야 돼요',['먹아야 돼요','먹야 돼요'],'Vogal ㅓ → 어야 돼요','Como se diz "preciso comer"?'],
 [6,'일하다','tenho que trabalhar','일하','해야 돼요','일해야 돼요',['일하야 돼요','일하아야 돼요'],'하다 → 해야 돼요','Como se diz "tenho que trabalhar"?'],
 [6,'가다','já fui (alguma vez)','가','아 본 적 있어요','가 본 적 있어요',['가 봤 적 있어요','간 적 봤어요'],'Experiência: forma com 아/어 + 본 적 있어요','Como se diz "já fui lá (alguma vez)"?'],
 [6,'먹다','já comi (alguma vez)','먹','어 본 적 있어요','먹어 본 적 있어요',['먹아 본 적 있어요','먹 본 적 있어요'],'먹어 + 본 적 있어요','Como se diz "já comi (alguma vez)"?'],
 [7,'듣다','ouvir','듣','어요','들어요',['듣어요','듯어요'],'Irregular ㄷ: o ㄷ vira ㄹ antes de vogal. 듣 → 들 + 어요','"ouvir" · como fica no presente educado?'],
 [7,'걷다','caminhar','걷','어요','걸어요',['걷어요','걸러요'],'Irregular ㄷ: 걷 → 걸 + 어요','"caminhar" · como fica no presente educado?'],
 [7,'덥다','estar quente','덥','어요','더워요',['덥어요','더버요'],'Irregular ㅂ: o ㅂ vira 우. 더우 + 어요 = 더워요','"estar quente" · como fica no presente educado?'],
 [7,'춥다','estar frio','춥','어요','추워요',['춥어요','추버요'],'Irregular ㅂ: 추우 + 어요 = 추워요','"estar frio" · como fica no presente educado?'],
 [7,'어렵다','ser difícil','어렵','어요','어려워요',['어렵어요','어려버요'],'Irregular ㅂ: 어려우 + 어요 = 어려워요','"ser difícil" · como fica no presente educado?'],
 [7,'모르다','não saber','모르','아요','몰라요',['모르아요','모러요'],'Irregular 르: 르 vira ㄹ라. 모르 → 몰라요','"não saber" · como fica no presente educado?'],
 [7,'빠르다','ser rápido','빠르','아요','빨라요',['빠르아요','빠러요'],'Irregular 르: 빠르 → 빨라요','"ser rápido" · como fica no presente educado?'],
 [7,'쓰다','escrever','쓰','어요','써요',['쓰어요','싸요'],'O ㅡ some: 쓰 + 어요 = 써요','"escrever" · como fica no presente educado?'],
 [7,'낫다','melhorar (de saúde)','낫','아요','나아요',['낫아요','나사요'],'Irregular ㅅ: o ㅅ cai. 나 + 아요 = 나아요','"melhorar" · como fica no presente educado?'],
 [8,'기다리다','espere, por favor','기다리','어 주세요','기다려 주세요',['기다리 주세요','기다리아 주세요'],'Pedir com educação: forma com 아/어 + 주세요. 리 + 어 viram 려: 기다려 주세요','Como se pede "espere, por favor"?'],
 [8,'말하다','fale, por favor','말하','여 주세요','말해 주세요',['말하 주세요','말하아 주세요'],'Com 하다: 해 + 주세요 = 말해 주세요','Como se pede "fale, por favor"?'],
 [8,'돕다','me ajude, por favor','도와','주세요','도와주세요',['돕아주세요','돕주세요'],'돕다 é irregular: o ㅂ vira 와. 도와 + 주세요 = 도와주세요','Como se pede "me ajude, por favor"?'],
 [8,'가다','eu vou (prometo)','가','ㄹ게요','갈게요',['가을게요','갈께요'],'-(으)ㄹ게요 = "eu vou fazer" (promessa ou decisão sua). Escreve-se 게, mesmo soando "께"','Como se diz "eu vou (pode deixar)"?'],
 [8,'먹다','eu como (pode deixar)','먹','을게요','먹을게요',['먹게요','먹을께요'],'Raiz com consoante + 을게요','Como se diz "eu vou comer (pode deixar)"?'],
 [8,'연락하다','eu entro em contato','연락하','ㄹ게요','연락할게요',['연락하을게요','연락할께요'],'하 + ㄹ게요 = 할게요','Como se diz "eu te procuro / entro em contato"?'],
 [8,'가다','vamos?','가','ㄹ까요?','갈까요?',['가을까요?','갈게요?'],'-(으)ㄹ까요? = "vamos…?" ou "será que…?" (convite ou sugestão)','Como se convida: "vamos?"'],
 [8,'먹다','vamos comer?','먹','을까요?','먹을까요?',['먹까요?','먹을게요?'],'Raiz com consoante + 을까요?','Como se convida: "vamos comer?"'],
 [8,'하다','vamos fazer?','하','ㄹ까요?','할까요?',['하을까요?','해까요?'],'하 + ㄹ까요? = 할까요?','Como se convida: "vamos fazer?"'],
 [9,'가다','vá (com respeito)','가','세요','가세요',['가으세요','갔세요'],'Respeito: raiz com vogal + 세요. Serve para pedir com gentileza ou falar de pessoas mais velhas','Como se diz "vá, por favor" com respeito?'],
 [9,'앉다','sente-se (com respeito)','앉','으세요','앉으세요',['앉세요','앉아세요'],'Raiz com consoante + 으세요','Como se diz "sente-se, por favor"?'],
 [9,'먹다','coma (com respeito)','드시','어요','드세요',['먹세요','먹어세요'],'Para pessoas mais velhas, 먹다 vira 드시다: 드세요 = "coma, por favor"','Como se oferece comida para alguém mais velho?'],
 [9,'자다','durma (com respeito)','주무시','어요','주무세요',['자으세요','잘세요'],'Para os mais velhos, 자다 vira 주무시다: 안녕히 주무세요 = boa noite','Como se diz "durma bem" para a vovó?'],
 [9,'있다','estar (pessoa respeitada)','계시','어요','계세요',['있세요','계으세요'],'Para falar onde uma pessoa respeitada está, 있다 vira 계시다: 아버지는 집에 계세요','Como se diz "o papai está em casa" com respeito?'],
 [9,'하다','fez (com respeito)','하','셨어요','하셨어요',['하세었어요','했으세요'],'Passado com respeito: 하 + 셨어요. Ex.: 식사하셨어요? = "o senhor já comeu?"','Como se pergunta ao chefe "o senhor fez?"'],
 [10,'가다','não vou (forma longa)','가','지 않아요','가지 않아요',['가지 안아요','가지 않요'],'Outro jeito de dizer "não": raiz + 지 않아요. É um pouco mais formal que 안 가요','Como se diz "não vou" na forma longa?'],
 [10,'먹다','não como (forma longa)','먹','지 않아요','먹지 않아요',['먹지 안아요','먹지 않어요'],'Raiz + 지 않아요. 않 se escreve com ㅎ escondido: 않아요','Como se diz "não como" na forma longa?'],
 [10,'하다','não faça, por favor','하','지 마세요','하지 마세요',['하지 말세요','하지 마요세요'],'Proibir com educação: raiz + 지 마세요 = "não faça"','Como se diz "não faça isso, por favor"?'],
 [10,'가다','não vá, por favor','가','지 마세요','가지 마세요',['가지 말아세요','가지 마요세요'],'Raiz + 지 마세요. Entre íntimos, vira 가지 마! (frase clássica de dorama)','Como se diz "não vá, por favor"?'],
 [10,'가다','não quero ir','가','고 싶지 않아요','가고 싶지 않아요',['가고 안 싶어요','가지 싶지 않아요'],'"Não quero": raiz + 고 싶지 않아요','Como se diz "não quero ir"?']
].map((x,i)=>({lv:x[0],d:x[1],m:x[2],stem:x[3],end:x[4],res:x[5],w:x[6],rule:x[7],p:x[8]||null,id:'v'+i}));

/* --- Formalidade --- */
const LV={formal:['Formal','c-blue','🎩','감사합니다','Chefe, cliente, apresentações, jornal'],educado:['Educado','c-jade','🙂','고마워요','Desconhecidos, vendedores, mais velhos. Na dúvida, use este'],intimo:['Íntimo (반말)','c-yel','🤝','고마워','Amigos próximos, irmãos mais novos, crianças']};
const FS=[
 {lv:1,e:'👔',t:'Apresentando um projeto para o diretor da empresa',r:['formal'],why:'Em reuniões e apresentações de trabalho, usa-se o formal.'},
 {lv:1,e:'📺',t:'Você é a apresentadora do jornal na TV',r:['formal'],why:'Jornal, discursos e avisos públicos usam o formal.'},
 {lv:1,e:'🙇',t:'Pedindo desculpas a um cliente insatisfeito',r:['formal'],why:'Com clientes, principalmente num pedido de desculpas, o formal mostra respeito.'},
 {lv:1,e:'☕',t:'Pedindo um café para a atendente',r:['educado'],why:'Com desconhecidos no dia a dia, o educado (요) é o certo.'},
 {lv:1,e:'👵',t:'Pedindo informação a uma senhora na rua',r:['educado','formal'],why:'Educado é o mais natural. Formal também é aceito e mostra ainda mais respeito.'},
 {lv:1,e:'🧑‍🏫',t:'Falando com o seu professor de coreano',r:['educado','formal'],why:'Educado é o mais comum. Formal também fica bem com professores.'},
 {lv:1,e:'🧑‍🤝‍🧑',t:'Conversando com a sua melhor amiga da mesma idade',r:['intimo'],why:'Entre amigas próximas, o íntimo é natural. Formal soaria distante.'},
 {lv:1,e:'👶',t:'Falando com uma criança',r:['intimo'],why:'Com crianças, o íntimo é o normal.'},
 {lv:1,e:'🆕',t:'Conhecendo alguém da sua idade numa festa',r:['educado'],why:'Mesmo com a mesma idade, comece no educado até a pessoa propor o íntimo.'},
 {lv:1,e:'👦',t:'Falando com o seu irmão mais novo',r:['intimo'],why:'Com irmãos mais novos, o íntimo é natural.'},
 {lv:2,e:'☕',t:'Pedir "um café, por favor" à atendente',o:['커피 주세요','커피 줘','커피 내놔'],why:'주세요 é o pedido educado. 줘 é íntimo, e 내놔 é grosseiro.'},
 {lv:2,e:'🧑‍🤝‍🧑',t:'Perguntar à amiga "você já comeu?"',o:['밥 먹었어?','식사하셨습니까?','밥 먹었습니까?'],why:'Entre amigas, 반말: 먹었어?'},
 {lv:2,e:'👔',t:'Dizer ao diretor "prazer em conhecê-lo"',o:['처음 뵙겠습니다','반가워','안녕'],why:'처음 뵙겠습니다 é a forma formal de se apresentar.'},
 {lv:2,e:'👵',t:'Pedir desculpas à senhora em quem você esbarrou',o:['죄송합니다','미안해','미안'],why:'Com uma pessoa mais velha desconhecida: 죄송합니다 (ou 죄송해요).'},
 {lv:2,e:'👶',t:'Dizer "tchau" para uma criança que está indo embora',o:['잘 가','안녕히 가십시오','안녕히 계세요'],why:'Com criança, 반말: 잘 가.'},
 {lv:2,e:'🛍️',t:'Perguntar "quanto custa?" na loja',o:['얼마예요?','얼마야?','얼마냐?'],why:'Na loja, educado: 얼마예요?'},
 {lv:2,e:'📞',t:'Responder "sim" para um cliente',o:['네','응','어'],why:'네 serve para formal e educado; 응 só com pessoas íntimas.'},
 {lv:3,e:'👴',t:'Dizer que o seu avô está dormindo',o:['할아버지께서 주무세요','할아버지가 자요','할아버지가 자'],why:'Para os mais velhos, alguns verbos mudam: 자다 → 주무시다, e 이/가 → 께서.'},
 {lv:3,e:'👨‍💼',t:'Perguntar ao chefe "o senhor já almoçou?"',o:['식사하셨어요?','밥 먹었어?','밥 먹었어요?'],why:'Com o chefe, 먹다 vira 식사하시다 ou 드시다.'},
 {lv:3,e:'👵',t:'Perguntar a idade de uma senhora',o:['연세가 어떻게 되세요?','몇 살이야?','나이가 몇 살이에요?'],why:'Para os mais velhos, 나이 (idade) vira 연세, palavra de respeito.'},
 {lv:3,e:'📞',t:'Perguntar ao cliente "qual é o seu nome?"',o:['성함이 어떻게 되세요?','이름이 뭐야?','이름이 뭐예요?'],why:'Com clientes, 이름 (nome) vira 성함.'},
 {lv:3,e:'🏠',t:'Dizer "meu pai está em casa"',o:['아버지께서 집에 계세요','아버지가 집에 있어','아빠가 집에 있다'],why:'Para pessoas respeitadas, 있다 vira 계시다.'},
 {lv:3,e:'🎁',t:'Entregar um presente à sogra',o:['어머님, 이거 드세요','엄마, 이거 먹어','이거 먹어요'],why:'먹다 vira 드시다 para os mais velhos, e a sogra é chamada de 어머님.'}
].map((x,i)=>Object.assign(x,{id:'f'+i}));

/* --- Diálogos --- */
const DL=[
 {lv:1,e:'🛍️',t:'Troca na loja',tom:'educado',ctx:'Você comprou uma roupa que não serviu e volta à loja.',kw:[['교환','troca'],['환불','reembolso'],['영수증','recibo'],['맞다','servir, caber']],l:[
  ['me','어제 이 옷을 샀는데 사이즈가 안 맞아요.','Comprei esta roupa ontem, mas o tamanho não serve.'],
  ['Atendente','영수증 있으세요?','A senhora tem o recibo?'],
  ['me','네, 여기 있어요. 교환할 수 있어요?','Sim, aqui está. Posso trocar?'],
  ['Atendente','네, 어떤 사이즈로 드릴까요?','Sim, qual tamanho deseja?'],
  ['me','한 사이즈 큰 걸로 주세요.','Um tamanho maior, por favor.'],
  ['Atendente','죄송하지만 그 사이즈는 지금 없어요. 환불해 드릴까요?','Desculpe, mas esse tamanho não temos agora. Quer o reembolso?'],
  ['me','네, 환불해 주세요.','Sim, quero o reembolso, por favor.']]},
 {lv:1,e:'🏦',t:'Abrindo conta no banco',tom:'educado',ctx:'Você vai ao banco abrir uma conta.',kw:[['계좌','conta bancária'],['신분증','documento'],['서류','formulário'],['작성하다','preencher']],l:[
  ['Atendente','어떻게 오셨어요?','Em que posso ajudar?'],
  ['me','계좌를 만들고 싶은데요.','Eu gostaria de abrir uma conta.'],
  ['Atendente','신분증 가지고 오셨어요?','Trouxe um documento de identidade?'],
  ['me','네, 여기 여권이요.','Sim, aqui está o passaporte.'],
  ['Atendente','이 서류를 작성해 주세요.','Preencha este formulário, por favor.'],
  ['me','체크카드도 같이 만들 수 있어요?','Posso fazer o cartão de débito junto?'],
  ['Atendente','네, 물론이죠.','Sim, claro.']]},
 {lv:1,e:'✈️',t:'Check-in no aeroporto',tom:'educado',ctx:'Você faz o check-in para o voo.',kw:[['탑승권','cartão de embarque'],['짐','bagagem'],['창가','janela'],['통로','corredor']],l:[
  ['Atendente','여권과 탑승권 보여 주세요.','Mostre o passaporte e o cartão de embarque, por favor.'],
  ['me','여기 있습니다.','Aqui está.'],
  ['Atendente','부칠 짐이 있으세요?','Tem bagagem para despachar?'],
  ['me','네, 캐리어 하나 있어요.','Sim, uma mala.'],
  ['Atendente','창가 자리와 통로 자리 중에 어디가 좋으세요?','Prefere janela ou corredor?'],
  ['me','창가 자리로 부탁드려요.','Janela, por favor.'],
  ['Atendente','탑승은 3시 40분부터 12번 게이트에서 시작합니다.','O embarque começa às 3h40 no portão 12.'],
  ['me','감사합니다.','Obrigada.']]},
 {lv:1,e:'🧑‍🤝‍🧑',t:'Desabafo com a amiga',tom:'íntimo',ctx:'Uma amiga próxima reclama que você sumiu.',kw:[['연락','contato'],['스트레스','estresse'],['바람 쐬다','espairecer'],['피곤해 보이다','parecer cansada']],l:[
  ['Amiga','요즘 왜 이렇게 연락이 없어?','Por que você sumiu ultimamente?'],
  ['me','미안해. 회사 일 때문에 너무 바빴어.','Desculpa. Estive muito ocupada por causa do trabalho.'],
  ['Amiga','괜찮아? 얼굴이 피곤해 보여.','Tudo bem? Você parece cansada.'],
  ['me','응, 요즘 잠을 잘 못 자. 스트레스가 많아.','Sim, ultimamente não durmo bem. Muito estresse.'],
  ['Amiga','이번 주말에 같이 바람 쐬러 갈래?','Quer sair para espairecer comigo neste fim de semana?'],
  ['me','좋아! 정말 고마워.','Ótimo! Muito obrigada.']]},
 {lv:2,e:'🍽️',t:'Reclamação no restaurante',tom:'educado',ctx:'A comida está demorando demais.',kw:[['주문하다','pedir'],['확인하다','verificar'],['주방','cozinha'],['서비스','cortesia da casa']],l:[
  ['me','저기요, 주문한 음식이 아직 안 나왔어요.','Com licença, a comida que pedi ainda não saiu.'],
  ['Garçom','죄송합니다. 확인해 보겠습니다.','Desculpe. Vou verificar.'],
  ['Garçom','주방이 바빠서 10분 정도 더 걸릴 것 같아요.','A cozinha está cheia, deve demorar mais uns 10 minutos.'],
  ['me','30분 넘게 기다렸는데요. 너무 늦어요.','Já esperei mais de 30 minutos. Está demorando demais.'],
  ['Garçom','정말 죄송합니다. 음료는 서비스로 드릴게요.','Mil desculpas. A bebida fica por conta da casa.'],
  ['me','괜찮아요. 빨리 부탁드려요.','Tudo bem. Por favor, o mais rápido possível.']]},
 {lv:2,e:'🏥',t:'Consulta médica',tom:'educado',ctx:'Você está doente e vai ao médico.',kw:[['불편하다','sentir desconforto'],['열이 나다','ter febre'],['기침','tosse'],['처방하다','receitar'],['식후','após a refeição']],l:[
  ['Médico','어디가 불편하세요?','O que a senhora está sentindo?'],
  ['me','어제부터 머리가 아프고 열이 나요.','Desde ontem estou com dor de cabeça e febre.'],
  ['Médico','기침도 하세요?','Tem tosse também?'],
  ['me','네, 밤에 기침이 심해요.','Sim, à noite a tosse fica forte.'],
  ['Médico','감기 같아요. 약을 처방해 드릴게요.','Parece gripe. Vou receitar um remédio.'],
  ['me','하루에 몇 번 먹어야 돼요?','Quantas vezes por dia devo tomar?'],
  ['Médico','식후 30분에 하루 세 번 드세요.','Tome três vezes ao dia, 30 minutos após as refeições.'],
  ['me','알겠습니다. 감사합니다.','Entendi. Obrigada.']]},
 {lv:2,e:'🏠',t:'Alugando um apartamento',tom:'educado',ctx:'Você procura um lugar para morar com um corretor.',kw:[['월세','aluguel mensal'],['보증금','caução'],['관리비','taxa de condomínio'],['직접','pessoalmente']],l:[
  ['me','이 근처에 원룸 있어요?','Tem quitinete aqui perto?'],
  ['Corretor','네, 역에서 걸어서 5분 거리에 있어요.','Sim, fica a 5 minutos a pé da estação.'],
  ['me','월세가 얼마예요?','Quanto é o aluguel?'],
  ['Corretor','보증금 500만 원에 월세 50만 원이에요.','Caução de 5 milhões de wons e aluguel de 500 mil wons.'],
  ['me','관리비는 따로 내야 돼요?','A taxa de condomínio é paga à parte?'],
  ['Corretor','네, 한 달에 5만 원 정도예요.','Sim, uns 50 mil wons por mês.'],
  ['me','오늘 직접 볼 수 있을까요?','Será que posso ver pessoalmente hoje?']]},
 {lv:2,e:'📞',t:'Atendendo cliente ao telefone',tom:'formal',ctx:'Você trabalha na central de atendimento e um cliente liga reclamando.',kw:[['고객센터','central de atendimento'],['불편','transtorno'],['배송','entrega'],['지연되다','atrasar'],['예정','previsão']],l:[
  ['me','감사합니다, 고객센터입니다. 무엇을 도와드릴까요?','Central de atendimento, obrigada por ligar. Como posso ajudar?'],
  ['Cliente','지난주에 주문한 물건이 아직 안 왔어요.','O produto que pedi semana passada ainda não chegou.'],
  ['me','불편을 드려 죄송합니다. 주문 번호를 알려 주시겠어요?','Desculpe pelo transtorno. Pode me informar o número do pedido?'],
  ['Cliente','네, 2580번이에요.','Sim, é o 2580.'],
  ['me','확인해 보니 배송이 지연되고 있습니다. 내일까지 도착할 예정입니다.','Verifiquei e a entrega está atrasada. A previsão é chegar até amanhã.'],
  ['Cliente','알겠어요. 꼭 내일까지 받고 싶어요.','Entendi. Quero muito receber até amanhã.'],
  ['me','네, 다시 한번 사과드립니다. 좋은 하루 되세요.','Sim, peço desculpas mais uma vez. Tenha um bom dia.']]},
 {lv:3,e:'💼',t:'Reunião com a chefe',tom:'formal',ctx:'A líder da equipe pergunta sobre o andamento do seu projeto.',kw:[['진행 상황','andamento'],['완료되다','ser concluído'],['마감','prazo'],['보고하다','reportar'],['공유하다','compartilhar']],l:[
  ['Chefe','이번 프로젝트 진행 상황을 말씀해 주세요.','Fale sobre o andamento deste projeto, por favor.'],
  ['me','현재 70% 정도 완료되었습니다.','No momento, cerca de 70% está concluído.'],
  ['Chefe','마감까지 끝낼 수 있겠습니까?','Consegue terminar até o prazo?'],
  ['me','네, 다음 주 금요일까지 완료하겠습니다.','Sim, vou concluir até a sexta-feira da semana que vem.'],
  ['Chefe','문제가 있으면 바로 보고해 주세요.','Se houver algum problema, reporte imediatamente.'],
  ['me','알겠습니다. 진행 상황을 매일 공유하겠습니다.','Entendido. Vou compartilhar o andamento todos os dias.']]},
 {lv:3,e:'🧑‍💼',t:'Entrevista de emprego',tom:'formal',ctx:'Você está numa entrevista numa empresa coreana.',kw:[['자기소개','apresentação pessoal'],['지원하다','candidatar-se'],['장점','ponto forte'],['책임감','senso de responsabilidade'],['최선을 다하다','dar o melhor']],l:[
  ['Entrevistador','자기소개를 해 주세요.','Apresente-se, por favor.'],
  ['me','안녕하십니까. 저는 브라질에서 온 데이라고 합니다.','Olá. Eu me chamo Day e vim do Brasil.'],
  ['Entrevistador','우리 회사에 지원한 이유가 무엇입니까?','Por que você se candidatou à nossa empresa?'],
  ['me','귀사의 기술과 비전에 관심이 많아서 지원했습니다.','Candidatei-me porque tenho muito interesse na tecnologia e na visão da sua empresa.'],
  ['Entrevistador','본인의 장점은 무엇이라고 생각합니까?','Qual você acha que é o seu ponto forte?'],
  ['me','책임감이 강하고 새로운 것을 빨리 배웁니다.','Tenho muito senso de responsabilidade e aprendo coisas novas rápido.'],
  ['Entrevistador','마지막으로 하고 싶은 말이 있습니까?','Por último, gostaria de dizer algo?'],
  ['me','기회를 주신다면 최선을 다하겠습니다.','Se me derem a oportunidade, darei o meu melhor.']]},
 {lv:3,e:'👵',t:'Visita aos pais do namorado',tom:'respeito',ctx:'Primeiro encontro com os pais do namorado coreano.',kw:[['처음 뵙겠습니다','prazer em conhecer (formal)'],['초대하다','convidar'],['입에 맞다','agradar o paladar'],['부족하다','faltar, ser insuficiente']],l:[
  ['Mãe dele','어서 와요. 오느라 고생했어요.','Seja bem-vinda. Deve ter sido cansativo vir até aqui.'],
  ['me','처음 뵙겠습니다. 초대해 주셔서 감사합니다.','Muito prazer. Obrigada pelo convite.'],
  ['Mãe dele','한국 음식은 입에 맞아요?','A comida coreana agrada o seu paladar?'],
  ['me','네, 정말 맛있어요. 특히 김치찌개를 좋아해요.','Sim, é deliciosa. Gosto especialmente de kimchi jjigae.'],
  ['Pai dele','한국어를 정말 잘하시네요.','Você fala coreano muito bem.'],
  ['me','아니에요, 아직 많이 부족해요. 열심히 배우고 있어요.','Imagina, ainda tenho muito a aprender. Estou estudando bastante.']]}

 ,{lv:2,e:'📅',t:'Combinando o fim de semana',tom:'educado',ctx:'Uma colega de trabalho pergunta dos seus planos.',kw:[['주말','fim de semana'],['극장','cinema'],['어때요?','que tal?'],['-야 돼요','preciso']],l:[
  ['Colega','이번 주말에 뭐 할 거예요?','O que você vai fazer neste fim de semana?'],
  ['me','친구랑 영화 볼 거예요. 같이 갈 수 있어요?','Vou ver um filme com uma amiga. Você pode ir junto?'],
  ['Colega','미안해요, 토요일에는 일해야 돼요.','Desculpa, no sábado eu preciso trabalhar.'],
  ['me','그럼 일요일은 어때요?','Então que tal domingo?'],
  ['Colega','일요일은 괜찮아요! 몇 시에 만날까요?','Domingo dá! Que horas a gente se encontra?'],
  ['me','오후 두 시에 극장 앞에서 만나요.','Vamos nos encontrar às duas da tarde em frente ao cinema.']]}
 ,{lv:2,e:'🗺️',t:'Pedindo informação na rua',tom:'educado',ctx:'Você está perdida em Seul e pede ajuda a um senhor.',kw:[['실례합니다','com licença'],['사거리','cruzamento'],['오른쪽','direita'],['걸리다','levar (tempo)']],l:[
  ['me','실례합니다. 명동역에 어떻게 가요?','Com licença. Como eu chego à estação Myeongdong?'],
  ['Senhor','저기 사거리에서 오른쪽으로 가세요.','Naquele cruzamento, vire à direita.'],
  ['me','걸어서 갈 수 있어요?','Dá para ir a pé?'],
  ['Senhor','네, 걸어서 10분쯤 걸려요.','Sim, leva uns 10 minutos a pé.'],
  ['me','혹시 지하철로 가는 게 더 빨라요?','Por acaso é mais rápido ir de metrô?'],
  ['Senhor','아니요, 그냥 걸어가는 게 더 빨라요.','Não, é mais rápido ir a pé mesmo.'],
  ['me','정말 감사합니다!','Muito obrigada!']]}
 ,{lv:4,cat:'dorama',e:'😢',t:'Despedida no aeroporto',tom:'íntimo',ctx:'Você vai morar fora por um ano e ele vai se despedir.',kw:[['기회','oportunidade'],['놓치다','perder (deixar escapar)'],['동안','durante'],['당연하지','claro!']],l:[
  ['Ele','꼭 가야 돼?','Você precisa mesmo ir?'],
  ['me','응, 이번 기회는 놓칠 수 없어.','Sim, não posso perder essa oportunidade.'],
  ['Ele','얼마나 있을 거야?','Quanto tempo você vai ficar?'],
  ['me','1년 동안 있을 거야. 기다려 줄 수 있어?','Vou ficar um ano. Você consegue me esperar?'],
  ['Ele','당연하지. 매일 연락할게.','Claro. Vou falar com você todo dia.'],
  ['me','보고 싶을 거야. 잘 지내.','Vou sentir saudade. Se cuida.']]}
 ,{lv:4,cat:'dorama',e:'💔',t:'Reencontro depois de anos',tom:'íntimo',ctx:'Ele some por anos e aparece de repente na sua porta.',kw:[['오랜만이야','quanto tempo'],['설명하다','explicar'],['됐어','chega, deixa'],['제발','por favor (implorando)']],l:[
  ['Ele','오랜만이야. 잘 지냈어?','Quanto tempo. Você estava bem?'],
  ['me','왜 이제 왔어? 얼마나 기다렸는지 알아?','Por que só veio agora? Sabe o quanto eu esperei?'],
  ['Ele','미안해. 다 설명할게.','Desculpa. Vou explicar tudo.'],
  ['me','됐어. 듣고 싶지 않아.','Chega. Não quero ouvir.'],
  ['Ele','제발 한 번만 내 말 들어 줘.','Por favor, me escuta só uma vez.'],
  ['me','…알았어. 말해 봐.','…Tá bom. Fala.']]}
 ,{lv:4,cat:'dorama',e:'😳',t:'Confissão de amor',tom:'íntimo',ctx:'Seu melhor amigo diz que precisa falar algo sério.',kw:[['좋아하다','gostar (de alguém)'],['농담','brincadeira'],['마음','sentimento, coração'],['사실','na verdade']],l:[
  ['Ele','할 말이 있어.','Tenho uma coisa para te dizer.'],
  ['me','뭔데? 왜 그렇게 심각해?','O que é? Por que essa cara séria?'],
  ['Ele','나 너 좋아해. 처음 봤을 때부터.','Eu gosto de você. Desde a primeira vez que te vi.'],
  ['me','진짜? 농담이지?','Sério? Tá brincando, né?'],
  ['Ele','농담 아니야. 내 마음 받아 줄래?','Não é brincadeira. Você aceita o que eu sinto?'],
  ['me','사실… 나도 너 좋아해.','Na verdade… eu também gosto de você.']]}
 ,{lv:4,cat:'dorama',e:'😤',t:'Briga de casal',tom:'íntimo',ctx:'Você não atendeu o telefone e o namorado ficou preocupado.',kw:[['화를 내다','ficar bravo'],['걱정하다','preocupar-se'],['약속하다','prometer'],['화 풀다','fazer as pazes, desfazer a raiva']],l:[
  ['Ele','왜 내 전화 안 받았어?','Por que você não atendeu meu telefone?'],
  ['me','바빴어. 왜 이렇게 화를 내?','Eu estava ocupada. Por que você está tão bravo?'],
  ['Ele','걱정했잖아! 무슨 일 생긴 줄 알았어.','Eu fiquei preocupado! Achei que tinha acontecido alguma coisa.'],
  ['me','미안해. 다음부터는 꼭 연락할게.','Desculpa. Da próxima vez eu aviso, prometo.'],
  ['Ele','약속해.','Promete.'],
  ['me','약속할게. 이제 화 풀어.','Prometo. Agora não fica mais bravo.']]}
 ,{lv:4,cat:'dorama',e:'🏥',t:'Acordando no hospital',tom:'íntimo',ctx:'A cena clássica: você acorda no hospital e a amiga está do lado.',kw:[['정신이 들다','recobrar a consciência'],['교통사고','acidente de carro'],['깨어나다','acordar'],['다행이다','que alívio, ainda bem']],l:[
  ['Amiga','정신이 들어? 괜찮아?','Você acordou? Está bem?'],
  ['me','여기가 어디야? 무슨 일이 있었어?','Onde eu estou? O que aconteceu?'],
  ['Amiga','교통사고가 났어. 하루 종일 깨어나지 않았어.','Você sofreu um acidente de carro. Ficou o dia todo sem acordar.'],
  ['me','어떡해… 엄마는? 엄마한테 연락했어?','Ai, meu Deus… E a minha mãe? Você avisou ela?'],
  ['Amiga','응, 지금 오고 계셔. 걱정하지 마.','Sim, ela já está vindo. Não se preocupe.'],
  ['me','고마워. 네가 있어서 다행이야.','Obrigada. Ainda bem que você está aqui.']]}
 ,{lv:4,cat:'dorama',e:'👑',t:'A mãe rica do namorado',tom:'formal',ctx:'A mãe dele, dona de um grande grupo, quer que você se afaste.',kw:[['떨어지다','afastar-se'],['떠나다','ir embora'],['감히','como ousa'],['실례지만','com licença, me desculpe']],l:[
  ['Mãe dele','우리 아들한테서 떨어져 줘요.','Afaste-se do meu filho.'],
  ['me','죄송하지만 그럴 수 없습니다.','Desculpe, mas não posso fazer isso.'],
  ['Mãe dele','이 돈 받고 조용히 떠나요.','Pegue este dinheiro e vá embora sem fazer barulho.'],
  ['me','저는 돈 때문에 그 사람을 만나는 게 아닙니다.','Eu não estou com ele por dinheiro.'],
  ['Mãe dele','감히 나한테 그런 말을 해요?','Como ousa falar assim comigo?'],
  ['me','실례지만 이만 가 보겠습니다.','Com licença, eu já vou indo.']]}
 ,{lv:4,cat:'dorama',e:'🍶',t:'Soju com o amigo',tom:'íntimo',ctx:'Depois de um dia ruim, você desabafa com o amigo na barraquinha.',kw:[['짜증 나다','dar raiva, irritar'],['잊어버리다','esquecer'],['건배','saúde! (brinde)'],['잔소리','sermão']],l:[
  ['Amigo','오늘 무슨 일 있었어? 얼굴이 왜 그래?','Aconteceu alguma coisa hoje? Que cara é essa?'],
  ['me','회사에서 완전 혼났어. 진짜 짜증 나.','Levei uma bronca enorme no trabalho. Que raiva.'],
  ['Amigo','에이, 잊어버려. 자, 한잔해!','Ah, esquece isso. Vai, bebe uma!'],
  ['me','그래, 오늘은 마시자! 건배!','Isso, hoje vamos beber! Saúde!'],
  ['Amigo','너무 많이 마시지 마. 내일 출근해야지.','Não bebe demais. Amanhã tem trabalho.'],
  ['me','알았어, 알았어. 잔소리 좀 그만해.','Tá bom, tá bom. Para de sermão.']]}
 ,{lv:1,e:'💊',t:'Na farmácia',tom:'educado',ctx:'Você está com dor de cabeça e vai à farmácia.',kw:[['두통약','remédio para dor de cabeça'],['계속','sem parar'],['드세요','tome (com respeito)'],['식후','depois da refeição']],l:[
  ['me','머리가 아파서 왔어요. 두통약 있어요?','Vim porque estou com dor de cabeça. Tem remédio para dor de cabeça?'],
  ['Farmacêutico','네, 있어요. 언제부터 아프셨어요?','Sim, temos. Desde quando a senhora está com dor?'],
  ['me','아침부터 계속 아파요.','Está doendo sem parar desde a manhã.'],
  ['Farmacêutico','이 약을 하루에 두 번 드세요.','Tome este remédio duas vezes por dia.'],
  ['me','식사 후에 먹어야 돼요?','Tenho que tomar depois de comer?'],
  ['Farmacêutico','네, 식후에 드세요. 물도 많이 드시고요.','Sim, depois das refeições. E beba bastante água.'],
  ['me','감사합니다. 얼마예요?','Obrigada. Quanto é?']]}
 ,{lv:1,e:'🚕',t:'No táxi',tom:'educado',ctx:'Você pega um táxi em Seul.',kw:[['가 주세요','leve-me, por favor'],['막히다','ficar congestionado'],['걸리다','levar (tempo)'],['세워 주세요','pare, por favor']],l:[
  ['Motorista','어디로 가세요?','Para onde a senhora vai?'],
  ['me','서울역으로 가 주세요.','Para a Estação de Seul, por favor.'],
  ['Motorista','네. 길이 좀 막히네요.','Certo. O trânsito está meio parado.'],
  ['me','얼마나 걸릴까요?','Quanto tempo será que vai levar?'],
  ['Motorista','이십 분쯤 걸릴 거예요.','Deve levar uns 20 minutos.'],
  ['me','카드로 계산해도 돼요?','Posso pagar com cartão?'],
  ['Motorista','네, 됩니다.','Sim, pode.'],
  ['me','여기서 세워 주세요. 감사합니다!','Pare aqui, por favor. Obrigada!']]}
 ,{lv:1,e:'🏨',t:'Check-in no hotel',tom:'educado',ctx:'Você chega ao hotel para se hospedar.',kw:[['예약하다','reservar'],['묵다','hospedar-se'],['조식','café da manhã'],['포함되다','estar incluído']],l:[
  ['Recepção','어서 오세요. 예약하셨어요?','Bem-vinda. A senhora fez reserva?'],
  ['me','네, 데이 이름으로 예약했어요.','Sim, reservei no nome Day.'],
  ['Recepção','확인했습니다. 이틀 묵으시죠?','Confirmado. Vai ficar duas noites, certo?'],
  ['me','네. 조식도 포함돼 있어요?','Sim. O café da manhã está incluído?'],
  ['Recepção','네, 조식은 일곱 시부터 열 시까지입니다.','Sim, o café é das sete às dez.'],
  ['me','체크아웃은 몇 시예요?','A que horas é o check-out?'],
  ['Recepção','열한 시입니다. 좋은 시간 보내세요.','Às onze. Tenha uma ótima estadia.']]}
 ,{lv:2,e:'💇',t:'No cabeleireiro',tom:'educado',ctx:'Você quer só aparar o cabelo.',kw:[['다듬다','aparar'],['앞머리','franja'],['그대로','do jeito que está'],['염색','tintura']],l:[
  ['Cabeleireira','어떻게 해 드릴까요?','Como a senhora gostaria?'],
  ['me','끝만 조금 다듬어 주세요.','Só apare um pouco as pontas, por favor.'],
  ['Cabeleireira','앞머리도 자를까요?','Corto a franja também?'],
  ['me','아니요, 앞머리는 그대로 두세요.','Não, deixe a franja como está.'],
  ['Cabeleireira','염색도 하시겠어요?','Vai querer pintar também?'],
  ['me','오늘은 괜찮아요. 다음에 할게요.','Hoje não, obrigada. Faço da próxima vez.']]}
 ,{lv:2,e:'🍗',t:'Pedindo delivery',tom:'educado',ctx:'Você liga para pedir frango frito em casa.',kw:[['배달','entrega'],['한 마리','um (frango inteiro)'],['결제','pagamento'],['추가하다','acrescentar']],l:[
  ['Atendente','네, 행복치킨입니다.','Alô, Frango Haengbok.'],
  ['me','배달 되죠? 양념치킨 한 마리 주세요.','Vocês entregam, né? Um frango temperado, por favor.'],
  ['Atendente','주소가 어떻게 되세요?','Qual é o endereço?'],
  ['me','행복아파트 101동 1203호예요.','Apartamento Haengbok, bloco 101, número 1203.'],
  ['Atendente','사십 분 정도 걸려요. 결제는 어떻게 하실 거예요?','Leva uns 40 minutos. Como vai pagar?'],
  ['me','카드로 할게요. 콜라도 하나 추가해 주세요.','Vou pagar com cartão. Acrescente uma coca também, por favor.']]}
 ,{lv:2,e:'💌',t:'Convite de casamento',tom:'íntimo',ctx:'Sua melhor amiga conta que vai casar.',kw:[['결혼하다','casar'],['축하하다','parabenizar'],['청첩장','convite de casamento'],['신랑','noivo']],l:[
  ['Amiga','나 다음 달에 결혼해!','Eu vou casar mês que vem!'],
  ['me','진짜? 축하해! 언제 결혼해?','Sério? Parabéns! Quando você casa?'],
  ['Amiga','다음 달 십오 일 토요일이야. 꼭 와 줘.','Dia 15 do mês que vem, um sábado. Venha sem falta.'],
  ['me','당연하지! 무슨 일이 있어도 갈게.','Claro! Aconteça o que acontecer, eu vou.'],
  ['Amiga','고마워. 청첩장 보내 줄게.','Obrigada. Vou te mandar o convite.'],
  ['me','신랑은 어떤 사람이야? 너무 궁금해!','Como é o noivo? Estou muito curiosa!']]}
 ,{lv:3,e:'📱',t:'Avisando o chefe do atraso',tom:'formal',ctx:'O metrô quebrou e você liga para o seu chefe.',kw:[['고장 나다','quebrar (máquina)'],['늦다','atrasar-se'],['미루다','adiar'],['최대한','o máximo possível']],l:[
  ['me','팀장님, 죄송합니다. 지하철이 고장 나서 조금 늦을 것 같습니다.','Chefe, me desculpe. O metrô quebrou, então acho que vou me atrasar um pouco.'],
  ['Chefe','얼마나 늦을 것 같아요?','Quanto acha que vai atrasar?'],
  ['me','삼십 분 정도 늦을 것 같습니다.','Acho que uns 30 minutos.'],
  ['Chefe','알겠어요. 회의는 열 시로 미룰게요.','Entendi. Vou adiar a reunião para as dez.'],
  ['me','정말 죄송합니다. 최대한 빨리 가겠습니다.','Sinto muito mesmo. Vou chegar o mais rápido possível.'],
  ['Chefe','괜찮아요. 조심해서 와요.','Tudo bem. Venha com cuidado.']]}
 ,{lv:3,e:'🏢',t:'Reclamando do barulho',tom:'educado',ctx:'O vizinho de cima faz barulho à noite.',kw:[['아래층','andar de baixo'],['소리','som, barulho'],['조용히','em silêncio'],['앞으로','de agora em diante']],l:[
  ['me','안녕하세요, 아래층에 사는 사람인데요.','Olá, eu moro no andar de baixo.'],
  ['Vizinho','아, 네. 무슨 일이세요?','Ah, sim. O que houve?'],
  ['me','밤늦게 소리가 너무 커서 잠을 잘 수가 없어요.','À noite o barulho está muito alto e eu não consigo dormir.'],
  ['Vizinho','정말 죄송해요. 몰랐어요.','Desculpe mesmo. Eu não sabia.'],
  ['me','밤 열 시 이후에는 조금만 조용히 해 주실 수 있을까요?','Depois das dez da noite, será que vocês poderiam fazer um pouco de silêncio?'],
  ['Vizinho','네, 앞으로 조심할게요.','Sim, de agora em diante vou tomar cuidado.']]}
 ,{lv:4,cat:'dorama',e:'🌧️',t:'Guarda-chuva na chuva',tom:'educado',ctx:'Começa a chover e um colega aparece com um guarda-chuva.',kw:[['우산','guarda-chuva'],['그치다','parar (a chuva)'],['잘해 주다','ser gentil com alguém'],['고백하다','declarar-se']],l:[
  ['Ele','우산 없어요? 같이 써요.','Está sem guarda-chuva? Vamos dividir.'],
  ['me','괜찮아요. 금방 그칠 거예요.','Tudo bem. Já vai parar.'],
  ['Ele','감기 걸려요. 이리 와요.','Você vai pegar um resfriado. Vem cá.'],
  ['me','…고마워요. 근데 왜 이렇게 잘해 줘요?','…Obrigada. Mas por que você é tão gentil comigo?'],
  ['Ele','몰라요? 당신이 좋으니까요.','Não sabe? É porque eu gosto de você.'],
  ['me','지금… 고백하는 거예요?','Agora… você está se declarando?']]}
 ,{lv:4,cat:'dorama',e:'💼',t:'Casamento por contrato',tom:'formal',ctx:'O CEO da empresa faz uma proposta inesperada.',kw:[['계약 결혼','casamento por contrato'],['하필','justamente'],['조건','condição'],['절대','de jeito nenhum']],l:[
  ['CEO','저랑 계약 결혼 하시죠.','Faça um casamento por contrato comigo.'],
  ['me','네? 지금 농담하시는 거죠?','O quê? O senhor está brincando, né?'],
  ['CEO','농담 아닙니다. 딱 일 년만입니다.','Não é brincadeira. É só por um ano.'],
  ['me','왜 하필 저예요?','Por que justamente eu?'],
  ['CEO','당신은 나한테 관심이 없으니까요. 그게 조건입니다.','Porque você não tem interesse em mim. Essa é a condição.'],
  ['me','좋아요. 대신 절대 저를 좋아하시면 안 돼요.','Tudo bem. Mas, em troca, o senhor nunca pode se apaixonar por mim.']]}
 ,{lv:4,cat:'dorama',e:'😠',t:'Ciúmes',tom:'íntimo',ctx:'Seu namorado viu você conversando com um colega.',kw:[['아까','agora há pouco'],['질투하다','ter ciúmes'],['신경 쓰이다','incomodar, não sair da cabeça'],['밖에 없다','só existe']],l:[
  ['Ele','아까 그 남자 누구야?','Quem era aquele cara agora há pouco?'],
  ['me','회사 동료야. 왜? 질투해?','É um colega de trabalho. Por quê? Está com ciúmes?'],
  ['Ele','질투는 무슨. 그냥 궁금해서.','Que ciúmes que nada. Só fiquei curioso.'],
  ['me','얼굴이 빨개졌는데?','Mas o seu rosto ficou vermelho?'],
  ['Ele','아니거든! …조금 신경 쓰였어.','Não ficou! …Só me incomodou um pouquinho.'],
  ['me','바보. 나한테는 너밖에 없어.','Bobo. Para mim, só existe você.']]}
 ,{lv:4,cat:'dorama',e:'🤫',t:'O segredo revelado',tom:'íntimo',ctx:'Você descobre que sua melhor amiga escondeu algo.',kw:[['상처받다','ficar magoado(a)'],['잘못','culpa, erro'],['사이','relação entre pessoas'],['약속하다','prometer']],l:[
  ['me','왜 나한테 말 안 했어?','Por que você não me contou?'],
  ['Amiga','미안해. 네가 상처받을까 봐 그랬어.','Desculpa. Fiz isso com medo de você se magoar.'],
  ['me','다른 사람한테 듣는 게 더 상처야.','Ouvir isso de outra pessoa machuca mais.'],
  ['Amiga','알아. 정말 미안해. 다 내 잘못이야.','Eu sei. Desculpa mesmo. A culpa é toda minha.'],
  ['me','이제 우리 사이에 비밀은 없기로 해.','De agora em diante, nada de segredos entre nós.'],
  ['Amiga','응, 약속할게.','Tá, eu prometo.']]}
 ,{lv:4,cat:'dorama',e:'💔',t:'Encontro com o ex',tom:'íntimo',ctx:'Você esbarra no ex-namorado depois de anos.',kw:[['그럭저럭','mais ou menos'],['생각나다','lembrar, vir à cabeça'],['이제 와서','só agora (tarde demais)'],['지난 일','coisa do passado']],l:[
  ['Ex','오랜만이다. 잘 지냈어?','Quanto tempo. Você estava bem?'],
  ['me','응, 그럭저럭. 너는?','Sim, mais ou menos. E você?'],
  ['Ex','나는… 가끔 네 생각 났어.','Eu… às vezes lembrava de você.'],
  ['me','이제 와서 그런 말 하지 마.','Não venha falar isso agora.'],
  ['Ex','미안. 그때는 내가 너무 어렸어.','Desculpa. Naquela época eu era muito imaturo.'],
  ['me','다 지난 일이야. 잘 지내.','Já passou. Se cuida.']]}
 ,{lv:4,cat:'dorama',e:'👵',t:'Visita à vovó',tom:'respeito',ctx:'Você visita a avó no interior depois de muito tempo.',kw:[['우리 강아지','meu amorzinho (carinho de avó)'],['얼굴이 상하다','ficar com o rosto abatido'],['금방','rapidinho'],['오래오래','por muito, muito tempo']],l:[
  ['Vovó','아이고, 우리 강아지 왔어?','Ai, meu amorzinho chegou?'],
  ['me','할머니, 저 왔어요! 보고 싶었어요.','Vó, cheguei! Senti saudade.'],
  ['Vovó','밥은 먹었니? 얼굴이 많이 상했네.','Já comeu? Você está com o rosto abatido.'],
  ['me','아직 안 먹었어요. 할머니 된장찌개 먹고 싶어요.','Ainda não comi. Quero o doenjang jjigae da vó.'],
  ['Vovó','그래, 금방 해 줄게. 조금만 기다려.','Tá bom, faço rapidinho. Espera só um pouquinho.'],
  ['me','할머니, 건강하게 오래오래 사세요.','Vó, viva muitos e muitos anos com saúde.']]}
 ,{lv:4,cat:'dorama',e:'🏃',t:'Não vá!',tom:'íntimo',ctx:'Ele vai embora da cidade e você corre atrás dele.',kw:[['가지 마','não vá'],['결정하다','decidir'],['기회','chance'],['믿다','confiar']],l:[
  ['me','잠깐만! 가지 마!','Espera! Não vai!'],
  ['Ele','왜 왔어… 이미 결정했어.','Por que você veio… eu já decidi.'],
  ['me','나한테 한 번만 기회를 줘.','Me dá só mais uma chance.'],
  ['Ele','나도 떠나고 싶지 않아. 근데…','Eu também não quero ir embora. Mas…'],
  ['me','근데 뭐? 우리 같이 방법을 찾자.','Mas o quê? Vamos achar um jeito juntos.'],
  ['Ele','…그래. 너만 믿을게.','…Tá. Vou confiar só em você.']]}
 ,{lv:4,cat:'dorama',e:'👔',t:'O chefe exigente',tom:'formal',ctx:'O diretor não gostou do seu relatório.',kw:[['보고서','relatório'],['틀리다','estar errado'],['가져오다','trazer'],['실망시키다','decepcionar']],l:[
  ['Diretor','이게 보고서입니까? 다시 해 오세요.','Isto é um relatório? Refaça.'],
  ['me','어떤 부분이 문제인지 말씀해 주시겠습니까?','Poderia me dizer qual parte é o problema?'],
  ['Diretor','숫자가 다 틀렸어요. 내일 아침까지 다시 가져오세요.','Os números estão todos errados. Traga de novo até amanhã de manhã.'],
  ['me','알겠습니다. 다시 확인하겠습니다.','Entendido. Vou verificar tudo de novo.'],
  ['Diretor','이번이 마지막 기회입니다.','Esta é a última chance.'],
  ['me','네, 실망시켜 드리지 않겠습니다.','Sim, não vou decepcioná-lo.']]}
 ,{lv:4,cat:'dorama',e:'👭',t:'Briga de irmãs',tom:'íntimo',ctx:'Sua irmã mais nova descobre que você pegou a roupa dela.',kw:[['언니','irmã mais velha (dito por mulher)'],['빌리다','pegar emprestado'],['물어보다','perguntar'],['사다','pagar para alguém']],l:[
  ['Irmã','언니, 내 옷 또 입었지?','Unni, você vestiu a minha roupa de novo, né?'],
  ['me','잠깐 빌린 거야. 왜 이렇게 화를 내?','Só peguei emprestado rapidinho. Por que tanta raiva?'],
  ['Irmã','말도 안 하고 가져가니까 그렇지!','É porque você pega sem nem avisar!'],
  ['me','알았어, 알았어. 다음부터는 꼭 물어볼게.','Tá bom, tá bom. Da próxima vez eu pergunto, sem falta.'],
  ['Irmã','그럼 오늘 저녁은 언니가 사.','Então hoje o jantar é por sua conta, unni.'],
  ['me','하… 그래, 내가 살게.','Ah… tá, eu pago.']]}
 ,{lv:4,cat:'dorama',e:'🎂',t:'Festa surpresa',tom:'íntimo',ctx:'Seus amigos preparam uma surpresa de aniversário.',kw:[['몰래','escondido'],['감동','emoção (ficar comovida)'],['소원을 빌다','fazer um pedido'],['촛불','vela']],l:[
  ['Amigos','서프라이즈! 생일 축하해!','Surpresa! Feliz aniversário!'],
  ['me','헐, 대박! 다들 언제 준비했어?','Caramba, que demais! Quando vocês prepararam tudo?'],
  ['Amigo','일주일 전부터 몰래 준비했지.','A gente preparou escondido desde a semana passada.'],
  ['me','진짜 감동이야. 울 것 같아.','Estou muito emocionada. Acho que vou chorar.'],
  ['Amigo','울지 마! 빨리 소원 빌고 촛불 꺼.','Não chora! Faz logo um pedido e apaga as velas.'],
  ['me','고마워, 다들. 사랑해!','Obrigada, gente. Amo vocês!']]}
 ,{lv:4,dif:1,e:'🏥',t:'Pai internado às pressas',tom:'educado',ctx:'Família · Seu pai foi levado ao pronto-socorro e você conversa com o médico.',kw:[['응급실','pronto-socorro'],['쓰러지다','desmaiar, cair'],['뇌졸중','AVC, derrame'],['수술','cirurgia'],['고비','momento crítico'],['보호자','acompanhante responsável']],l:[
  ['me','선생님, 저희 아버지는 어떠세요? 갑자기 쓰러지셨어요.','Doutor, como está o meu pai? Ele desmaiou de repente.'],
  ['Médico','보호자분이세요? 검사 결과 뇌졸중이 의심됩니다.','A senhora é a responsável? Pelos exames, suspeitamos de AVC.'],
  ['me','네? 그럼 수술을 해야 하나요?','O quê? Então ele precisa operar?'],
  ['Médico','네, 최대한 빨리 수술하는 게 좋겠습니다. 여기 동의서에 서명해 주세요.','Sim, o ideal é operar o quanto antes. Assine este termo de consentimento, por favor.'],
  ['me','위험한 수술인가요? 솔직하게 말씀해 주세요.','É uma cirurgia arriscada? Me diga com sinceridade.'],
  ['Médico','쉽지 않지만, 오늘 밤만 잘 넘기시면 고비는 넘기실 겁니다.','Não é fácil, mas se ele passar bem por esta noite, o momento crítico terá passado.'],
  ['me','제발 아버지를 살려 주세요.','Por favor, salve o meu pai.']]}
 ,{lv:4,dif:1,e:'⚖️',t:'Briga por herança',tom:'íntimo',ctx:'Família · Depois do enterro da mãe, você e seu irmão discutem sobre o apartamento.',kw:[['유산','herança'],['장례식','enterro, funeral'],['나누다','dividir'],['욕심','ganância'],['간병하다','cuidar de um doente'],['억울하다','sentir-se injustiçado(a)']],l:[
  ['Irmão','엄마 아파트는 팔아서 반씩 나누자.','Vamos vender o apartamento da mamãe e dividir meio a meio.'],
  ['me','장례식 끝난 지 일주일밖에 안 됐어. 벌써 그 얘기를 해야 돼?','Faz só uma semana que acabou o enterro. Já precisa falar disso?'],
  ['Irmão','언젠가는 해야 할 얘기잖아.','É uma conversa que vamos ter que ter algum dia.'],
  ['me','엄마 아프실 때 삼 년 동안 간병한 건 나야. 오빠는 한 번도 안 왔잖아.','Quem cuidou da mamãe por três anos quando ela ficou doente fui eu. Você não veio nenhuma vez.'],
  ['Irmão','나도 일 때문에 바빴어. 너만 힘들었던 거 아니야.','Eu também estava ocupado com o trabalho. Não foi só você que sofreu.'],
  ['me','억울해서 그래. 돈 문제가 아니라 오빠 태도가 문제야.','É que eu me sinto injustiçada. O problema não é o dinheiro, é a sua atitude.'],
  ['Irmão','…미안하다. 내가 욕심부린 것 같아.','…Desculpa. Acho que fui ganancioso.']]}
 ,{lv:4,dif:1,e:'💍',t:'A mãe contra o namoro',tom:'íntimo',ctx:'Família · Sua mãe não aceita o seu namorado.',kw:[['반대하다','ser contra'],['형편','condição financeira'],['고생하다','passar dificuldade'],['인정하다','reconhecer, aceitar'],['책임지다','assumir a responsabilidade']],l:[
  ['Mãe','그 사람이랑 결혼은 절대 안 돼. 엄마는 반대야.','Casar com aquele rapaz, de jeito nenhum. Eu sou contra.'],
  ['me','엄마, 아직 제대로 만나 보지도 않았잖아요.','Mãe, a senhora nem conheceu ele direito ainda.'],
  ['Mãe','집안 형편도 어렵고 직장도 불안하다면서. 너 고생하는 거 못 봐.','Dizem que a família dele passa aperto e o emprego é instável. Não consigo te ver passando dificuldade.'],
  ['me','돈보다 저를 아끼는 마음이 더 중요해요.','Mais importante que dinheiro é o carinho que ele tem por mim.'],
  ['Mãe','사랑만으로 사는 게 아니야. 너도 살아 보면 알아.','Ninguém vive só de amor. Você vai ver quando viver.'],
  ['me','한 번만 만나 주세요. 그래도 싫으시면 그때 다시 얘기해요.','Encontre ele só uma vez. Se mesmo assim não gostar, a gente conversa de novo.'],
  ['Mãe','…알았다. 한 번만이야.','…Está bem. Só uma vez.']]}
 ,{lv:4,dif:1,e:'💸',t:'A amiga que não devolve o dinheiro',tom:'íntimo',ctx:'Amigos · Você emprestou dinheiro há meses e precisa cobrar.',kw:[['빌려주다','emprestar (para alguém)'],['갚다','pagar uma dívida'],['사정','situação, circunstância'],['핑계','desculpa (pretexto)'],['우정','amizade'],['불편하다','ficar desconfortável']],l:[
  ['me','이런 얘기 하기 불편한데… 지난봄에 빌려준 돈 언제 갚을 수 있어?','É desconfortável falar disso… quando você consegue me pagar o dinheiro que te emprestei na primavera?'],
  ['Amiga','아, 미안. 요즘 사정이 좀 안 좋아서.','Ah, desculpa. É que a minha situação não anda boa.'],
  ['me','석 달 전에도 똑같이 말했잖아. 나도 급하게 필요해.','Você disse a mesma coisa três meses atrás. Eu também estou precisando com urgência.'],
  ['Amiga','왜 이렇게 야박하게 굴어? 우리 친구잖아.','Por que você está sendo tão dura? A gente é amiga.'],
  ['me','친구니까 더 솔직하게 말하는 거야. 핑계 말고 날짜를 정해 줘.','É justamente por sermos amigas que estou sendo sincera. Em vez de desculpa, me dá uma data.'],
  ['Amiga','…다음 달 말까지 반이라도 먼저 보낼게.','…Até o fim do mês que vem eu te mando pelo menos a metade.'],
  ['me','고마워. 돈 때문에 우정까지 잃고 싶지 않아.','Obrigada. Não quero perder a nossa amizade por causa de dinheiro.']]}
 ,{lv:4,dif:1,e:'🗣️',t:'Fofoca pelas costas',tom:'íntimo',ctx:'Amigos · Você descobre que uma amiga falou mal de você para o grupo.',kw:[['뒤에서','pelas costas'],['험담하다','falar mal'],['오해','mal-entendido'],['배신감','sensação de traição'],['변명','justificativa, desculpa']],l:[
  ['me','너 내 뒤에서 내 험담했다며?','Disseram que você falou mal de mim pelas costas?'],
  ['Amiga','누가 그래? 그건 오해야.','Quem disse isso? Isso é um mal-entendido.'],
  ['me','단톡방 캡처까지 봤어. 변명하지 마.','Eu vi até o print do grupo. Não venha se justificar.'],
  ['Amiga','…그때 너한테 서운한 게 있어서 그랬어.','…Eu fiz aquilo porque estava magoada com você naquela época.'],
  ['me','서운하면 나한테 직접 말했어야지. 배신감 느껴.','Se estava magoada, devia ter falado comigo direto. Estou me sentindo traída.'],
  ['Amiga','맞아, 내가 비겁했어. 정말 미안해.','Você tem razão, fui covarde. Desculpa mesmo.'],
  ['me','당분간은 좀 거리를 두고 싶어.','Por enquanto, quero manter uma certa distância.']]}
 ,{lv:4,dif:1,e:'😮‍💨',t:'Amigo esgotado',tom:'íntimo',ctx:'Amigos · Um amigo próximo está no limite por causa do trabalho.',kw:[['번아웃','esgotamento (burnout)'],['버티다','aguentar'],['한계','limite'],['휴직','licença do trabalho'],['상담','aconselhamento, terapia'],['곁에 있다','estar do lado']],l:[
  ['me','요즘 연락도 잘 안 되고… 무슨 일 있어?','Ultimamente nem consigo falar com você… aconteceu alguma coisa?'],
  ['Amigo','그냥 다 지쳤어. 아침에 일어나는 것도 힘들어.','Só estou cansado de tudo. Até levantar de manhã está difícil.'],
  ['me','회사 때문이야? 너무 무리하는 것 같았어.','É por causa da empresa? Parecia que você estava se esforçando demais.'],
  ['Amigo','응. 더 이상 버틸 수가 없어. 한계인 것 같아.','É. Não consigo mais aguentar. Acho que cheguei no limite.'],
  ['me','혼자 참지 마. 전문가한테 상담 받아 보는 건 어때? 휴직도 생각해 봐.','Não aguente sozinho. Que tal conversar com um profissional? Pensa também em tirar uma licença.'],
  ['Amigo','그래야 할 것 같아. 들어 줘서 고마워.','Acho que vou ter que fazer isso. Obrigado por me ouvir.'],
  ['me','무슨 일이 있어도 내가 곁에 있을게.','Aconteça o que acontecer, eu vou estar do seu lado.']]}
 ,{lv:4,dif:1,e:'📉',t:'Demissão em massa',tom:'formal',ctx:'Trabalho · O RH chama você para uma reunião inesperada.',kw:[['구조조정','reestruturação (cortes)'],['권고사직','demissão "sugerida" pela empresa'],['퇴직금','verba rescisória'],['위로금','indenização extra'],['통보하다','notificar, comunicar'],['납득하다','aceitar, se convencer']],l:[
  ['RH','회사 사정이 어려워서 구조조정을 하게 됐습니다.','Por causa da situação difícil da empresa, decidimos fazer uma reestruturação.'],
  ['me','설마 저도 대상인가요?','Não me diga que eu também estou na lista?'],
  ['RH','죄송하지만 권고사직 대상에 포함되셨습니다.','Sinto muito, mas a senhora foi incluída nas demissões.'],
  ['me','십 년을 일했는데 이렇게 갑자기 통보하시는 건 납득이 안 됩니다.','Trabalhei aqui dez anos e não consigo aceitar ser comunicada assim, de repente.'],
  ['RH','이해합니다. 퇴직금과 별도로 위로금 육 개월분을 드립니다.','Eu entendo. Além da verba rescisória, a senhora vai receber uma indenização de seis meses.'],
  ['me','조건을 서면으로 받아 보고 결정하겠습니다.','Quero receber as condições por escrito e depois vou decidir.'],
  ['RH','네, 오늘 중으로 메일 드리겠습니다.','Certo, envio por e-mail ainda hoje.']]}
 ,{lv:4,dif:1,e:'🧾',t:'O chefe levou o crédito',tom:'formal',ctx:'Trabalho · Seu chefe apresentou o seu projeto como se fosse dele.',kw:[['기획안','proposta de projeto'],['공','mérito, crédito'],['가로채다','roubar, tomar para si'],['정당하다','justo, legítimo'],['평가','avaliação'],['인사팀','RH']],l:[
  ['me','부장님, 오늘 회의에서 발표하신 기획안 말인데요.','Diretor, é sobre a proposta que o senhor apresentou hoje na reunião.'],
  ['Chefe','아, 반응 좋았지. 왜요?','Ah, a reação foi boa, né. Por quê?'],
  ['me','그건 제가 석 달 동안 준비한 기획안인데, 제 이름이 하나도 없었습니다.','Essa é a proposta que eu preparei durante três meses, e o meu nome não apareceu em lugar nenhum.'],
  ['Chefe','팀 성과니까 팀장이 발표하는 게 당연하죠.','É resultado da equipe, então é natural o chefe apresentar.'],
  ['me','발표는 괜찮습니다. 하지만 평가에는 정당하게 반영해 주셨으면 합니다.','Apresentar tudo bem. Mas eu gostaria que isso fosse considerado de forma justa na minha avaliação.'],
  ['Chefe','…알겠어요. 다음 회의 때 기여한 사람을 밝힐게요.','…Está bem. Na próxima reunião vou dizer quem contribuiu.'],
  ['me','감사합니다. 안 그러면 인사팀에 정식으로 이야기할 생각이었습니다.','Obrigada. Caso contrário, eu pretendia levar isso formalmente ao RH.']]}
 ,{lv:4,dif:1,e:'💰',t:'Negociando o salário',tom:'formal',ctx:'Trabalho · Você pede aumento ao diretor.',kw:[['연봉','salário anual'],['인상','aumento'],['성과','resultado, desempenho'],['시장 가격','valor de mercado'],['검토하다','analisar'],['이직','trocar de emprego']],l:[
  ['me','이사님, 연봉 협상 관련해서 말씀드릴 게 있습니다.','Diretor, tenho algo a dizer sobre a negociação salarial.'],
  ['Diretor','말해 보세요.','Pode falar.'],
  ['me','올해 제 팀 매출이 삼십 퍼센트 늘었습니다. 그만큼 연봉 인상을 요청드립니다.','Este ano as vendas da minha equipe cresceram 30%. Por isso, peço um aumento salarial à altura.'],
  ['Diretor','회사 상황상 오 퍼센트 이상은 어렵습니다.','Pela situação da empresa, mais de 5% fica difícil.'],
  ['me','제 경력의 시장 가격을 보면 최소 십오 퍼센트는 돼야 합니다. 사실 다른 회사에서 제안도 받았습니다.','Pelo valor de mercado da minha experiência, deveria ser pelo menos 15%. Na verdade, recebi uma proposta de outra empresa.'],
  ['Diretor','이직을 생각하고 있다는 겁니까?','Está me dizendo que pensa em mudar de emprego?'],
  ['me','남고 싶습니다. 그래서 먼저 솔직하게 말씀드리는 겁니다.','Eu quero ficar. Por isso estou falando com sinceridade primeiro.'],
  ['Diretor','알겠습니다. 다음 주까지 검토해 보겠습니다.','Entendido. Vou analisar até a semana que vem.']]}
 ,{lv:4,dif:1,e:'🚨',t:'Erro grave com o cliente',tom:'formal',ctx:'Trabalho · Um erro da sua equipe causou prejuízo ao cliente.',kw:[['실수','erro'],['손해','prejuízo'],['배상하다','indenizar'],['재발 방지','evitar que se repita'],['신뢰','confiança'],['대책','medida, solução']],l:[
  ['Cliente','납품이 일주일이나 늦어서 저희가 큰 손해를 봤습니다.','A entrega atrasou uma semana inteira e tivemos um grande prejuízo.'],
  ['me','정말 면목이 없습니다. 저희 쪽 실수가 맞습니다.','Não tenho nem como me justificar. O erro foi mesmo do nosso lado.'],
  ['Cliente','사과만으로는 해결이 안 됩니다. 어떻게 책임지실 거예요?','Só pedir desculpas não resolve. Como vão assumir a responsabilidade?'],
  ['me','발생한 손해는 계약서에 따라 배상해 드리겠습니다.','Vamos indenizar o prejuízo de acordo com o contrato.'],
  ['Cliente','재발 방지 대책도 서면으로 보내 주세요.','Mandem também por escrito as medidas para que isso não se repita.'],
  ['me','네, 내일까지 보내 드리겠습니다. 신뢰를 회복할 수 있도록 최선을 다하겠습니다.','Sim, envio até amanhã. Vamos fazer o possível para recuperar a sua confiança.']]}
 ,{lv:4,dif:1,e:'🚗',t:'Batida de carro',tom:'educado',ctx:'Outros · Outro carro bateu no seu e o motorista quer resolver sem seguro.',kw:[['사고','acidente'],['과실','culpa (em acidente)'],['보험 처리','acionar o seguro'],['합의하다','fazer acordo'],['블랙박스','câmera do carro'],['신고하다','registrar ocorrência']],l:[
  ['Motorista','괜찮으세요? 제가 잠깐 딴 데를 봐서…','A senhora está bem? Eu me distraí um segundo…'],
  ['me','다친 데는 없는데 차가 많이 찌그러졌네요.','Não me machuquei, mas o carro amassou bastante.'],
  ['Motorista','보험 처리하면 보험료가 올라가서… 그냥 현금으로 합의하면 안 될까요?','Se acionar o seguro, a mensalidade sobe… será que não dá para a gente fazer um acordo em dinheiro?'],
  ['me','수리비가 얼마 나올지 몰라서 그건 어렵겠어요.','Não sei quanto vai sair o conserto, então fica difícil.'],
  ['Motorista','과실은 제가 인정할게요.','Eu admito que a culpa foi minha.'],
  ['me','그럼 블랙박스 영상도 있으니까 보험사에 연락하고 경찰에도 신고할게요.','Então, como tem o vídeo da câmera do carro, vou ligar para a seguradora e registrar na polícia.']]}
 ,{lv:4,dif:1,e:'🏠',t:'O dono do apartamento',tom:'educado',ctx:'Outros · O proprietário quer aumentar muito o aluguel no meio do contrato.',kw:[['집주인','proprietário'],['월세','aluguel mensal'],['보증금','caução'],['계약 기간','prazo do contrato'],['일방적으로','de forma unilateral'],['법적으로','legalmente']],l:[
  ['Proprietário','다음 달부터 월세를 이십만 원 올려야겠어요.','A partir do mês que vem vou ter que aumentar o aluguel em 200 mil wons.'],
  ['me','아직 계약 기간이 일 년이나 남았는데요?','Mas ainda falta um ano inteiro de contrato?'],
  ['Proprietário','요즘 시세가 올라서 어쩔 수 없어요.','Os preços subiram ultimamente, não tem jeito.'],
  ['me','계약 중에 일방적으로 올리시는 건 법적으로 문제가 될 수 있어요.','Aumentar de forma unilateral no meio do contrato pode ser um problema legalmente.'],
  ['Proprietário','싫으면 나가시든가요. 보증금은 돌려 드릴게요.','Se não quiser, pode sair. Eu devolvo a caução.'],
  ['me','계약서대로 해 주세요. 계속 이러시면 전문가와 상담하겠습니다.','Cumpra o que está no contrato. Se continuar assim, vou consultar um especialista.']]}
 ,{lv:4,dif:1,e:'👛',t:'Carteira roubada na delegacia',tom:'formal',ctx:'Outros · Roubaram sua bolsa no metrô e você vai à polícia.',kw:[['경찰서','delegacia'],['소매치기','batedor de carteira'],['분실 신고','registro de perda'],['신분증','documento de identidade'],['정지하다','bloquear (cartão)'],['연락처','contato']],l:[
  ['Policial','무슨 일로 오셨습니까?','O que a traz aqui?'],
  ['me','지하철에서 소매치기를 당한 것 같아요. 지갑이 없어졌어요.','Acho que fui roubada por um batedor de carteira no metrô. Minha carteira sumiu.'],
  ['Policial','언제, 어디서 마지막으로 확인하셨어요?','Quando e onde a senhora viu a carteira pela última vez?'],
  ['me','한 시간 전쯤 강남역에서요. 신분증이랑 카드가 다 들어 있었어요.','Há mais ou menos uma hora, na estação Gangnam. Estavam lá a identidade e todos os cartões.'],
  ['Policial','카드는 바로 정지하셨습니까?','A senhora já bloqueou os cartões?'],
  ['me','네, 오자마자 정지했어요.','Sim, bloqueei assim que cheguei aqui.'],
  ['Policial','여기 서류 작성해 주시고 연락처 남겨 주세요. 찾으면 바로 연락드리겠습니다.','Preencha este formulário e deixe o seu contato. Se encontrarmos, ligamos na hora.']]}
 ,{lv:4,dif:1,e:'💬',t:'Conversa difícil com o marido',tom:'íntimo',ctx:'Família · O casal discute sobre se mudar para outra cidade.',kw:[['발령','transferência (no trabalho)'],['상의하다','consultar, conversar antes'],['희생하다','sacrificar-se'],['포기하다','desistir'],['존중하다','respeitar'],['타협','meio-termo']],l:[
  ['Marido','나 부산으로 발령 났어. 다음 달부터야.','Fui transferido para Busan. Começa mês que vem.'],
  ['me','그걸 왜 이제 말해? 나랑 상의도 없이?','Por que só me fala agora? Sem nem conversar comigo antes?'],
  ['Marido','나도 갑자기 들었어. 같이 가 줄 수 있지?','Eu também soube de repente. Você vem comigo, né?'],
  ['me','그럼 내 일은? 내가 또 희생해야 돼?','E o meu trabalho? Sou eu que vou ter que me sacrificar de novo?'],
  ['Marido','네 일을 포기하라는 게 아니야. 같이 방법을 찾자는 거지.','Não estou dizendo para você desistir do seu trabalho. Estou dizendo para a gente achar um jeito juntos.'],
  ['me','그럼 내 결정도 존중해 줘. 일 년만 주말 부부로 지내 보자.','Então respeite também a minha decisão. Vamos tentar um ano como casal de fim de semana.'],
  ['Marido','…좋아. 그게 우리 타협점이네.','…Combinado. Esse é o nosso meio-termo.']]}
 ,{lv:4,cat:'dorama',e:'📱',t:'Ligação de madrugada',tom:'íntimo',ctx:'Seu namorado liga de madrugada com a voz estranha.',kw:[['무슨 일이야','o que aconteceu?'],['그냥','só, à toa'],['보고 싶다','estar com saudade'],['그럼','então']],l:[
  ['me','여보세요? 무슨 일이야? 왜 이 시간에 전화했어?','Alô? O que aconteceu? Por que ligou a essa hora?'],
  ['Ele','그냥… 목소리 듣고 싶어서.','Só… queria ouvir a sua voz.'],
  ['me','왜? 무슨 일 있어? 괜찮아?','Por quê? Aconteceu alguma coisa? Você está bem?'],
  ['Ele','응, 괜찮아. 그냥 보고 싶어.','Sim, estou bem. Só estou com saudade.'],
  ['me','바보. 그럼 내일 일찍 만나자.','Bobo. Então vamos nos ver cedo amanhã.'],
  ['Ele','알았어. 잘 자.','Tá bom. Dorme bem.']]}
 ,{lv:4,cat:'dorama',e:'🍜',t:'Ensinando a fazer lámen',tom:'íntimo',ctx:'Seu amigo tenta fazer lámen pela primeira vez.',kw:[['이렇게','assim'],['어떻게','como'],['아니면','ou então'],['알았어','tá bom']],l:[
  ['Ele','이거 어떻게 해? 물 먼저 넣어?','Como faz isso? Coloca a água primeiro?'],
  ['me','응, 물 먼저. 그리고 끓으면 면 넣어.','Sim, a água primeiro. E quando ferver, coloca o macarrão.'],
  ['Ele','이렇게? 아니면 반으로 잘라?','Assim? Ou então corto no meio?'],
  ['me','그냥 넣어도 돼. 그렇게!','Pode colocar inteiro. Isso, desse jeito!'],
  ['Ele','알았어. 와, 진짜 맛있다!','Tá bom. Nossa, muito gostoso!'],
  ['me','거봐, 쉽지?','Viu? É fácil, né?']]}
 ,{lv:4,cat:'dorama',e:'🙊',t:'A fofoca do escritório',tom:'íntimo',ctx:'Sua amiga descobriu um segredo no trabalho.',kw:[['대박','que demais'],['설마','não pode ser'],['그랬구나','ah, então foi isso'],['아무튼','enfim']],l:[
  ['Amiga','야, 대박 소식 있어. 김 대리 결혼한대!','Ei, tenho uma notícia bombástica. O Kim do escritório vai casar!'],
  ['me','헐, 진짜? 누구랑?','Caramba, sério? Com quem?'],
  ['Amiga','우리 팀 수진 씨랑!','Com a Sujin, do nosso time!'],
  ['me','설마! 그래서 둘이 맨날 같이 점심 먹었구나.','Não pode ser! Então é por isso que os dois almoçavam juntos todo dia.'],
  ['Amiga','그랬구나… 나만 몰랐어.','Ah, então foi isso… Só eu não sabia.'],
  ['me','아무튼 축하해 줘야겠다.','Enfim, a gente tem que dar os parabéns.']]}
 ,{lv:4,cat:'dorama',e:'🚪',t:'Esperando na porta',tom:'íntimo',ctx:'Depois de uma briga, ele te espera na frente de casa.',kw:[['미안하다','sentir muito'],['그만해','chega'],['진짜로','de verdade'],['알지','sabe, né?']],l:[
  ['me','왜 왔어? 할 말 없어.','Por que veio? Não tenho nada para falar.'],
  ['Ele','미안해. 내가 잘못했어.','Desculpa. Eu errei.'],
  ['me','그만해. 맨날 미안하다고만 하잖아.','Chega. Você sempre só pede desculpa.'],
  ['Ele','알아. 이번엔 진짜로 바뀔게. 내 마음 알지?','Eu sei. Desta vez eu mudo de verdade. Você sabe o que eu sinto, né?'],
  ['me','…알았어. 이번이 마지막이야.','…Tá bom. É a última vez.'],
  ['Ele','고마워. 들어가, 추워.','Obrigado. Entra, está frio.']]}
 ,{lv:4,cat:'dorama',e:'🎓',t:'Resultado do vestibular',tom:'íntimo',ctx:'Sua irmã mais nova espera o resultado da faculdade.',kw:[['어떡해','e agora?'],['떨리다','ficar nervosa'],['합격','aprovação'],['역시','é por isso que']],l:[
  ['Irmã','언니, 어떡해… 너무 떨려.','Unnie, e agora… estou muito nervosa.'],
  ['me','괜찮아. 같이 보자. 빨리 눌러 봐.','Tudo bem. Vamos ver juntas. Clica logo.'],
  ['Irmã','헉… 합격이야! 언니, 나 합격했어!','Ah… passei! Unnie, eu passei!'],
  ['me','대박! 역시 우리 동생 최고야!','Que demais! É por isso que a minha irmã é a melhor!'],
  ['Irmã','진짜 고마워, 언니.','Obrigada mesmo, unnie.'],
  ['me','오늘 저녁은 내가 살게!','Hoje o jantar é por minha conta!']]}
 ,{lv:4,cat:'dorama',e:'🕵️',t:'Quem é ela?',tom:'íntimo',ctx:'Você vê o namorado abraçando uma mulher no café.',kw:[['누구야','quem é?'],['오해','mal-entendido'],['사촌','primo(a)'],['그럼','então']],l:[
  ['me','이 여자 누구야? 왜 안고 있었어?','Quem é essa mulher? Por que você estava abraçando ela?'],
  ['Ele','오해야! 내 사촌 동생이야.','É um mal-entendido! É a minha prima mais nova.'],
  ['me','거짓말하지 마. 사촌이 왜 여기 있어?','Não mente. Por que a sua prima está aqui?'],
  ['Ele','미국에서 어제 왔어. 진짜야, 믿어.','Ela chegou ontem dos Estados Unidos. É verdade, confia em mim.'],
  ['me','그럼 왜 나한테 말 안 했어?','Então por que você não me contou?'],
  ['Ele','깜짝 소개해 주려고 했지. 미안해.','Eu queria te apresentar de surpresa. Desculpa.']]}
 ,{lv:4,cat:'dorama',e:'🏢',t:'Primeiro dia no trabalho',tom:'formal',ctx:'O diretor sério te passa a primeira tarefa.',kw:[['알겠습니다','entendido'],['혹시','por acaso'],['일단','primeiro'],['열심히','com dedicação']],l:[
  ['Diretor','신입이에요? 이 자료 오늘까지 정리해 주세요.','Você é a novata? Organize estes documentos até hoje.'],
  ['me','네, 알겠습니다.','Sim, entendido.'],
  ['Diretor','혹시 질문 있어요?','Por acaso tem alguma pergunta?'],
  ['me','일단 해 보고, 모르는 게 있으면 여쭤보겠습니다.','Primeiro vou tentar e, se tiver dúvida, pergunto ao senhor.'],
  ['Diretor','좋아요. 수고해요.','Ótimo. Bom trabalho.'],
  ['me','감사합니다. 열심히 하겠습니다!','Obrigada. Vou me dedicar!']]}
 ,{lv:4,cat:'dorama',e:'🌙',t:'Eu te levo em casa',tom:'íntimo',ctx:'Depois do jantar, ele insiste em te levar para casa.',kw:[['데려다주다','levar alguém'],['괜찮아','não precisa'],['그래도','mesmo assim'],['연락하다','avisar, dar notícia']],l:[
  ['Ele','늦었어. 집까지 데려다줄게.','Está tarde. Eu te levo até em casa.'],
  ['me','괜찮아. 혼자 갈 수 있어.','Não precisa. Consigo ir sozinha.'],
  ['Ele','그래도 위험해. 가자.','Mesmo assim, é perigoso. Vamos.'],
  ['me','알았어. 고마워.','Tá bom. Obrigada.'],
  ['Ele','다 왔다. 빨리 들어가.','Chegamos. Entra logo.'],
  ['me','조심히 가. 도착하면 연락해.','Vai com cuidado. Quando chegar, me avisa.']]}
].map((x,i)=>Object.assign(x,{id:'d'+i}));
const DRX=[['대박','incrível! / que demais!'],['헐','caramba! / oi?!'],['진짜?','sério?'],['어떡해','e agora? / ai, meu Deus'],['미쳤어?','ficou louco(a)?'],['왜 이래?','o que deu em você?'],['잠깐만','espera aí'],['가지 마','não vá'],['보고 싶었어','senti sua falta'],['아이고','ai, nossa (cansaço, susto, pena)'],['됐어','chega / deixa pra lá'],['거짓말','mentira!'],['바보','bobo(a)'],['깜짝이야','que susto!'],['설마','não pode ser! / será?'],['짜증 나','que raiva / que chato'],['사랑해','te amo'],['잘 자','dorme bem'],['화이팅','força! / vai com tudo!'],['오빠','mulher chamando homem mais velho (irmão, namorado, amigo)'],['언니','mulher chamando mulher mais velha'],['형','homem chamando homem mais velho'],['누나','homem chamando mulher mais velha'],['아저씨','senhor (homem de meia-idade)'],['아줌마','senhora (mulher de meia-idade)'],['어떡하지','o que eu faço agora?'],['정신 차려','acorda! / cai na real'],['너 미쳤어?','você ficou louco(a)?'],['내 말 들어','me escuta'],['됐거든','não precisa, valeu (irritada)'],['괜찮아?','você está bem?'],['다행이다','ainda bem!'],['말도 안 돼','não acredito / não pode ser'],['약속해','promete?'],['믿어 줘','confia em mim'],['보고 싶어','estou com saudade'],['나랑 사귈래?','quer namorar comigo?']];

/* --- Palavras --- */
const W1='안녕하세요|olá;감사합니다|obrigado(a);네|sim;아니요|não;물|água;밥|arroz, refeição;커피|café;먹다|comer;마시다|beber;가다|ir;오다|vir;보다|ver;하다|fazer;읽다|ler;쓰다|escrever;만나다|encontrar;공부하다|estudar;배우다|aprender;일하다|trabalhar;쉬다|descansar;좋아하다|gostar;사랑하다|amar;좋다|ser bom;맛있다|ser gostoso;예쁘다|ser bonito(a);크다|ser grande;작다|ser pequeno;어렵다|ser difícil;쉽다|ser fácil;사람|pessoa;친구|amigo(a);엄마|mãe;아빠|pai;동생|irmão(ã) mais novo(a);집|casa;학교|escola;회사|empresa;책|livro;오늘|hoje;내일|amanhã;어제|ontem;지금|agora;여기|aqui;어디|onde;뭐|o quê;누구|quem;왜|por quê;언제|quando;한국어|língua coreana;시간|tempo, hora;돈|dinheiro;화장실|banheiro';
const W2='경험|experiência;계획|plano;회의|reunião;약속|compromisso, promessa;예약|reserva;문제|problema;상황|situação;이유|motivo;결과|resultado;방법|maneira, método;목표|objetivo, meta;직장|emprego, local de trabalho;동료|colega de trabalho;상사|chefe, superior;고객|cliente;계약|contrato;월급|salário;휴가|férias;출장|viagem a trabalho;면접|entrevista de emprego;이력서|currículo;증상|sintoma;처방전|receita médica;보험|seguro;계좌|conta bancária;환불|reembolso;교환|troca;영수증|recibo, nota fiscal;배송|entrega;월세|aluguel mensal;보증금|caução, depósito;주문하다|fazer um pedido;취소하다|cancelar;확인하다|confirmar, verificar;연락하다|entrar em contato;준비하다|preparar;결정하다|decidir;설명하다|explicar;이해하다|entender;필요하다|ser necessário;중요하다|ser importante;불편하다|ser incômodo, desconfortável;피곤하다|estar cansado(a);바쁘다|estar ocupado(a)';
const W3='책임감|senso de responsabilidade;기회|oportunidade;관계|relacionamento;의견|opinião;영향|influência;사회|sociedade;경제|economia;환경|meio ambiente;문화|cultura;성공|sucesso;실패|fracasso;노력|esforço;장점|ponto forte, vantagem;단점|ponto fraco, desvantagem;지원하다|candidatar-se;해결하다|resolver;동의하다|concordar;반대하다|ser contra, discordar;제안하다|propor;비교하다|comparar;걱정하다|preocupar-se;기대하다|ter expectativa;실망하다|decepcionar-se;포기하다|desistir;사과하다|pedir desculpas;부탁하다|pedir um favor;지연되다|atrasar (ser atrasado);익숙하다|estar acostumado(a);솔직하다|ser sincero(a);복잡하다|ser complicado;심각하다|ser grave, sério;당연하다|ser óbvio, natural;부족하다|faltar, ser insuficiente;갑자기|de repente;아마|talvez, provavelmente;반드시|sem falta, com certeza;특히|especialmente;오히려|pelo contrário;그런데|mas, aliás;왜냐하면|porque (ao explicar);최선을 다하다|dar o melhor de si';
const W4='듣다|ouvir;걷다|caminhar;덥다|estar quente;춥다|estar frio;모르다|não saber;알다|saber, conhecer;빠르다|ser rápido;느리다|ser lento;기억하다|lembrar;잊다|esquecer;찾다|procurar, encontrar;보내다|enviar;받다|receber;시작하다|começar;끝내다|terminar;기다리다|esperar;여행하다|viajar;운동하다|fazer exercício;요리하다|cozinhar;청소하다|limpar;이사하다|mudar de casa;결혼하다|casar;졸업하다|formar-se;극장|cinema;사거리|cruzamento;오른쪽|direita;왼쪽|esquerda;앞|frente;뒤|atrás;옆|ao lado;근처|perto, arredores;보고서|relatório;내년|ano que vem;작년|ano passado;매일|todos os dias;가끔|às vezes;자주|com frequência;항상|sempre;벌써|já;아직|ainda;다시|de novo';
const W5='사랑|amor;마음|coração, sentimento;눈물|lágrima;이별|separação, fim de namoro;고백|declaração de amor;질투|ciúme;비밀|segredo;운명|destino;첫사랑|primeiro amor;남자친구|namorado;여자친구|namorada;헤어지다|terminar (namoro);사귀다|namorar;보고 싶다|sentir saudade;그립다|sentir falta (nostalgia);미안하다|sentir muito, pedir desculpa;용서하다|perdoar;믿다|acreditar, confiar;거짓말하다|mentir;속상하다|ficar chateado(a);외롭다|sentir-se sozinho(a);설레다|ficar com o coração acelerado;행복하다|ser feliz;슬프다|estar triste;화나다|ficar com raiva;무섭다|ter medo;부끄럽다|ter vergonha;걱정되다|ficar preocupado(a);상처|ferida, mágoa;복수|vingança;회장님|presidente (de empresa);재벌|herdeiro de grupo rico (chaebol);진심|sinceridade, de coração;제발|por favor (implorando);그만|chega, pare;혹시|por acaso;진짜|de verdade;당장|agora mesmo;절대|nunca, de jeito nenhum;아직도|até agora, ainda;영원히|para sempre;몰래|escondido;금방|logo, rapidinho;우산|guarda-chuva;선물|presente';
const W=(()=>{const seen=new Set();return [[1,W1],[2,W4],[3,W2],[4,W3],[5,W5]].flatMap(([lv,s])=>s.split(';').map(p=>{const[k,m]=p.split('|');return{lv,k,m,id:k}})).filter(w=>!seen.has(w.k)&&seen.add(w.k))})();
// migrar progresso antigo (guardado por número)
Object.keys(st.srs).forEach(key=>{if(/^\d+$/.test(key)){const w=W.filter(x=>x.lv===1)[+key];if(w&&!st.srs[w.k])st.srs[w.k]=st.srs[key];delete st.srs[key]}});

/* ================= Sistema de aprendizado ================= */
const NEED=2;
const MODS={ordem:S,particulas:PQ,verbos:VB,formal:FS,dialogos:DL};
const LVN={ordem:['Frases básicas','Passado, vontade e "não"','Também, com, para e (으)로','Frases de trabalho e da vida séria','Agora, futuro, consigo, preciso','Pedidos, promessas, respeito e comparação'],particulas:['Tópico, sujeito e objeto','Lugar: 에 e 에서','Também, com, para, (으)로, desde e até','Fala do dia a dia, respeito, só, do que, como'],verbos:['Presente educado (요)','Passado','Querer e "não"','Porque, mas, se, e','Futuro e "estou fazendo"','Consigo, preciso, já fiz','Verbos irregulares','Pedir, prometer e convidar','Respeito (-세요)','"Não" longo e "não faça"'],formal:['Qual nível usar?','Qual frase usar?','Palavras de respeito (높임말)'],dialogos:['Situações do dia a dia','Situações sérias','Trabalho e família','Doramas e situações difíceis']};
const mget=(mod,id)=>(st.m[mod]||{})[id]||0;
const levels=items=>[...new Set(items.map(x=>x.lv))].sort((a,b)=>a-b);
function curLv(mod){const items=MODS[mod];for(const l of levels(items))if(items.some(x=>x.lv===l&&mget(mod,x.id)<NEED))return l;return null}
const RV=[14,30,60,120];
const rvGet=(mod,id)=>(st.rv[mod]||{})[id];
function dueRev(mod){const n=Date.now();return MODS[mod].filter(x=>mget(mod,x.id)>=NEED&&rvGet(mod,x.id)&&rvGet(mod,x.id).d<=n)}
function setRv(mod,id,i){st.rv[mod]=st.rv[mod]||{};st.rv[mod][id]={i,d:Date.now()+RV[i]*864e5}}
function pick(mod,lastId){const due=dueRev(mod).filter(x=>x.id!==lastId);if(due.length)return due[0];const items=MODS[mod],l=curLv(mod);let pool=l===null?items:items.filter(x=>x.lv===l&&mget(mod,x.id)<NEED);if(pool.length>1)pool=pool.filter(x=>x.id!==lastId);return pickR(pool)}
function prog(mod){const it=MODS[mod];return Math.round(it.filter(x=>mget(mod,x.id)>=NEED).length/it.length*100)}
function hit(mod,id,ok){st.m[mod]=st.m[mod]||{};
 if(mget(mod,id)>=NEED&&rvGet(mod,id)){const r=rvGet(mod,id);
  if(ok){const i=Math.min(r.i+1,RV.length-1);setRv(mod,id,i);touchDay();save();toast(`Revisão certa ✓ Volta daqui a ${RV[i]} dias`)}
  else{st.m[mod][id]=1;delete st.rv[mod][id];touchDay();save();toast('Essa você esqueceu. Voltou para o treino')}
  return}
 const before=curLv(mod);const c=st.m[mod][id]||0;st.m[mod][id]=ok?c+1:0;if(ok&&st.m[mod][id]===NEED)setRv(mod,id,0);touchDay();save();const after=curLv(mod);
 if(after!==before)setTimeout(()=>toast(after===null?'Módulo concluído! 🎉':`🎉 Nível ${after} liberado!`),300);
 else if(ok)toast(st.m[mod][id]>=NEED?'Fixada ✓ Volta para revisão em 14 dias':'Acertou! Mais 1 acerto e ela sai da lista');
 else toast('Essa volta para você treinar de novo')}
function lvlBar(mod){const dr=dueRev(mod).length;return (dr?`<div class="note">🔁 <b>${dr} ${dr>1?'itens':'item'} para revisar</b> neste módulo. Eles aparecem primeiro.</div>`:'')+lvlBar0(mod)}
function lvlBar0(mod){const items=MODS[mod],l=curLv(mod),mx=Math.max(...items.map(x=>x.lv));
 if(l===null)return `<div class="lvlbar"><b>Todos os níveis concluídos 🎉</b><span class="hint">Agora o app mistura tudo para você revisar.</span><button class="btn small" data-reset="${mod}" style="align-self:flex-start">Recomeçar este módulo</button></div>`;
 const li=items.filter(x=>x.lv===l),d=li.filter(x=>mget(mod,x.id)>=NEED).length;
 return `<div class="lvlbar"><div class="row" style="justify-content:space-between"><b>Nível ${l} de ${mx} · ${LVN[mod][l-1]}</b><span class="count">${d} de ${li.length}</span></div><div class="prog"><i style="width:${d/li.length*100}%"></i></div><div class="row" style="justify-content:space-between"><span class="hint" style="font-size:12.5px">2 acertos seguidos = fixado. Ele volta para revisão de tempos em tempos.</span><button class="btn small" data-skip="${mod}">Já sei este nível</button></div></div>`}
document.addEventListener('click',e=>{const r=e.target.closest('[data-reset]');if(r){st.m[r.dataset.reset]={};st.rv[r.dataset.reset]={};save();resetState();render();return}
 const k=e.target.closest('[data-skip]');if(k){const mod=k.dataset.skip,l=curLv(mod);st.m[mod]=st.m[mod]||{};MODS[mod].filter(x=>x.lv===l).forEach(x=>{st.m[mod][x.id]=NEED;setRv(mod,x.id,0)});save();const n=curLv(mod);toast(n===null?'Módulo concluído! 🎉':`Nível ${n} liberado!`);resetState();render()}});

/* ================= Habilidades e perfis ================= */
const SK=[
 {k:'ordem',n:'Ordem',c:'var(--blue)',cls:'c-blue',ic:'순',t:'Montar frases',d:'Monte com blocos ou escreva em coreano'},
 {k:'particulas',n:'Partículas',c:'var(--red)',cls:'c-red',ic:'는',t:'Partículas',d:'은/는, 이/가, 을/를, 에/에서 e outras'},
 {k:'verbos',n:'Verbos',c:'var(--jade)',cls:'c-jade',ic:'요',t:'Máquina de verbos',d:'Presente, passado, futuro, consigo, preciso, irregulares'},
 {k:'formal',n:'Formalidade',c:'var(--sky)',cls:'c-sky',ic:'존',t:'Com quem estou falando?',d:'Formal, educado, íntimo e palavras de respeito'},
 {k:'dialogos',n:'Diálogos',c:'var(--yel)',cls:'c-yel',ic:'대',t:'Diálogos reais',d:'Médico, banco, entrevista, reunião e doramas'},
 {k:'vocab',n:'Vocabulário',c:'var(--plum)',cls:'c-plum',ic:'말',t:'Palavras',d:'Do básico até palavras de trabalho e avançadas'}
];
const skObj=k=>SK.find(s=>s.k===k);
const ICM={ordem:'순서 · ordem',particulas:'partícula',verbos:'-요 · educado',formal:'존댓말 · respeito',dialogos:'대화 · conversa',vocab:'말 · palavra'};
if(st.skill)SK.forEach(s=>{if(st.skill[s.k]==null)st.skill[s.k]=30});
const PERF={
 ordem:{t:'Pensa em português',d:'Sabe as palavras, mas monta a frase na ordem do português. O treino é se acostumar a deixar o verbo para o final.'},
 particulas:{t:'Confunde as etiquetas',d:'Troca 은/는, 이/가 e 을/를. O segredo é olhar se a palavra termina em consoante (받침) e qual é a função dela.'},
 verbos:{t:'Trava no verbo',d:'Conhece o verbo no dicionário (com 다), mas trava na hora de falar. A máquina de verbos mostra a regra acontecendo.'},
 formal:{t:'Não sabe o tom certo',d:'Monta a frase, mas não sabe se fala de modo formal, educado ou íntimo. Usar o tom errado pode soar grosseiro.'},
 dialogos:{t:'Trava na conversa real',d:'Entende frases soltas, mas trava quando a conversa acontece de verdade. Treinar diálogos em situações reais resolve.'},
 vocab:{t:'Esquece as palavras',d:'Aprende e esquece logo. Revisar no momento certo, um pouco por dia, fixa de verdade.'},
 top:{t:'Pronta para conversar',d:'Base firme em tudo. Agora é ganhar velocidade e vocabulário avançado.'}
};

/* ================= Diagnóstico ================= */
const DQ=[
 {s:'ordem',q:'"Eu como pão." Qual está certa?',o:['저는 빵을 먹어요','저는 먹어요 빵을','먹어요 저는 빵을'],a:0,ko:1},
 {s:'ordem',q:'"Como estou ocupada, não posso ir."',o:['못 가요 바빠서','바빠서 못 가요','가요 못 바빠서'],a:1,ko:1},
 {s:'particulas',q:'<span class="ko">책 __ 읽어요</span> (livro é o objeto)',o:['을','를','는'],a:0,ko:1},
 {s:'particulas',q:'<span class="ko">회사 __ 일해요</span> (trabalho na empresa)',o:['에','에서','을'],a:1,ko:1},
 {s:'verbos',q:'<span class="ko">먹다</span> (comer) no presente educado:',o:['먹아요','먹어요','먹요'],a:1,ko:1},
 {s:'verbos',q:'<span class="ko">가다</span> (ir) no passado:',o:['갔어요','가었어요','가요'],a:0,ko:1},
 {s:'formal',q:'Você vai agradecer ao <b>diretor</b>. Qual "obrigada" usar?',o:['고마워','감사합니다','미안해'],a:1,ko:1},
 {s:'formal',q:'Com a sua <b>melhor amiga</b>, qual forma de <span class="ko">먹다</span> é mais natural?',o:['먹습니다','먹어','먹으십시오'],a:1,ko:1},
 {s:'dialogos',q:'No médico perguntam <span class="ko">어디가 불편하세요?</span> O que querem saber?',o:['Onde você mora','O que você está sentindo','Quanto você pagou'],a:1},
 {s:'dialogos',q:'A chefe pergunta <span class="ko">마감까지 끝낼 수 있겠습니까?</span> Qual a melhor resposta?',o:['네, 금요일까지 완료하겠습니다.','응, 할게.','배고파요.'],a:0,ko:1},
 {s:'vocab',q:'O que significa <span class="ko">회의</span>?',o:['reunião','viagem','salário'],a:0},
 {s:'vocab',q:'O que significa <span class="ko">해결하다</span>?',o:['desistir','resolver','comparar'],a:1}
];
const SELF=[['ordem','Não sei em que ordem colocar as palavras'],['particulas','Confundo 은/는, 이/가, 을/를'],['verbos','Não sei mudar o verbo'],['formal','Não sei quando falar formal ou informal'],['dialogos','Travo quando é uma conversa de verdade'],['vocab','Esqueço o significado das palavras']];
let D={i:0,ans:[],self:new Set(),lock:false};
function viewDiag(){
 if(D.i<DQ.length){const q=DQ[D.i];
  app.innerHTML=`<div class="screen"><div class="row" style="justify-content:space-between"><span class="count">Pergunta ${D.i+1} de ${DQ.length}</span><span class="chip ${skObj(q.s).cls}">${skObj(q.s).n}</span></div>
  <div class="prog"><i style="width:${D.i/DQ.length*100}%"></i></div>
  <div class="panel"><p class="q">${q.q}</p><div class="opts">${q.o.map((o,j)=>`<button class="opt ${q.ko?'ko':''}" data-o="${j}">${esc(o)}</button>`).join('')}</div>
  <button class="btn small" id="dSkip" style="align-self:flex-start">Não sei</button></div></div>`;
  app.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>answerD(+b.dataset.o));$('#dSkip').onclick=()=>answerD(-1);
 }else{
  app.innerHTML=`<div class="screen"><div class="prog"><i style="width:100%"></i></div><div class="panel"><h2>O que mais te trava no coreano?</h2><p class="hint">Marque quantas quiser.</p>
  <div class="chips">${SELF.map((s,j)=>`<button class="pick ${D.self.has(j)?'on':''}" data-p="${j}">${s[1]}</button>`).join('')}</div><button class="btn main wide" id="dDone">Ver meu resultado</button></div></div>`;
  app.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const j=+b.dataset.p;D.self.has(j)?D.self.delete(j):D.self.add(j);b.classList.toggle('on')});$('#dDone').onclick=finishD}}
function answerD(j){if(D.lock)return;const q=DQ[D.i];D.ans[D.i]=j===q.a;
 if(j>=0){D.lock=true;const bs=app.querySelectorAll('[data-o]');bs[q.a].classList.add('right');if(j!==q.a)bs[j].classList.add('wrong');setTimeout(()=>{D.lock=false;D.i++;viewDiag()},650)}else{D.i++;viewDiag()}}
function finishD(){const sc={};SK.forEach(s=>{const qs=DQ.map((q,i)=>[q,i]).filter(([q])=>q.s===s.k);const c=qs.filter(([q,i])=>D.ans[i]).length;sc[s.k]=Math.round(c/(qs.length||1)*80)+15});
 [...D.self].map(j=>SELF[j][0]).forEach(k=>sc[k]=Math.max(10,sc[k]-20));st.skill=sc;st.diag=sc;touchDay();save();D={i:0,ans:[],self:new Set(),lock:false};go('resultado')}

/* ================= Mapa ================= */
function vocabProg(){return Math.round(W.filter(w=>st.srs[w.k]&&st.srs[w.k].b>=3).length/W.length*100)}
const progOf=k=>k==='vocab'?vocabProg():prog(k);
const curVals=()=>Object.fromEntries(SK.map(s=>[s.k,progOf(s.k)]));
function radar(vals){const cx=140,cy=135,R=90,n=SK.length;const pt=(i,v)=>{const a=-Math.PI/2+i*2*Math.PI/n;return[cx+Math.cos(a)*R*v/100,cy+Math.sin(a)*R*v/100]};
 let g='';[25,50,75,100].forEach(l=>{g+=`<polygon points="${SK.map((_,i)=>pt(i,l).join(',')).join(' ')}" fill="none" stroke="var(--line)"/>`});
 SK.forEach((_,i)=>{const[x,y]=pt(i,100);g+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="var(--line)"/>`});
 g+=`<polygon points="${SK.map((s,i)=>pt(i,Math.max(3,vals[s.k])).join(',')).join(' ')}" fill="var(--blue)" fill-opacity=".18" stroke="var(--blue)" stroke-width="2"/>`;
 SK.forEach((s,i)=>{const[x,y]=pt(i,Math.max(3,vals[s.k]));g+=`<circle cx="${x}" cy="${y}" r="4" fill="${s.c}"/>`;const[lx,ly]=pt(i,122);g+=`<text x="${lx}" y="${ly+3}" text-anchor="middle">${s.n}</text>`});
 return `<svg class="radar" viewBox="-34 0 348 270" role="img" aria-label="Mapa das suas habilidades">${g}</svg>`}
function bars(vals){return `<div class="bars">${SK.map(s=>`<div class="bar"><span>${s.n}</span><div class="track"><div class="fill" style="width:${vals[s.k]}%;background:${s.c}"></div></div><b>${vals[s.k]}%</b></div>`).join('')}</div>`}
function order(){return SK.slice().sort((a,b)=>{const da=progOf(a.k)>=100,db=progOf(b.k)>=100;if(da!==db)return da?1:-1;return (st.skill?st.skill[a.k]:0)-(st.skill?st.skill[b.k]:0)})}
function profileKey(){const o=SK.slice().sort((a,b)=>st.skill[a.k]-st.skill[b.k]);return st.skill[o[0].k]>=85?'top':o[0].k}

/* ================= Telas principais ================= */
function stepHTML(s,tag){const v=progOf(s.k);return `<button class="step" data-go="${s.k}"><span class="ic ${s.cls}"><span>${s.ic}</span><small>${ICM[s.k]||''}</small></span><span class="tx">${tag?`<b class="tag">${tag}</b>`:''}<strong>${s.t}</strong><span>${s.d}</span></span><span class="pct">${v}%</span></button>`}
function bindGo(){app.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go))}
function viewHome(){
 if(!st.skill){app.innerHTML=`<div class="screen">
  <div class="hero"><div class="glyph">한</div><span class="eyebrow" style="color:inherit;opacity:.8">Diagnóstico · 3 minutos</span><h1>Descubra onde o seu coreano trava</h1>
  <p>Frases, verbos, formalidade, diálogos e vocabulário. Responda ${DQ.length} perguntas e o app monta um caminho só seu.</p><div class="hg-start"><button class="btn" id="startD">Já sei ler coreano · fazer o diagnóstico</button><button class="btn" data-go="hangul" style="background:transparent;color:#fff;border-color:rgba(255,255,255,.7);box-shadow:none">🔤 Ainda não sei ler · aprender o alfabeto</button></div></div>
  <h2>Ou vá direto para um treino</h2><div class="path"><button class="step" data-go="hangul"><span class="ic c-jade" style="font-family:var(--ui)"><span>가</span><small>alfabeto</small></span><span class="tx"><strong>Alfabeto coreano (Hangul)</strong><span>Do zero: letras, sons e primeiras palavras</span></span><span class="pct">${hgProg()}%</span></button>${SK.map(s=>stepHTML(s,'')).join('')}<button class="step" data-go="painel"><span class="ic c-jade" style="font-family:var(--ui)">💼</span><span class="tx"><strong>Painel de vendas</strong><span>Liberar acesso de quem pagou, códigos e links de pagamento</span></span></button><button class="step" data-go="pronuncia"><span class="ic c-plum" style="font-family:var(--ui)">🎤</span><span class="tx"><strong>Fale em coreano</strong><span>Treine a pronúncia: fale e veja ficar verdinho</span></span></button><button class="step" data-go="frases"><span class="ic c-red" style="font-family:var(--ui)">🎬</span><span class="tx"><strong>Frases de dorama</strong><span>왜, 어떻게, 알았어, 그럼, 아니면… com som e significado</span></span></button><button class="step" data-go="caderno"><span class="ic c-sky" style="font-family:var(--ui)">📒</span><span class="tx"><strong>Meu caderno</strong><span>Anotações em coreano</span></span></button><button class="step" data-go="numeros"><span class="ic c-yel" style="font-family:var(--ui)">🔢</span><span class="tx"><strong>Números</strong><span>Sino-coreano e nativo</span></span></button><button class="step" data-go="escrita"><span class="ic c-plum" style="font-family:var(--ui)">✍️</span><span class="tx"><strong>Escrita à mão</strong><span>Treine escrevendo com o dedo</span></span></button></div></div>`;$('#startD').onclick=()=>go('diagnostico');bindGo();return}
 const p=PERF[profileKey()],o=order();
 app.innerHTML=`<div class="screen">
  <div class="conq"><div class="stat"><span>🔥</span><b>${streak()}</b><small>${streak()===1?'dia seguido':'dias seguidos'}</small></div><div class="stat"><span>⭐</span><b>${fixedItems().length}</b><small>itens fixados</small></div><div class="stat"><span>🏆</span><b>${Math.round(SK.reduce((a,s)=>a+progOf(s.k),0)/SK.length)}%</b><small>do caminho</small></div></div>
  <div class="foco"><span class="foco-m">🇰🇷</span><div><span class="eyebrow">Seu foco agora</span><b>${p.t}</b><small>${p.d}</small></div></div>
  <div class="aneis">${SK.map(s=>{const v=progOf(s.k);return `<button class="anel" data-go="${s.k}" style="--v:${v};--c:${s.c}"><span class="anel-c"><span class="ko">${s.ic}</span></span><b>${s.n}</b><small>${v}%</small></button>`}).join('')}</div>
  ${(()=>{const mods=SK.filter(s=>s.k!=='vocab').map(s=>[s,dueRev(s.k).length]).filter(x=>x[1]);const wv=W.filter(w=>st.srs[w.k]&&st.srs[w.k].b>=3&&st.srs[w.k].d<=Date.now()).length;const tot=mods.reduce((a,x)=>a+x[1],0)+wv;
   return tot?`<div class="panel" style="border-color:var(--yel)"><h2>🔁 Revisão de hoje · ${tot} ${tot>1?'itens':'item'}</h2><p class="hint">Coisas que você já fixou e está na hora de relembrar. Acertou, ela demora mais para voltar. Errou, volta para o treino.</p><div class="chips">${mods.map(([s,n])=>`<button class="pick" data-go="${s.k}">${s.n} (${n})</button>`).join('')}${wv?`<button class="pick" data-go="vocab">Palavras (${wv})</button>`:''}</div></div>`:''})()}
  <h2>Sua trilha</h2><div class="path">${o.map((s,i)=>stepHTML(s,progOf(s.k)>=100?'Concluído ✓':i===0?'Comece por aqui':i===1?'Depois':'')).join('')}</div>
  <div class="path">${hgProg()<100?`<button class="step" data-go="hangul"><span class="ic c-jade" style="font-family:var(--ui)"><span>가</span><small>alfabeto</small></span><span class="tx"><strong>Alfabeto coreano (Hangul)</strong><span>Do zero: letras, sons e primeiras palavras</span></span><span class="pct">${hgProg()}%</span></button>`:''}<button class="step" data-go="fixados"><span class="ic c-jade" style="font-family:var(--ui)">✅</span><span class="tx"><strong>O que eu já sei</strong><span>${fixedItems().length} itens fixados</span></span></button><button class="step" data-go="painel"><span class="ic c-jade" style="font-family:var(--ui)">💼</span><span class="tx"><strong>Painel de vendas</strong><span>Liberar acesso de quem pagou, códigos e links de pagamento</span></span></button><button class="step" data-go="pronuncia"><span class="ic c-plum" style="font-family:var(--ui)">🎤</span><span class="tx"><strong>Fale em coreano</strong><span>Treine a pronúncia: fale e veja ficar verdinho</span></span></button><button class="step" data-go="frases"><span class="ic c-red" style="font-family:var(--ui)">🎬</span><span class="tx"><strong>Frases de dorama</strong><span>왜, 어떻게, 알았어, 그럼, 아니면… com som e significado</span></span></button><button class="step" data-go="caderno"><span class="ic c-sky" style="font-family:var(--ui)">📒</span><span class="tx"><strong>Meu caderno</strong><span>Anotações em coreano · ${st.notes.length} salvas</span></span></button><button class="step" data-go="materiais"><span class="ic c-blue">책</span><span class="tx"><strong>Materiais</strong><span>Instituto Sejong e outros</span></span></button><button class="step" data-go="numeros"><span class="ic c-yel" style="font-family:var(--ui)">🔢</span><span class="tx"><strong>Números</strong><span>Sino-coreano e nativo</span></span></button><button class="step" data-go="escrita"><span class="ic c-plum" style="font-family:var(--ui)">✍️</span><span class="tx"><strong>Escrita à mão</strong><span>Treine escrevendo com o dedo</span></span></button></div>
  <div class="row"><button class="btn" id="redo">Refazer diagnóstico</button></div></div>`;
 bindGo();$('#redo').onclick=()=>go('diagnostico')}
function viewResult(){const pk=profileKey(),p=PERF[pk];
 app.innerHTML=`<div class="screen"><div class="hero"><div class="glyph">나</div><span class="eyebrow" style="color:inherit;opacity:.8">Seu perfil</span><h1>${p.t}</h1><p>${p.d}</p></div>
 <div class="panel"><span class="eyebrow">Resultado do diagnóstico</span>${bars(st.skill)}</div>
 <h2>Seu caminho</h2><div class="path">${order().map((s,i)=>stepHTML(s,i===0?'Comece por aqui':'')).join('')}</div>
 <h2>Outros perfis</h2><div class="personas">${Object.entries(PERF).filter(([k])=>k!=='top').map(([k,q])=>`<div class="persona ${k===pk?'me':''}"><strong>${q.t}${k===pk?' · você':''}</strong><span>${q.d}</span></div>`).join('')}</div>
 <button class="btn main wide" data-go="home">Ir para o início</button></div>`;bindGo()}

/* ================= Montar frases ================= */
let F={it:null,line:[],bank:[],done:false,tried:false};let FMODE='blocos';
const blk=(b,i,w)=>`<button class="blk r-${b[2]}" data-i="${i}" data-w="${w}">${b[0]}${b[1]?`<span class="p">${b[1]}</span>`:''}<small>${b[3]}</small></button>`;
function newF(){const it=pick('ordem',F.it&&F.it.id);let bk=shuffle(it.b.map((_,i)=>i));if(bk.length>1&&bk.every((v,k)=>v===k))bk.reverse();F={it,line:[],bank:bk,done:false,tried:false}}
function viewOrdem(){if(!F.it)newF();const s=F.it;if(FMODE==='escrever')return viewEscrever();
 app.innerHTML=`<div class="screen"><div><h1>Montar frases</h1><p class="hint">Toque nos blocos na ordem coreana. <b>O verbo sempre fecha a frase.</b></p></div><div class="seg"><button data-fm="blocos" class="on">Montar com blocos</button><button data-fm="escrever">✍️ Escrever</button></div>${lvlBar('ordem')}
 <div class="row"><span class="chip r-sujeito">sujeito</span><span class="chip r-tempo">tempo / lugar</span><span class="chip r-objeto">objeto</span><span class="chip r-detalhe">detalhe</span><span class="chip r-verbo">verbo</span></div><p class="tap-hint">${MIC} Toque em um bloco para ouvir como se fala.</p>
 <div class="panel"><h2>${s.pt}</h2>
 <div class="line ${F.done?'ok':''}" id="fl">${F.line.map(i=>blk(s.b[i],i,'l')).join('')||'<span class="hint">Sua frase aparece aqui</span>'}</div>
 <div class="bank">${F.bank.map(i=>blk(s.b[i],i,'b')).join('')}</div><p class="fb" id="ffb"></p><div id="fcmp"></div>
 <div class="row"><button class="btn main" id="fChk">Conferir</button><button class="btn" id="fNext">Próxima</button></div></div></div>`;
 if(F.done)showCmp();
 app.querySelectorAll('[data-fm]').forEach(b=>b.onclick=()=>{FMODE=b.dataset.fm;F.done=false;F.tried=false;viewOrdem()});
 app.querySelectorAll('.blk[data-w]').forEach(b=>b.onclick=()=>{if(F.done)return;const i=+b.dataset.i;if(b.dataset.w==='b'){F.bank=F.bank.filter(x=>x!==i);F.line.push(i)}else{F.line=F.line.filter(x=>x!==i);F.bank.push(i)}viewOrdem()});
 $('#fChk').onclick=()=>{if(F.done)return;if(F.bank.length){setFb('Use todos os blocos antes de conferir.',0);return}
  const txt=F.line.map(i=>s.b[i][0]+s.b[i][1]).join(' ');
  if(s.a.includes(txt)){F.done=true;say(txt);$('#fl').className='line ok';setFb('Certinho! 잘했어요!',1);hit('ordem',s.id,!F.tried);showCmp()}
  else{F.tried=true;$('#fl').className='line bad';hit('ordem',s.id,false);setFb(s.b[F.line[F.line.length-1]][2]!=='verbo'?'Quase! O verbo precisa ficar no fim.':'Quase! Sujeito primeiro, depois tempo, lugar e detalhes, e o objeto perto do verbo.',0)}};
 $('#fNext').onclick=()=>{newF();viewOrdem()};
 function setFb(t,ok){$('#ffb').textContent=t;$('#ffb').className='fb '+(ok?'ok':'bad')}
 function showCmp(){$('#fcmp').innerHTML=`<div class="compare fade"><div class="r"><b>Português</b>${s.o.map(w=>`<span class="mini" style="background:var(--surface)">${w}</span>`).join('')}</div><div class="r"><b>Coreano</b>${F.line.map(i=>`<span class="mini r-${s.b[i][2]}">${s.b[i][3]}</span>`).join('')}</div><span class="row"><span class="ko" style="font-size:18px">${s.a[0]}</span>${snd(s.a[0])}</span></div>`}}

const normKo=t=>t.replace(/[\s.,!?…~'"]/g,'');
function viewEscrever(){const s=F.it;
 app.innerHTML=`<div class="screen"><div><h1>Montar frases</h1><p class="hint">Escreva a frase em coreano com o teclado do celular. Espaços e pontuação não contam.</p></div>
 <div class="seg"><button data-fm="blocos">Montar com blocos</button><button data-fm="escrever" class="on">✍️ Escrever</button></div>${lvlBar('ordem')}
 <div class="panel"><h2>${s.pt}</h2><textarea id="wIn" class="field ko" rows="2" lang="ko" placeholder="한국어로 써 보세요" ${F.done?'disabled':''}></textarea>
 <div id="wHint"></div><p class="fb" id="wfb"></p><div id="wAns"></div>
 <div class="row"><button class="btn main" id="wChk">Conferir</button><button class="btn" id="wTip">Dica: ver as palavras</button><button class="btn" id="wNext">Próxima</button></div></div>
 <p class="note">Para escrever em coreano, adicione o teclado <b>Coreano (한국어)</b> nas configurações de teclado do celular.</p></div>`;
 app.querySelectorAll('[data-fm]').forEach(b=>b.onclick=()=>{FMODE=b.dataset.fm;F.done=false;F.tried=false;F.line=[];F.bank=shuffle(F.it.b.map((_,i)=>i));viewOrdem()});
 $('#wTip').onclick=()=>{$('#wHint').innerHTML=`<div class="bank">${shuffle(s.b).map(b=>`<span class="blk r-${b[2]}" style="cursor:default">${b[0]}${b[1]?`<span class="p">${b[1]}</span>`:''}<small>${b[3]}</small></span>`).join('')}</div>`;F.tried=true};
 $('#wChk').onclick=()=>{if(F.done)return;const v=$('#wIn').value;if(!v.trim()){$('#wfb').textContent='Escreva a frase antes de conferir.';$('#wfb').className='fb bad';return}
  const ok=s.a.some(a=>normKo(a)===normKo(v));
  if(ok){F.done=true;$('#wfb').textContent='Perfeito! 완벽해요!';$('#wfb').className='fb ok';hit('ordem',s.id,!F.tried);$('#wIn').disabled=true}
  else{F.tried=true;hit('ordem',s.id,false);$('#wfb').textContent='Ainda não. Compare com a resposta e tente de novo.';$('#wfb').className='fb bad';$('#wAns').innerHTML=`<div class="answer row">${s.a[0]} ${snd(s.a[0])}</div>`}};
 $('#wNext').onclick=()=>{newF();viewOrdem()}}

/* ================= Partículas ================= */
const hasB=w=>{const c=w.charCodeAt(w.length-1)-0xAC00;return c>=0&&c<=11171&&c%28!==0};
const L19='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.split(''),V21='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.split(''),T28=['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
const decompose=ch=>{const c=ch.charCodeAt(0)-0xAC00;return[L19[Math.floor(c/588)],V21[Math.floor(c%588/28)],T28[c%28]]};
const PJ={topico:['은','는','tópico: o assunto da frase ("quanto a…")'],sujeito:['이','가','sujeito: quem faz a ação ou quem "é"'],objeto:['을','를','objeto: o que recebe a ação']};
let PJS={q:null};
function newPJ(){const q=pick('particulas',PJS.q&&PJS.q.id);let right,opts,why;
 if(q.t.startsWith('x:')){const p=q.t.split(':');right=p[1];opts=shuffle(p[2].split(','));why=p.slice(3).join(':')}
 else if(q.t.startsWith('lugar')){right=q.t.split(':')[1];opts=['에','에서'];why=right==='에'?'에 = para onde você vai (destino) ou onde alguém/algo está (com 있어요 e 없어요). Ex.: 학교에 가요, 집에 있어요.':'에서 = o lugar onde uma ação acontece. Ex.: 집에서 쉬어요, 회사에서 일해요. Dica: se alguém FAZ algo no lugar (comer, estudar, trabalhar), use 에서.'}
 else{const pr=PJ[q.t],b=hasB(q.n);right=b?pr[0]:pr[1];const other=q.t==='objeto'?PJ.sujeito:PJ.objeto;opts=shuffle([pr[0],pr[1],b?other[0]:other[1]]);why=`Função: ${pr[2]}. A última sílaba, ${q.n[q.n.length-1]}, ${b?'termina em consoante (tem 받침)':'termina em vogal (sem 받침)'}, então fica ${q.n}${right}. Regra: com consoante, ${pr[0]}; com vogal, ${pr[1]}.`}
 PJS={q,right,opts,why,lock:false}}
function viewPart(){if(!PJS.q)newPJ();const{q,opts}=PJS;const last=q.n[q.n.length-1];const d=decompose(last);
 app.innerHTML=`<div class="screen"><div><h1>Partículas</h1><p class="hint">Pergunte: <b>qual a função</b> da palavra? Ela <b>termina em consoante</b>?</p></div>${lvlBar('particulas')}
 <div class="panel"><span class="count">${q.pt}</span><div class="sentence">${q.n}<span class="slot" id="slot">?</span> ${q.rest}</div><p class="tap-hint" style="justify-content:center">${MIC} Depois de responder, toque na frase para ouvir.</p>
 <div class="decomp"><span>Última sílaba:</span><span class="last">${last}</span><span class="bb"><span>${d[0]}</span><span>${d[1]}</span><span class="${d[2]?'hl':''}">${d[2]||'∅'}</span></span><span>${d[2]?'tem 받침':'sem 받침'}</span></div>
 <div class="opts" style="flex-direction:row">${opts.map(o=>`<button class="opt ko" style="flex:1;text-align:center" data-o="${o}">${o}</button>`).join('')}</div>
 <p class="fb" id="pfb"></p><button class="btn main" id="pNext" hidden>Próxima</button></div>
 <div class="panel"><h3>Cola rápida</h3><p class="hint">Quando a partícula tem duas formas (은/는, 이/가, 을/를, (으)로…), a primeira vai depois de consoante (com 받침) e a segunda depois de vogal.</p><div class="tbl"><table><tr><th>Partícula</th><th>Para quê</th><th>Exemplo</th></tr><tr><td class="ko" style="font-size:16px;white-space:nowrap">은/는</td><td style="font-size:13px">Tópico: o assunto da frase ("quanto a…")</td><td class="ko" style="font-size:15px">저는 학생이에요</td></tr><tr><td class="ko" style="font-size:16px;white-space:nowrap">이/가</td><td style="font-size:13px">Sujeito: quem faz ou quem "é"</td><td class="ko" style="font-size:15px">친구가 와요</td></tr><tr><td class="ko" style="font-size:16px;white-space:nowrap">을/를</td><td style="font-size:13px">Objeto: o que recebe a ação</td><td class="ko" style="font-size:15px">커피를 마셔요</td></tr><tr><td class="ko" style="font-size:16px;white-space:nowrap">에</td><td style="font-size:13px">Para onde vai, onde está, e horário</td><td class="ko" style="font-size:15px">학교에 가요</td></tr><tr><td class="ko" style="font-size:16px;white-space:nowrap">에서</td><td style="font-size:13px">Onde a ação acontece</td><td class="ko" style="font-size:15px">집에서 쉬어요</td></tr><tr><td class="ko" style="font-size:16px;white-space:nowrap">도</td><td style="font-size:13px">Também (substitui 은/는, 이/가, 을/를)</td><td class="ko" style="font-size:15px">저도 좋아요</td></tr><tr><td class="ko" style="font-size:16px;white-space:nowrap">하고 · (이)랑</td><td style="font-size:13px">Com, e</td><td class="ko" style="font-size:15px">친구하고 가요</td></tr><tr><td class="ko" style="font-size:16px;white-space:nowrap">에게 · 한테 · 께</td><td style="font-size:13px">Para alguém (께 = com respeito)</td><td class="ko" style="font-size:15px">엄마한테 줘요</td></tr><tr><td class="ko" style="font-size:16px;white-space:nowrap">(으)로</td><td style="font-size:13px">De/com: transporte, ferramenta, idioma. Também direção. Depois de ㄹ, só 로</td><td class="ko" style="font-size:15px">지하철로 가요</td></tr><tr><td class="ko" style="font-size:16px;white-space:nowrap">부터 · 까지</td><td style="font-size:13px">Desde · até</td><td class="ko" style="font-size:15px">아침부터 저녁까지</td></tr><tr><td class="ko" style="font-size:16px;white-space:nowrap">만</td><td style="font-size:13px">Só, apenas</td><td class="ko" style="font-size:15px">물만 마셔요</td></tr><tr><td class="ko" style="font-size:16px;white-space:nowrap">보다</td><td style="font-size:13px">Do que (comparação)</td><td class="ko" style="font-size:15px">어제보다 추워요</td></tr><tr><td class="ko" style="font-size:16px;white-space:nowrap">의</td><td style="font-size:13px">De (posse). 저의 vira 제</td><td class="ko" style="font-size:15px">제 가방</td></tr><tr><td class="ko" style="font-size:16px;white-space:nowrap">처럼</td><td style="font-size:13px">Como, igual a</td><td class="ko" style="font-size:15px">언니처럼 예뻐요</td></tr></table></div></div></div>`;
 app.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{if(PJS.lock)return;PJS.lock=true;const ok=b.dataset.o===PJS.right;
  app.querySelectorAll('[data-o]').forEach(x=>{if(x.dataset.o===PJS.right)x.classList.add('right')});if(!ok)b.classList.add('wrong');
  $('#slot').textContent=PJS.right;say(q.n+PJS.right+' '+q.rest);$('#pfb').textContent=(ok?'Isso! ':'Era '+PJS.right+'. ')+PJS.why;$('#pfb').className='fb '+(ok?'ok':'bad');hit('particulas',q.id,ok);$('#pNext').hidden=false});
 $('#pNext').onclick=()=>{newPJ();viewPart()}}

/* ================= Verbos ================= */
let VM={v:null};
function newVM(){const v=pick('verbos',VM.v&&VM.v.id);VM={v,opts:shuffle([v.res,...v.w]),lock:false}}
function viewVerb(){if(!VM.v)newVM();const v=VM.v;
 const prompt=v.p||(v.lv===1?`"${v.m}" · como fica no presente educado?`:`"${v.m}" · como fica no passado?`);
 app.innerHTML=`<div class="screen"><div><h1>Máquina de verbos</h1><p class="hint">Do dicionário (com 다) para a fala.</p></div>
 <div class="panel"><h3>O que é a raiz do verbo?</h3>
  <p class="hint">Todo verbo tem dois jeitos: o jeito do <b>dicionário</b> e o jeito de <b>falar</b>. No português também é assim:</p>
  <div class="cmp2"><div class="r"><b>Português</b><span>No dicionário: come<em>r</em>. Falando: com<em>o</em>, com<em>emos</em>.</span></div><div class="r"><b>Coreano</b><span>No dicionário: <span class="ko">먹<em>다</em></span>. Falando: <span class="ko">먹<em>어요</em></span>, <span class="ko">먹<em>습니다</em></span>.</span></div></div>
  <p class="hint">O começo que nunca muda (<b>com</b>, em português, e <b class="ko">먹</b>, em coreano) é a <b>raiz</b>. O <span class="ko">다</span> só existe no dicionário. Para falar, você tira o <span class="ko">다</span> e coloca o final certo.</p>
  <div class="machine"><div class="mstep"><span class="stem">먹</span><button class="da-btn" id="tiraDa" aria-label="Tirar o 다">다</button></div><span class="hint" id="rTxt">Toque no 다 para tirar</span><div id="rEnc" class="lego"></div></div></div>
 ${lvlBar('verbos')}
 <div class="panel"><div class="machine"><div class="mstep"><span class="ko">${v.d}</span>${snd(v.d)}</div><span class="hint" style="text-align:center">${prompt}</span></div>
 <div class="opts">${VM.opts.map(o=>`<button class="opt ko" data-o="${o}">${o}</button>`).join('')}</div><div id="anim"></div><button class="btn main" id="vNext" hidden>Próximo</button></div>
 <div class="panel"><h3>Como escolher o final educado</h3><p class="hint">Olhe a última vogal da raiz. Se for <span class="ko">ㅏ</span> ou <span class="ko">ㅗ</span>, use <span class="ko">아요</span>. Se for qualquer outra, use <span class="ko">어요</span>. Verbos com <span class="ko">하다</span> viram <span class="ko">해요</span>. No passado é igual: <span class="ko">았어요 / 었어요 / 했어요</span>.</p><button class="btn small" id="goF" style="align-self:flex-start">Ver os 3 níveis de formalidade →</button></div>
 <div class="panel"><h3>Por que às vezes o "해" quase some?</h3><p class="hint">No coreano, o som <span class="ko">ㅎ</span> fica fraco quando está entre vogais. Por isso <span class="ko">공부해요</span> pode soar como "공부애요", e <span class="ko">좋아요</span> soa como "조아요". Não é erro: é assim que os coreanos falam no dia a dia.</p><p class="tap-hint">${MIC} Ligue o 🐢 lá em cima para ouvir bem devagar, sílaba por sílaba.</p></div></div>`;
 $('#tiraDa').onclick=e=>{e.currentTarget.classList.add('gone');setTimeout(()=>{if(!$('#rTxt'))return;$('#rTxt').innerHTML='Sobrou <b class="ko">먹</b>, a raiz de "comer". Agora coloque o final. Ele muda conforme <b>com quem</b> você fala:';$('#rEnc').innerHTML=[['c-blue','Formal','습니다','먹습니다'],['c-jade','Educado','어요','먹어요'],['c-yel','Íntimo','어','먹어']].map((x,i)=>`<div class="lrow fade" style="animation-delay:${i*.2}s"><span class="chip ${x[0]}">${x[1]}</span><span class="piece c-jade">먹</span><span class="plus">+</span><span class="piece ${x[0]}">${x[2]}</span><span class="plus">=</span><span class="piece" style="background:var(--raised)">${x[3]}</span></div>`).join('')},400)};
 $('#goF').onclick=()=>go('formal');
 app.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{if(VM.lock)return;VM.lock=true;const ok=b.dataset.o===v.res;
  app.querySelectorAll('[data-o]').forEach(x=>{if(x.dataset.o===v.res)x.classList.add('right')});if(!ok)b.classList.add('wrong');hit('verbos',v.id,ok);say(v.res);animate(v,ok)});
 $('#vNext').onclick=()=>{newVM();viewVerb()}}
function animate(v,ok){const neg=v.stem==='안'||v.stem==='못'||v.stem.endsWith(' 안')||!v.res.replace(/\s/g,'').startsWith(v.stem.replace(/\s/g,''))||!v.d.startsWith(v.stem);
 $('#anim').innerHTML=`<div class="machine">${neg?`<div class="mstep fade"><span class="end">${v.stem}</span><span class="plus">+</span><span class="stem">${v.end}</span></div>`:`
  <div class="mstep fade"><span class="stem">${v.stem}</span><span class="da">다</span></div><span class="arrow fade" style="animation-delay:.3s">↓</span>
  <div class="mstep fade" style="animation-delay:.5s">${/^(해|했)/.test(v.end)?`<span class="stem">${v.stem}</span><span class="arrow">→</span><span class="end">${v.stem.slice(0,-1)}${v.end}</span>`:`<span class="stem">${v.stem}</span><span class="plus">+</span><span class="end">${v.end}</span>`}</div>`}<span class="arrow fade" style="animation-delay:.8s">↓</span>
  <div class="mstep fade" style="animation-delay:1s"><span class="final">${v.res}</span>${snd(v.res)}</div>
  <p class="fb ${ok?'ok':'bad'} fade" style="animation-delay:1.2s;text-align:center">${ok?'Acertou! ':''}${v.rule}</p></div>`;$('#vNext').hidden=false}

/* ================= Formalidade ================= */
const FV=[['먹다','comer','먹','습니다','먹습니다','어요','먹어요','어','먹어',''],['읽다','ler','읽','습니다','읽습니다','어요','읽어요','어','읽어',''],['좋다','ser bom','좋','습니다','좋습니다','아요','좋아요','아','좋아',''],['가다','ir','가','ㅂ니다','갑니다','아요','가요','아','가','No formal, o ㅂ entra embaixo da raiz (como 받침): 가 + ㅂ니다 = 갑니다.'],['보다','ver','보','ㅂ니다','봅니다','아요','봐요','아','봐','보 + 아 se juntam e viram 봐.'],['오다','vir','오','ㅂ니다','옵니다','아요','와요','아','와','오 + 아 se juntam e viram 와.'],['마시다','beber','마시','ㅂ니다','마십니다','어요','마셔요','어','마셔','시 + 어 se juntam e viram 셔.'],['배우다','aprender','배우','ㅂ니다','배웁니다','어요','배워요','어','배워','우 + 어 se juntam e viram 워.'],['하다','fazer','하','ㅂ니다','합니다','해요','해요','해','해','하다 é especial: no educado e no íntimo, 하 vira 해.'],['공부하다','estudar','공부하','ㅂ니다','공부합니다','해요','공부해요','해','공부해','Todo verbo com 하다 segue o 하다.']];
const FP=[['Obrigada','감사합니다','고마워요','고마워'],['Desculpa','죄송합니다','미안해요','미안해'],['Olá','안녕하십니까','안녕하세요','안녕'],['Sim','네','네','응'],['Não','아니요','아니요','아니'],['Tchau (para quem vai)','안녕히 가십시오','안녕히 가세요','잘 가'],['Prazer em conhecer','처음 뵙겠습니다','반가워요','반가워'],['Tudo bem com você?','잘 지내십니까?','잘 지내요?','잘 지내?']];
let FM={tab:'quem',q:null,lock:false,v:0};
function newFM(){const q=pick('formal',FM.q&&FM.q.id);FM.q=q;FM.lock=false;FM.opts=q.o?shuffle(q.o):null}
function viewFormal(){if(!FM.q)newFM();
 app.innerHTML=`<div class="screen"><div><h1>Com quem estou falando?</h1><p class="hint">No coreano, o <b>final do verbo</b> muda conforme a pessoa. O sentido é o mesmo; o que muda é o tom.</p></div>
 <div class="levels">${Object.values(LV).map(l=>`<div class="lvl ${l[1]}"><span class="e">${l[2]}</span><b>${l[0]}</b><span class="k2">${l[3]} ${snd(l[3])}</span><span>${l[4]}</span></div>`).join('')}</div>
 <div class="seg"><button data-t="quem" class="${FM.tab==='quem'?'on':''}">Treinar</button><button data-t="verbo" class="${FM.tab==='verbo'?'on':''}">Mesmo verbo</button><button data-t="frases" class="${FM.tab==='frases'?'on':''}">Frases prontas</button></div><div id="fbody"></div></div>`;
 app.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{FM.tab=b.dataset.t;viewFormal()});
 const B=$('#fbody');
 if(FM.tab==='quem'){const q=FM.q;
  B.innerHTML=`${lvlBar('formal')}<div class="panel" style="margin-top:12px"><div class="scene">${q.e}</div><h2 style="text-align:center">${q.t}</h2><p class="hint" style="text-align:center">${q.o?'Qual frase usar?':'Qual nível usar?'}</p>
  <div class="opts">${q.o?FM.opts.map(o=>`<button class="opt ko" data-a="${esc(o)}">${o}</button>`).join(''):Object.entries(LV).map(([k,l])=>`<button class="opt" data-l="${k}">${l[2]} ${l[0]}</button>`).join('')}</div>
  <p class="fb" id="lfb"></p><button class="btn main" id="lNext" hidden>Próxima situação</button></div>`;
  const done=ok=>{say(q.o?q.o[0]:LV[q.r[0]][3]);revealPt(B);$('#lfb').textContent=(ok?'Isso! ':'Não é bem assim. ')+q.why;$('#lfb').className='fb '+(ok?'ok':'bad');hit('formal',q.id,ok);$('#lNext').hidden=false};
  B.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{if(FM.lock)return;FM.lock=true;const ok=q.r.includes(b.dataset.l);B.querySelectorAll('[data-l]').forEach(x=>{if(q.r.includes(x.dataset.l))x.classList.add('right')});if(!ok)b.classList.add('wrong');done(ok)});
  B.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{if(FM.lock)return;FM.lock=true;const ok=b.dataset.a===q.o[0];B.querySelectorAll('[data-a]').forEach(x=>{if(x.dataset.a===q.o[0])x.classList.add('right')});if(!ok)b.classList.add('wrong');done(ok)});
  $('#lNext').onclick=()=>{newFM();viewFormal()}}
 else if(FM.tab==='verbo'){const v=FV[FM.v];const rows=[['formal',v[3],v[4]],['educado',v[5],v[6]],['intimo',v[7],v[8]]];
  B.innerHTML=`<div class="panel"><p class="hint">Escolha um verbo e veja a raiz receber cada final.</p><div class="vchips">${FV.map((x,i)=>`<button class="${i===FM.v?'on':''}" data-v="${i}">${x[0]}</button>`).join('')}</div>
  <h2><span class="ko">${v[0]}</span> · ${v[1]}</h2><div class="row"><span class="hint">Raiz:</span><span class="piece c-jade">${v[2]}</span><span class="hint">(${v[0]} sem o 다)</span></div>
  <div class="lego">${rows.map(([k,e,f],i)=>`<div class="lrow fade" style="animation-delay:${i*.15}s"><span class="chip ${LV[k][1]}">${LV[k][0]}</span><span class="piece c-jade">${v[2]}</span><span class="plus">+</span><span class="piece ${LV[k][1]}">${e}</span><span class="plus">=</span><span class="piece" style="background:var(--raised)">${f}</span></div>`).join('')}</div>
  ${v[9]?`<p class="note">${v[9]}</p>`:''}<p class="hint">Regra do formal: raiz termina em consoante → <span class="ko">습니다</span>. Termina em vogal → <span class="ko">ㅂ니다</span>.</p></div>`;
  B.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{FM.v=+b.dataset.v;viewFormal()})}
 else{B.innerHTML=`<div class="panel"><div class="tbl"><table><tr><th></th><th>🎩 Formal</th><th>🙂 Educado</th><th>🤝 Íntimo</th></tr>${FP.map(r=>`<tr><td style="font-size:13px;color:var(--muted)">${r[0]}</td>${r.slice(1).map(x=>`<td class="ko" style="font-size:16px">${x} ${snd(x)}</td>`).join('')}</tr>`).join('')}</table></div>
  <p class="note">Na dúvida, use sempre o <b>educado</b> (요). Ele nunca ofende. O íntimo só depois que a pessoa disser <span class="ko">말 놓으세요</span> ("pode falar de modo íntimo comigo").</p></div>`}}

/* ================= Diálogos ================= */
let DG={sel:null,mode:'ler',tr:false,step:0,ok:0,lock:false,q:'',cat:'todos'};
const myLines=d=>d.l.map((x,i)=>[x,i]).filter(([x])=>x[0]==='me').map(([x,i])=>i);
function viewDial(){
 if(DG.sel===null){const l=curLv('dialogos');
  const list=DL.filter(d=>DG.cat==='todos'||(DG.cat==='dorama'?d.cat==='dorama':d.dif)).filter(d=>!DG.q||(d.t+' '+d.ctx+' '+d.tom).toLowerCase().includes(DG.q.toLowerCase()));
  app.innerHTML=`<div class="screen"><div><h1>Diálogos reais</h1><p class="hint">Leia a conversa, entenda cada fala e depois treine: o app esconde as suas falas e você escolhe a certa.</p></div>${lvlBar('dialogos')}
  <div class="seg"><button data-c="todos" class="${DG.cat==='todos'?'on':''}">Todos</button><button data-c="dorama" class="${DG.cat==='dorama'?'on':''}">🎬 Doramas</button><button data-c="dificil" class="${DG.cat==='dificil'?'on':''}">🔥 Difíceis</button></div>
  ${DG.cat==='dorama'?`<div class="panel"><h3>Expressões que mais aparecem nos doramas</h3><p class="hint">As cenas são originais, no estilo dos doramas, com as falas mais comuns.</p><p class="tap-hint">${MIC} Toque na expressão para ouvir.</p><div class="kw">${DRX.map(k=>`<span><b>${k[0]}</b>${k[1]}</span>`).join('')}</div><button class="btn main" data-go="frases" style="align-self:flex-start">🎬 Ver todas as frases de dorama ›</button></div>`:''}
  <label class="search"><svg viewBox="0 0 24 24" fill="none" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="dq" type="search" placeholder="Buscar situação (médico, briga, hospital…)" aria-label="Buscar diálogo" value="${esc(DG.q)}"></label>
  <div class="path">${list.map(d=>{const m=mget('dialogos',d.id),locked=l!==null&&d.lv>l&&d.cat!=='dorama';return `<button class="step" data-d="${d.id}" ${locked?'style="opacity:.55"':''}><span class="ic c-yel" style="font-family:var(--ui)">${d.e}</span><span class="tx"><strong>${d.t}</strong><span>${d.ctx}</span><span><span class="chip ${d.tom==='íntimo'?'c-yel':d.tom==='educado'?'c-jade':'c-blue'}">${d.tom}</span>${d.cat==='dorama'?' · 🎬 dorama':d.dif?' · 🔥 difícil':' · nível '+d.lv}</span></span><span class="pct">${m>=NEED?'✓':locked?'🔒':m?'1/2':''}</span></button>`}).join('')||'<p class="hint">Nada encontrado.</p>'}</div></div>`;
  const inp=$('#dq');inp.oninput=()=>{DG.q=inp.value;const pos=inp.selectionStart;viewDial();const n=$('#dq');n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}};
  app.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{DG.cat=b.dataset.c;viewDial()});bindGo();
  app.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{DG.sel=b.dataset.d;DG.mode='ler';DG.tr=false;window.scrollTo(0,0);viewDial()});return}
 const d=DL.find(x=>x.id===DG.sel);
 const head=`<div class="row"><button class="btn small" id="dBack">‹ Todos os diálogos</button></div><div><h1>${d.e} ${d.t}</h1><p class="hint">${d.ctx}</p></div>
  <div class="panel"><h3>Palavras-chave</h3><p class="tap-hint">${MIC} Toque na palavra em coreano para ouvir.</p><div class="kw">${d.kw.map(k=>`<span><b>${k[0]}</b>${k[1]}</span>`).join('')}</div></div>`;
 if(DG.mode==='ler'){
  app.innerHTML=`<div class="screen">${head}
  <div class="row" style="justify-content:space-between"><span class="hint">Toque numa fala para ver a tradução.</span><button class="btn small" id="trAll">${DG.tr?'Esconder traduções':'Mostrar todas'}</button></div>
  <div class="chat">${d.l.map((x,i)=>`<button class="bub ${x[0]==='me'?'me':''}" data-ln="${i}"><span class="who">${x[0]==='me'?'Você':x[0]}</span><span class="k">${x[1]} ${snd(x[1])}</span><span class="tr" ${DG.tr?'':'hidden'}>${x[2]} <span class="sv" data-sv="${i}">📒 Salvar</span></span></button>`).join('')}</div>
  <button class="btn main wide" id="dTrain">Treinar este diálogo</button></div>`;
  app.querySelectorAll('[data-ln]').forEach(b=>b.onclick=e=>{const sv=e.target.closest('[data-sv]');if(sv){const x=d.l[+sv.dataset.sv];addNote(x[1],x[2],d.cat==='dorama'?'Dorama':'Frase',d.t);return}const t=b.querySelector('.tr');t.hidden=!t.hidden});
  $('#trAll').onclick=()=>{DG.tr=!DG.tr;viewDial()};
  $('#dTrain').onclick=()=>{DG.mode='treino';DG.step=0;DG.ok=0;DG.lock=false;DG.opts=null;viewDial()};
 }else{
  const mine=myLines(d);
  if(DG.step>=mine.length){const all=DG.ok===mine.length;
   app.innerHTML=`<div class="screen">${head}<div class="card"><div class="big">${all?'🎉':'💪'}</div><h2>${DG.ok} de ${mine.length} falas certas</h2><p class="hint">${all?(mget('dialogos',d.id)>=NEED?'Diálogo dominado! Ele saiu da sua lista.':'Ótimo! Acerte tudo mais uma vez para dominar este diálogo.'):'Leia de novo com calma e treine outra vez.'}</p>
   <div class="row" style="justify-content:center"><button class="btn" id="dRead">Ler de novo</button><button class="btn main" id="dAgain">Treinar de novo</button></div></div></div>`;
   $('#dBack').onclick=()=>{DG.sel=null;viewDial()};$('#dRead').onclick=()=>{DG.mode='ler';viewDial()};$('#dAgain').onclick=()=>{DG.step=0;DG.ok=0;DG.lock=false;DG.opts=null;viewDial()};return}
  const idx=mine[DG.step],right=d.l[idx][1];
  if(!DG.opts){const pool=DL.filter(x=>x.id!==d.id).flatMap(x=>x.l.filter(y=>y[0]==='me').map(y=>y[1])).concat(d.l.filter((y,j)=>y[0]==='me'&&j!==idx).map(y=>y[1]));DG.opts=shuffle([right,...shuffle([...new Set(pool)].filter(x=>x!==right)).slice(0,2)])}
  app.innerHTML=`<div class="screen">${head}<span class="count">Sua fala ${DG.step+1} de ${mine.length}</span>
  <div class="chat">${d.l.slice(0,idx).map(x=>`<div class="bub ${x[0]==='me'?'me':''}"><span class="who">${x[0]==='me'?'Você':x[0]}</span><span class="k">${x[1]} ${snd(x[1])}</span><span class="tr">${x[2]}</span></div>`).join('')}
  <div class="bub me blank"><span class="who">Você</span><span class="k">O que você responde?</span><span class="tr">${d.l[idx][2]}</span></div></div>
  <div class="opts">${DG.opts.map(o=>`<button class="opt ko" style="font-size:17px" data-a="${esc(o)}">${o}</button>`).join('')}</div>
  <p class="fb" id="dfb"></p><button class="btn main" id="dNext" hidden>Continuar</button></div>`;
  app.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{if(DG.lock)return;DG.lock=true;const ok=b.dataset.a===right;if(ok)DG.ok++;
   app.querySelectorAll('[data-a]').forEach(x=>{if(x.dataset.a===right)x.classList.add('right')});if(!ok)b.classList.add('wrong');
   say(right);revealPt(app);$('#dfb').textContent=(ok?'Isso!':'A resposta certa está em verde.')+' Veja embaixo de cada frase o que ela significa.';$('#dfb').className='fb '+(ok?'ok':'bad');$('#dNext').hidden=false;
   if(DG.step===mine.length-1)hit('dialogos',d.id,DG.ok===mine.length)});
  $('#dNext').onclick=()=>{DG.step++;DG.lock=false;DG.opts=null;viewDial()}}
 $('#dBack').onclick=()=>{DG.sel=null;viewDial()}}

/* ================= Palavras ================= */
const GAP=[0,1,3,7,14,30,60,120],DAY=864e5;let WC={cur:null,rev:false};
function vUnlocked(){let u=1;for(const l of [2,3,4,5]){const prev=W.filter(w=>w.lv===l-1);if(prev.filter(w=>st.srs[w.k]&&st.srs[w.k].b>=2).length/prev.length>=0.8)u=l;else break}return u}
const dueW=()=>{const n=Date.now(),u=vUnlocked();return W.filter(w=>w.lv<=u&&(!st.srs[w.k]||st.srs[w.k].d<=n))};
function pickW(){const d=dueW();const u=vUnlocked();const fresh=d.filter(w=>!st.srs[w.k]);const pool=d.filter(w=>st.srs[w.k]).concat(fresh.slice(0,10));WC={cur:pool.length?pickR(pool.slice(0,15)):null,rev:false}}
function viewWords(){const u=vUnlocked();if(u>st.vlv){st.vlv=u;save();setTimeout(()=>toast(`🎉 Palavras do nível ${u} liberadas!`),300)}
 if(!WC.cur)pickW();
 const lvName=['Básicas do dia a dia','Verbos e palavras do cotidiano','Trabalho e vida adulta','Palavras avançadas','Emoções e doramas'];
 const cur=W.filter(w=>w.lv===u),firm=cur.filter(w=>st.srs[w.k]&&st.srs[w.k].b>=2).length;
 app.innerHTML=`<div class="screen"><div><h1>Palavras</h1><p class="hint">Quando você lembra, a palavra demora mais para voltar (1, 3, 7, 14, 30, 60 e 120 dias). Quando esquece, ela volta logo.</p></div>
 <div class="lvlbar"><div class="row" style="justify-content:space-between"><b>Nível ${u} de 5 · ${lvName[u-1]}</b><span class="count">${firm} de ${cur.length} fixadas</span></div><div class="prog"><i style="width:${firm/cur.length*100}%"></i></div>
 <div class="row" style="justify-content:space-between"><span class="hint" style="font-size:12.5px">${u<5?'Fixe 80% para liberar o próximo nível.':'Último nível.'}</span>${u<5?'<button class="btn small" id="wSkip">Já sei este nível</button>':''}</div></div>
 <div class="card" id="wc"></div>
 <h2>Todas as palavras</h2><label class="search"><svg viewBox="0 0 24 24" fill="none" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="ws" type="search" placeholder="Buscar em coreano ou português" aria-label="Buscar palavra"></label><div class="list" id="wl"></div></div>`;
 const sk=$('#wSkip');if(sk)sk.onclick=()=>{cur.forEach(w=>st.srs[w.k]={b:4,d:Date.now()+14*DAY});save();WC.cur=null;viewWords()};
 renderCard();renderWL();$('#ws').oninput=renderWL}
function renderCard(){const n=dueW().length,c=$('#wc');
 if(!WC.cur){c.innerHTML=`<div class="big">🎉</div><h2>Revisão de hoje concluída</h2><p class="hint">Volte amanhã para as próximas.</p>`;return}const w=WC.cur;
 c.innerHTML=`<span class="count">${n} para revisar · nível ${w.lv}</span><div class="big">${w.k}</div>${snd(w.k)}
 ${WC.rev?`<h2>${w.m}</h2><button class="btn small" id="wSave">📒 Salvar no caderno</button><div class="grade"><button class="btn g-bad" data-g="0">Não lembrei</button><button class="btn" data-g="1">Mais ou menos</button><button class="btn g-ok" data-g="2">Lembrei</button></div>`:`<button class="btn main" id="rv">Mostrar significado</button>`}`;
 const rv=$('#rv');if(rv)rv.onclick=()=>{WC.rev=true;renderCard()};const ws=$('#wSave');if(ws)ws.onclick=()=>addNote(w.k,w.m,'Palavra','Palavras');
 c.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{const g=+b.dataset.g;let lv=(st.srs[w.k]||{b:0}).b;lv=g===0?0:g===1?Math.max(1,lv):Math.min(lv+1,GAP.length-1);
  st.srs[w.k]={b:lv,d:Date.now()+(g===0?3e5:GAP[lv]*DAY)};touchDay();save();pickW();
  if(vUnlocked()>st.vlv){viewWords()}else{renderCard();renderWL()}})}
function renderWL(){const q=($('#ws')||{value:''}).value.trim().toLowerCase(),u=vUnlocked();
 $('#wl').innerHTML=W.filter(w=>!q||w.k.includes(q)||w.m.toLowerCase().includes(q)).map(w=>{const b=st.srs[w.k]?st.srs[w.k].b:-1;const[l,c]=w.lv>u?['🔒 nível '+w.lv,'c-sky']:b<0?['nova','c-plum']:b===0?['revisar','c-red']:b>=3?['fixada','c-jade']:['aprendendo','c-yel'];
 return `<div class="item">${snd(w.k)}<div class="txt"><div class="k">${w.k}</div><div class="m">${w.m}</div></div><span class="chip ${c}">${l}</span></div>`}).join('')||'<div class="item hint">Nenhuma palavra encontrada.</div>'}

/* ================= Caderno ================= */
if(!Array.isArray(st.notes))st.notes=[];
function addNote(ko,m,tag,src){if(st.notes.some(n=>n.ko===ko)){toast('Já está no seu caderno');return}st.notes.unshift({id:'n'+Date.now(),ko,m:m||'',tag:tag||'Outro',src:src||'',at:Date.now()});save();toast('Salvo no caderno 📒')}
const TAGS=['Frase','Palavra','Gramática','Dorama','Outro'];
let NB={edit:null,q:'',tag:'',del:false,tagSel:'Frase',bk:false};
function viewNotes(){
 if(NB.edit!==null){const n=NB.edit==='new'?{ko:'',m:'',tag:NB.tagSel}:st.notes.find(x=>x.id===NB.edit)||{ko:'',m:'',tag:'Outro'};if(NB.edit!=='new'&&!NB.tagTouched)NB.tagSel=n.tag;
  app.innerHTML=`<div class="screen"><div class="row"><button class="btn small" id="nBack">‹ Voltar ao caderno</button></div><h1>${NB.edit==='new'?'Nova anotação':'Editar anotação'}</h1>
  <div class="panel"><label class="eyebrow" for="nKo">Em coreano</label><textarea id="nKo" class="field ko" rows="3" lang="ko" placeholder="여기에 한국어로 쓰세요">${esc(n.ko)}</textarea>
  <label class="eyebrow" for="nM">Significado ou observação</label><textarea id="nM" class="field" rows="3" placeholder="O que significa, quando usar, de onde veio…">${esc(n.m)}</textarea>
  <span class="eyebrow">Etiqueta</span><div class="chips">${TAGS.map(t=>`<button class="pick ${t===NB.tagSel?'on':''}" data-tg="${t}">${t}</button>`).join('')}</div>
  <div class="row"><button class="btn main" id="nSave">Salvar</button>${NB.edit!=='new'?`<button class="btn" id="nDel" style="color:var(--bad)">${NB.del?'Toque de novo para apagar':'Apagar'}</button>`:''}</div></div>
  <p class="note">Para escrever em coreano, adicione o teclado <b>Coreano (한국어)</b> nas configurações de teclado do celular.</p></div>`;
  app.querySelectorAll('[data-tg]').forEach(b=>b.onclick=()=>{NB.tagSel=b.dataset.tg;NB.tagTouched=true;app.querySelectorAll('[data-tg]').forEach(x=>x.classList.toggle('on',x===b))});
  $('#nBack').onclick=()=>{NB.edit=null;NB.del=false;NB.tagTouched=false;viewNotes()};
  $('#nSave').onclick=()=>{const ko=$('#nKo').value.trim(),m=$('#nM').value.trim();if(!ko&&!m){toast('Escreva alguma coisa antes de salvar');return}
   if(NB.edit==='new')st.notes.unshift({id:'n'+Date.now(),ko,m,tag:NB.tagSel,src:'',at:Date.now()});else Object.assign(st.notes.find(x=>x.id===NB.edit),{ko,m,tag:NB.tagSel});
   save();touchDay();toast('Salvo ✓');NB.edit=null;NB.tagTouched=false;viewNotes()};
  const dl=$('#nDel');if(dl)dl.onclick=()=>{if(!NB.del){NB.del=true;dl.textContent='Toque de novo para apagar';return}st.notes=st.notes.filter(x=>x.id!==NB.edit);save();toast('Anotação apagada');NB.edit=null;NB.del=false;viewNotes()};return}
 const q=NB.q.trim().toLowerCase();const list=st.notes.filter(n=>(!NB.tag||n.tag===NB.tag)&&(!q||(n.ko+' '+n.m+' '+n.src).toLowerCase().includes(q)));
 app.innerHTML=`<div class="screen"><div><h1>Meu caderno</h1><p class="hint">Suas anotações em coreano. Nos diálogos e nas palavras, toque em 📒 para salvar aqui.</p></div>
 <button class="btn main wide" id="nNew">+ Nova anotação</button>
 <label class="search"><svg viewBox="0 0 24 24" fill="none" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="nq" type="search" placeholder="Buscar no caderno" aria-label="Buscar no caderno" value="${esc(NB.q)}"></label>
 <div class="chips"><button class="pick ${!NB.tag?'on':''}" data-ft="">Todas (${st.notes.length})</button>${TAGS.map(t=>{const c=st.notes.filter(n=>n.tag===t).length;return c?`<button class="pick ${NB.tag===t?'on':''}" data-ft="${t}">${t} (${c})</button>`:''}).join('')}</div>
 ${list.length?`<div class="list">${list.map(n=>`<button class="note-item" data-n="${n.id}"><span class="k">${esc(n.ko)} ${snd(n.ko)}</span>${n.m?`<span class="m">${esc(n.m)}</span>`:''}<span class="row" style="gap:6px"><span class="chip c-sky">${n.tag}</span>${n.src?`<span class="count">${esc(n.src)}</span>`:''}</span></button>`).join('')}</div>`:`<div class="card"><div class="big">📒</div><h2>${st.notes.length?'Nada encontrado':'Seu caderno está vazio'}</h2><p class="hint">${st.notes.length?'Tente outra busca.':'Escreva sua primeira anotação ou salve frases dos diálogos.'}</p></div>`}
 <div class="panel"><h3>Backup do seu progresso</h3><p class="hint">Tudo fica salvo neste navegador. Copie o backup de vez em quando e guarde (no WhatsApp ou num e-mail para você mesma) para não perder nada se trocar de celular.</p>
 <div class="row"><button class="btn small" id="bkCopy">Copiar backup</button><button class="btn small" id="bkOpen">Restaurar backup</button></div><div id="bkArea"></div></div></div>`;
 const inp=$('#nq');inp.oninput=()=>{NB.q=inp.value;const pos=inp.selectionStart;viewNotes();const n=$('#nq');n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}};
 app.querySelectorAll('[data-ft]').forEach(b=>b.onclick=()=>{NB.tag=b.dataset.ft;viewNotes()});
 app.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{NB.edit=b.dataset.n;NB.del=false;NB.tagTouched=false;viewNotes();window.scrollTo(0,0)});
 $('#nNew').onclick=()=>{NB.edit='new';NB.tagSel='Frase';NB.tagTouched=false;viewNotes();window.scrollTo(0,0)};
 $('#bkCopy').onclick=()=>{const data=JSON.stringify(st);const show=()=>{$('#bkArea').innerHTML=`<textarea class="field" rows="4" readonly id="bkTxt">${esc(data)}</textarea><p class="hint">Selecione tudo e copie.</p>`;$('#bkTxt').select()};
  try{navigator.clipboard.writeText(data).then(()=>toast('Backup copiado ✓'),show)}catch(e){show()}};
 $('#bkOpen').onclick=()=>{$('#bkArea').innerHTML=`<textarea class="field" rows="4" id="bkIn" placeholder="Cole aqui o backup que você copiou"></textarea><button class="btn small" id="bkGo" style="margin-top:8px">Restaurar agora</button>`;
  $('#bkGo').onclick=()=>{try{const o=JSON.parse($('#bkIn').value);if(typeof o!=='object'||!o)throw 0;st=Object.assign({},DEF,o);if(!st.m)st.m={};if(!Array.isArray(st.notes))st.notes=[];save();toast('Backup restaurado ✓');renderStreak();viewNotes()}catch(e){toast('Esse texto não é um backup válido')}}}}

/* ================= O que eu já sei ================= */
let FX={tab:'todos',q:''};
function fixedItems(){const n=Date.now(),days=d=>{const x=Math.ceil((d-n)/864e5);return x<=0?'revisar hoje':`revisão em ${x} ${x>1?'dias':'dia'}`};const out=[];
 const add=(mod,label,ko,m)=>out.push({mod,label,ko,m});
 S.filter(x=>mget('ordem',x.id)>=NEED).forEach(x=>add('ordem','Frase',x.a[0],x.pt+' · '+days((rvGet('ordem',x.id)||{d:n}).d)));
 VB.filter(x=>mget('verbos',x.id)>=NEED).forEach(x=>add('verbos','Verbo',x.d+' → '+x.res,x.m+' · '+days((rvGet('verbos',x.id)||{d:n}).d)));
 PQ.filter(x=>mget('particulas',x.id)>=NEED).forEach(x=>{const r=x.t.startsWith('x:')?x.t.split(':')[1]:x.t.startsWith('lugar')?x.t.split(':')[1]:(hasB(x.n)?PJ[x.t][0]:PJ[x.t][1]);add('particulas','Partícula',x.n+r+' '+x.rest,x.pt+' · '+days((rvGet('particulas',x.id)||{d:n}).d))});
 FS.filter(x=>mget('formal',x.id)>=NEED).forEach(x=>add('formal','Formalidade',x.o?x.o[0]:LV[x.r[0]][0],x.e+' '+x.t+' · '+days((rvGet('formal',x.id)||{d:n}).d)));
 DL.filter(x=>mget('dialogos',x.id)>=NEED).forEach(x=>add('dialogos','Diálogo',x.e+' '+x.t,x.ctx+' · '+days((rvGet('dialogos',x.id)||{d:n}).d)));
 W.filter(w=>st.srs[w.k]&&st.srs[w.k].b>=3).forEach(w=>add('vocab','Palavra',w.k,w.m+' · '+days(st.srs[w.k].d)));
 return out}
function viewFixed(){const all=fixedItems();const q=FX.q.trim().toLowerCase();
 const list=all.filter(x=>(FX.tab==='todos'||x.mod===FX.tab)&&(!q||(x.ko+' '+x.m).toLowerCase().includes(q)));
 const cnt=k=>all.filter(x=>x.mod===k).length;
 app.innerHTML=`<div class="screen"><div><h1>O que eu já sei</h1><p class="hint">Tudo o que você fixou. Cada item volta para revisão de tempos em tempos (14, 30, 60 e 120 dias) para não cair no esquecimento.</p></div>
 <div class="panel"><div class="row" style="justify-content:space-between;align-items:baseline"><span class="eyebrow">Total fixado</span><span style="font-size:34px;font-weight:700;font-variant-numeric:tabular-nums">${all.length}</span></div>${bars(Object.fromEntries(SK.map(s=>[s.k,progOf(s.k)])))}</div>
 <label class="search"><svg viewBox="0 0 24 24" fill="none" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="fxq" type="search" placeholder="Buscar no que você já sabe" aria-label="Buscar" value="${esc(FX.q)}"></label>
 <div class="chips"><button class="pick ${FX.tab==='todos'?'on':''}" data-fx="todos">Tudo (${all.length})</button>${SK.map(s=>`<button class="pick ${FX.tab===s.k?'on':''}" data-fx="${s.k}">${s.n} (${cnt(s.k)})</button>`).join('')}</div>
 ${list.length?`<div class="list">${list.slice(0,300).map(x=>`<div class="item">${snd(x.ko)}<div class="txt"><div class="k" style="font-size:18px">${esc(x.ko)}</div><div class="m">${esc(x.m)}</div></div><span class="chip ${skObj(x.mod).cls}">${x.label}</span></div>`).join('')}</div>`:`<div class="card"><div class="big">🌱</div><h2>${all.length?'Nada encontrado':'Ainda nada fixado'}</h2><p class="hint">${all.length?'Tente outra busca.':'Acerte um item 2 vezes seguidas e ele aparece aqui.'}</p></div>`}</div>`;
 const inp=$('#fxq');inp.oninput=()=>{FX.q=inp.value;const pos=inp.selectionStart;viewFixed();const n=$('#fxq');n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}};
 app.querySelectorAll('[data-fx]').forEach(b=>b.onclick=()=>{FX.tab=b.dataset.fx;viewFixed()})}

/* ================= Materiais ================= */
const M=[['Nuri-Sejong Hakdang','Cursos gratuitos do Instituto Sejong, por nível, com vídeos e exercícios.','https://nuri.iksi.or.kr','sejong curso nível'],['Talk To Me In Korean','Lições de gramática e expressões do dia a dia, do básico ao avançado.','https://www.talktomeinkorean.com','gramática expressões'],['How to Study Korean','Gramática explicada passo a passo, unidade por unidade.','https://www.howtostudykorean.com','gramática partículas verbos'],['Dicionário Naver','Dicionário com frases de exemplo reais.','https://dict.naver.com','dicionário palavras significado'],['Papago','Tradutor coreano–português para conferir suas frases.','https://papago.naver.com','tradutor frases']];
function viewMat(){app.innerHTML=`<div class="screen"><div><h1>Materiais</h1><p class="hint">Para aprofundar. Abrem no site original.</p></div><label class="search"><svg viewBox="0 0 24 24" fill="none" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="ms" type="search" placeholder="Buscar material" aria-label="Buscar material"></label><div class="list" id="ml"></div></div>`;
 const r=()=>{const q=$('#ms').value.trim().toLowerCase();$('#ml').innerHTML=M.filter(m=>!q||m.join(' ').toLowerCase().includes(q)).map(m=>`<a class="item" href="${m[2]}" target="_blank" rel="noopener"><div class="txt"><strong>${m[0]} ↗</strong><div class="m">${m[1]}</div></div></a>`).join('')||'<div class="item hint">Nada encontrado.</div>'};$('#ms').oninput=r;r()}

/* ================= Números ================= */
const SD=['','일','이','삼','사','오','육','칠','팔','구'];
function sino4(n){let s='';[[1000,'천'],[100,'백'],[10,'십'],[1,'']].forEach(([u,w])=>{const d=Math.floor(n/u)%10;if(d)s+=(d===1&&u>1?'':SD[d])+w});return s}
function sino(n){n=Math.floor(Math.abs(n));if(n===0)return '영';const ek=Math.floor(n/1e8),man=Math.floor(n/1e4)%1e4,r=n%1e4;const p=[];
 if(ek)p.push(sino4(ek)+'억');if(man)p.push((man===1?'':sino4(man))+'만');if(r)p.push(sino4(r));return p.join(' ')}
const NT=['','열','스물','서른','마흔','쉰','예순','일흔','여든','아흔'],NU=['','하나','둘','셋','넷','다섯','여섯','일곱','여덟','아홉'],NC={하나:'한',둘:'두',셋:'세',넷:'네'};
function native(n,ct){if(n<1||n>99)return '';const t=Math.floor(n/10),u=n%10;if(ct&&u===0&&t===2)return '스무';return NT[t]+(ct&&NC[NU[u]]?NC[NU[u]]:NU[u])}
const MONTH=n=>n===6?'유월':n===10?'시월':sino(n)+'월';
const fmtBR=n=>n.toLocaleString('pt-BR');
const NUM={tab:'aprender',q:null,ans:false};
const NTY={sino:'Sino-coreano',nativo:'Nativo',hora:'Horas',idade:'Idade',dinheiro:'Dinheiro',pessoas:'Pessoas',coisas:'Coisas',data:'Datas',ouvir:'Ouvir',montar:'Montar'};
const NDL=[
 {e:'☕',t:'No café',l:[['Atendente','주문하시겠어요?','Vai pedir?'],['me','아메리카노 두 잔하고 케이크 한 개 주세요.','Dois americanos e um bolo, por favor.'],['Atendente','네, 모두 만 이천오백 원입니다.','Certo, tudo dá 12.500 wons.'],['me','카드로 할게요.','Vou pagar no cartão.']],q:[['Quantos cafés ela pediu?','2',['1','3','12']],['Quanto deu a conta?','₩ 12.500',['₩ 2.500','₩ 10.500','₩ 125.000']]]},
 {e:'🕒',t:'Marcando um encontro',l:[['Amiga','내일 몇 시에 만날까?','Que horas a gente se encontra amanhã?'],['me','오후 세 시 어때?','Que tal às 3 da tarde?'],['Amiga','좀 늦을 것 같아. 세 시 반은?','Acho que vou me atrasar um pouco. E 3 e meia?'],['me','좋아. 강남역 이 번 출구에서 보자.','Ótimo. Nos vemos na saída 2 da estação Gangnam.']],q:[['A que horas elas vão se encontrar?','3:30',['3:00','2:30','13:30']],['Em qual saída da estação?','2',['3','1','10']]]},
 {e:'🎂',t:'Quantos anos?',l:[['Colega','실례지만 나이가 어떻게 되세요?','Desculpe, quantos anos você tem?'],['me','서른두 살이에요.','Tenho 32 anos.'],['Colega','아, 저보다 두 살 많으시네요. 저는 서른 살이에요.','Ah, você é dois anos mais velha que eu. Eu tenho 30.'],['me','그럼 편하게 언니라고 불러요.','Então pode me chamar de "unni", sem cerimônia.']],q:[['Quantos anos ela tem?','32',['30','22','23']],['E a colega?','30',['32','20','40']]]},
 {e:'📱',t:'Número de telefone',l:[['Amigo','전화번호 좀 알려 주세요.','Me passa o seu telefone, por favor.'],['me','공일공, 이삼사오, 육칠팔구예요.','É 010-2345-6789.'],['Amigo','공일공 이삼사오 육칠팔구, 맞죠?','010-2345-6789, certo?'],['me','네, 맞아요. 이따 문자 주세요.','Isso. Me manda uma mensagem depois.']],q:[['Qual é o número dela?','010-2345-6789',['010-2345-6798','010-3456-7890','010-2354-6789']],['Como se diz o zero no telefone?','공',['영','하나','일']]]},
 {e:'🎉',t:'Aniversário',l:[['Amiga','생일이 언제예요?','Quando é o seu aniversário?'],['me','시월 이십오일이에요.','É dia 25 de outubro.'],['Amiga','와, 다음 주네요! 몇 살 돼요?','Nossa, é semana que vem! Vai fazer quantos anos?'],['me','스물아홉 살 돼요.','Vou fazer 29.']],q:[['Quando é o aniversário?','25/10',['25/6','15/10','20/5']],['Quantos anos ela vai fazer?','29',['19','25','39']]]},
 {e:'🍜',t:'No restaurante',l:[['Garçom','몇 분이세요?','Quantas pessoas?'],['me','네 명이요.','Quatro pessoas.'],['Garçom','이쪽으로 앉으세요. 뭐 드릴까요?','Sentem-se por aqui. O que vão querer?'],['me','김밥 세 줄하고 떡볶이 이 인분 주세요.','Três rolos de kimbap e duas porções de tteokbokki, por favor.']],q:[['Quantas pessoas são?','4',['3','2','5']],['Quantos rolos de kimbap?','3',['2','4','1']],['Quantas porções de tteokbokki?','2',['3','4','1']]]},
 {e:'🍎',t:'Na feira',l:[['me','사과 얼마예요?','Quanto é a maçã?'],['Vendedor','한 개에 천오백 원이에요. 다섯 개에 칠천 원!','É 1.500 wons cada. Cinco por 7.000!'],['me','그럼 다섯 개 주세요.','Então me dá cinco.'],['Vendedor','네, 칠천 원입니다. 감사합니다!','Certo, 7.000 wons. Obrigado!']],q:[['Quanto custa uma maçã?','₩ 1.500',['₩ 1.050','₩ 15.000','₩ 5.000']],['Quanto ela pagou por cinco?','₩ 7.000',['₩ 7.500','₩ 5.000','₩ 70.000']]]},
 {e:'🏢',t:'Na empresa',l:[['me','회의실이 몇 층이에요?','Em que andar fica a sala de reunião?'],['Recepção','칠 층이에요. 엘리베이터는 저쪽에 있어요.','No 7º andar. O elevador fica ali.'],['me','회의는 몇 시에 시작해요?','A que horas começa a reunião?'],['Recepção','열 시 십오 분에 시작해요.','Começa às 10:15.']],q:[['Em que andar é a reunião?','7º',['5º','8º','10º']],['A que horas começa?','10:15',['10:50','15:10','11:15']]]},
];
const NDS={i:null,qi:0,pick:null};
function numBuild(){const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1));const k=R(0,3);let p,a,d;
 if(k===0){const n=R(15,59),t=Math.floor(n/10),u=n%10;a=`${native(n,true)} 살`;p=`tenho ${n} anos`;d=[t===2&&!u?'스무':NT[t],u?(NC[NU[u]]||NU[u]):'','살'].filter(Boolean);return{p,a,pieces:d,extra:[sino(t*10),'개']}}
 if(k===1){const h=R(1,12),m=[10,20,30,40,50][R(0,4)];return{p:`${h}:${m}`,a:`${native(h,true)} 시 ${sino(m)} 분`,pieces:[native(h,true),'시',sino(m),'분'],extra:[sino(h),'살']}}
 if(k===2){const v=[3000,5000,8000,12000,15000,25000][R(0,5)];const ps=sino(v).split(' ');return{p:`₩ ${fmtBR(v)}`,a:`${sino(v)} 원`,pieces:ps.concat(['원']),extra:['일','명']}}
 const n=R(2,9);return{p:`${n} pessoas`,a:`${native(n,true)} 명`,pieces:[native(n,true),'명'],extra:[sino(n),'개']}}

function numQ(){const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1));const shuf=a=>a.map(x=>[Math.random(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
 const uniq=(right,wr)=>{const s=[...new Set(wr.filter(w=>w&&w!==right))].slice(0,3);return shuf([right,...s])};
 const types=Object.keys(NTY);const mm=(st.num&&st.num.m)||{};const open=types.filter(t=>(mm[t]||0)<3);const pool=open.length?open:types;const ty=pool[R(0,pool.length-1)];let q;
 if(ty==='montar'){const b=numBuild();const all=b.pieces.concat(b.extra).map((x,i)=>({x,i}));return{ty,build:1,p:`Monte em coreano: <b>${b.p}</b>`,r:b.a,bank:shuf(all),sel:[],w:'Toque nas peças na ordem certa. Lembre: hora e idade usam o nativo; minutos e dinheiro usam o sino-coreano.'}}
 if(ty==='sino'){const n=R(11,99);q={p:`Como se diz <b>${n}</b> no jeito sino-coreano?`,r:sino(n),o:[sino(n+1),sino(n+10<100?n+10:n-10),native(n),sino(Number(String(n).split('').reverse().join(''))||n+2)],w:'Sino-coreano: dezena + 십 + unidade. Ex.: 47 = 사 + 십 + 칠 = 사십칠.'}}
 else if(ty==='nativo'){const n=R(11,49);q={p:`Como se conta <b>${n}</b> no jeito nativo?`,r:native(n),o:[sino(n),native(n+1),native(n+10<100?n+10:n-1),native(n,true)===native(n)?native(n-1):native(n,true)],w:'Nativo: cada dezena tem nome próprio (열 10, 스물 20, 서른 30, 마흔 40) + a unidade (하나, 둘, 셋…).'}}
 else if(ty==='hora'){const h=R(1,12),m=[10,15,20,30,40,45,50][R(0,6)];q={p:`Como se diz a hora <b>${h}:${String(m).padStart(2,'0')}</b>?`,r:`${native(h,true)} 시 ${sino(m)} 분`,o:[`${sino(h)} 시 ${sino(m)} 분`,`${native(h,true)} 시 ${native(m,true)} 분`,`${sino(h)} 시 ${native(m,true)} 분`],w:'Na hora, a <b>hora</b> é nativa (한 시, 두 시, 세 시…) e os <b>minutos</b> são sino-coreanos (이십 분, 삼십 분).'}}
 else if(ty==='idade'){const n=R(15,59);q={p:`Como se diz <b>"tenho ${n} anos"</b>? (só a idade)`,r:`${native(n,true)} 살`,o:[`${sino(n)} 살`,`${native(n,true)} 개`,`${native(n)} 살`===`${native(n,true)} 살`?`${native(n+1,true)} 살`:`${native(n)} 살`],w:'Idade usa o jeito <b>nativo</b> + 살. E antes do 살 o número encurta: 하나→한, 둘→두, 셋→세, 넷→네, 스물→스무.'}}
 else if(ty==='dinheiro'){const v=[1500,3000,5000,8000,12000,15000,25000,30000,50000,120000][R(0,9)];q={p:`Como se diz o preço <b>₩ ${fmtBR(v)}</b>?`,r:`${sino(v)} 원`,o:[`${sino(v*10)} 원`,`${sino(Math.round(v/10))} 원`,`${sino(v+1000)} 원`],w:'Dinheiro usa o jeito <b>sino-coreano</b> + 원. Atenção: o coreano agrupa de 10 mil em 10 mil (만). 15.000 = 만 오천 (1 "만" + 5 mil). E não se fala "일만", só "만".'}}
 else if(ty==='pessoas'){const n=R(1,9);q={p:`Como se diz <b>${n} ${n>1?'pessoas':'pessoa'}</b>?`,r:`${native(n,true)} 명`,o:[`${sino(n)} 명`,`${native(n)} 명`,`${native(n,true)} 개`,`${native(n===9?8:n+1,true)} 명`],w:'Para contar pessoas: número <b>nativo</b> (encurtado) + 명. Ex.: 한 명, 두 명, 세 명.'}}
 else if(ty==='coisas'){const n=R(1,9);q={p:`Como se diz <b>${n} ${n>1?'coisas':'coisa'}</b> (ex.: ${n} maçãs)?`,r:`${native(n,true)} 개`,o:[`${sino(n)} 개`,`${native(n)} 개`,`${native(n,true)} 명`,`${native(n===9?8:n+1,true)} 개`],w:'Para contar coisas: número <b>nativo</b> (encurtado) + 개. 개 é para objetos; 명 é para pessoas.'}}
 else if(ty==='data'){const mo=R(1,12),d=R(1,28);q={p:`Como se diz a data <b>${d}/${mo}</b> (dia ${d} do mês ${mo})?`,r:`${MONTH(mo)} ${sino(d)}일`,o:[`${native(mo,true)}월 ${sino(d)}일`,`${MONTH(mo)} ${native(d,true)}일`,(mo===6||mo===10)?`${sino(mo)}월 ${sino(d)}일`:`${MONTH(mo)} ${sino(d+1)}일`],w:'Datas usam <b>sino-coreano</b>: primeiro o mês (월), depois o dia (일). Atenção: junho é 유월 e outubro é 시월.'}}
 else{const n=R(11,99);q={listen:sino(n),p:'Ouça e escolha o número que você escutou.',r:String(n),o:[String(n+1),String(Number(String(n).split('').reverse().join(''))||n+3),String(n>20?n-10:n+10)],w:`Você ouviu <span class="ko">${sino(n)}</span> = ${n}.`}}
 q.ty=ty;q.opts=uniq(q.r,q.o);return q}
function viewNum(){st.num=st.num||{ok:0,tot:0};const T=NUM.tab;
 const tabs=`<div class="seg">${[['aprender','📘 Aprender'],['conversor','🔢 Converter'],['dialogos','💬 Diálogos'],['treino','🎯 Treino']].map(([k,t])=>`<button data-nt="${k}" class="${T===k?'on':''}" style="font-size:13px;padding:8px 2px">${t}</button>`).join('')}</div>`;
 let body='';
 if(T==='aprender'){const row=n=>`<tr><td style="font-size:15px">${n}</td><td class="ko">${sino(n)}</td><td class="ko">${native(n)}</td></tr>`;
  body=`<div class="panel"><h3>Dois jeitos de contar</h3><p>O coreano tem <b>dois sistemas de números</b>. Os dois são usados todos os dias. O que muda é <b>para quê</b>:</p>
  <div class="tbl"><table><tr><th>🇨🇳 Sino-coreano</th><th>🇰🇷 Nativo</th></tr><tr><td style="font-size:14px">Vem do chinês. Usado para <b>datas, dinheiro, minutos, telefone, andar do prédio</b> e números grandes.</td><td style="font-size:14px">Coreano puro. Usado para <b>horas, idade</b> e para <b>contar coisas e pessoas</b>. Só vai até 99.</td></tr></table></div></div>
  <div class="panel"><h3>De 1 a 10</h3><p class="hint">Toque no coreano para ouvir.</p><div class="tbl"><table><tr><th></th><th>Sino-coreano</th><th>Nativo</th></tr>${[1,2,3,4,5,6,7,8,9,10].map(row).join('')}</table></div><p class="hint">Zero: <span class="ko ko-tap">영</span> (no telefone se diz <span class="ko ko-tap">공</span>).</p></div>
  <div class="panel"><h3>Dezenas</h3><div class="tbl"><table><tr><th></th><th>Sino-coreano</th><th>Nativo</th></tr>${[20,30,40,50,60,70,80,90].map(row).join('')}</table></div>
  <p><b>Como montar:</b> no sino-coreano é só juntar as peças: 3 × 10 + 5 = <span class="ko ko-tap">삼십오</span> (35). No nativo, a dezena tem nome próprio + a unidade: <span class="ko ko-tap">서른다섯</span> (35).</p></div>
  <div class="panel"><h3>Números grandes (só sino-coreano)</h3><div class="tbl"><table><tr><td>100</td><td class="ko">백</td></tr><tr><td>1.000</td><td class="ko">천</td></tr><tr><td>10.000</td><td class="ko">만</td></tr><tr><td>100.000</td><td class="ko">십만</td></tr><tr><td>1.000.000</td><td class="ko">백만</td></tr></table></div>
  <p>⚠️ O coreano conta de <b>10 mil em 10 mil</b> (<span class="ko ko-tap">만</span>). Por isso 100 mil é "dez 만" = <span class="ko ko-tap">십만</span>. E não se fala "um" antes de 십, 백, 천 e 만: 100 é só <span class="ko ko-tap">백</span>.</p></div>
  <div class="panel"><h3>O número encurta antes da palavra de contar</h3><p>No nativo, quando vem uma palavra depois (살, 명, 개, 시), alguns números ficam menores:</p>
  <div class="tbl"><table><tr><td class="ko">하나 → 한</td><td class="ko">한 살</td><td>1 ano</td></tr><tr><td class="ko">둘 → 두</td><td class="ko">두 명</td><td>2 pessoas</td></tr><tr><td class="ko">셋 → 세</td><td class="ko">세 개</td><td>3 coisas</td></tr><tr><td class="ko">넷 → 네</td><td class="ko">네 시</td><td>4 horas</td></tr><tr><td class="ko">스물 → 스무</td><td class="ko">스무 살</td><td>20 anos</td></tr></table></div></div>
  <div class="panel"><h3>No dia a dia</h3><div class="tbl"><table><tr><th>Situação</th><th>Exemplo</th><th>Qual usa</th></tr>
  <tr><td>Hora 3:20</td><td class="ko">세 시 이십 분</td><td style="font-size:13px">hora nativa, minuto sino</td></tr>
  <tr><td>Idade 25</td><td class="ko">스물다섯 살</td><td style="font-size:13px">nativo + 살</td></tr>
  <tr><td>₩ 15.000</td><td class="ko">만 오천 원</td><td style="font-size:13px">sino + 원</td></tr>
  <tr><td>15/11</td><td class="ko">십일월 십오일</td><td style="font-size:13px">sino: mês + dia</td></tr>
  <tr><td>4 pessoas</td><td class="ko">네 명</td><td style="font-size:13px">nativo + 명</td></tr>
  <tr><td>5 coisas</td><td class="ko">다섯 개</td><td style="font-size:13px">nativo + 개</td></tr>
  <tr><td>2 copos</td><td class="ko">두 잔</td><td style="font-size:13px">nativo + 잔</td></tr>
  <tr><td>3º andar</td><td class="ko">삼 층</td><td style="font-size:13px">sino + 층</td></tr></table></div>
  <p class="hint">Meses: 1월 일월 … 6월 <span class="ko ko-tap">유월</span> e 10월 <span class="ko ko-tap">시월</span> são diferentes (o som fica mais fácil de falar).</p></div>`}
 else if(T==='conversor'){body=`<div class="panel"><h3>Digite um número</h3><input id="nIn" type="number" inputmode="numeric" min="0" max="99999999" value="${NUM.n||25}" style="width:100%;font-size:22px;padding:12px;border-radius:12px;border:1.5px solid var(--line);background:var(--surface);color:var(--ink)"><div id="nOut" style="margin-top:12px"></div></div>`}
 else if(T==='dialogos'){if(NDS.i===null){body=`<div class="panel"><h3>Diálogos com números</h3><p class="hint">Leia, ouça e depois responda às perguntas sobre os números da conversa.</p><div class="path">${NDL.map((d,i)=>`<button class="step" data-nd="${i}"><span class="ic c-yel" style="font-family:var(--ui)">${d.e}</span><span class="tx"><strong>${d.t}</strong><span>${(st.num.dl||{})[i]?'✅ feito':d.q.length+' perguntas'}</span></span></button>`).join('')}</div></div>`}
  else{const d=NDL[NDS.i],q=d.q[NDS.qi];body=`<div class="panel"><h3>${d.e} ${d.t}</h3><div style="display:flex;flex-direction:column;gap:8px">${d.l.map(x=>`<div class="bub ${x[0]==='me'?'me':''}"><span class="who">${x[0]==='me'?'Você':x[0]}</span><span class="k">${esc(x[1])}</span><span class="tr">${esc(x[2])}</span></div>`).join('')}</div></div>
  ${q?`<div class="panel"><p class="hint">Pergunta ${NDS.qi+1} de ${d.q.length}</p><h3 style="font-family:var(--ui)">${q[0]}</h3><div class="opts">${(NDS.opts||(NDS.opts=[q[1]].concat(q[2]).sort(()=>Math.random()-.5))).map(o=>`<button class="opt" data-dq="${esc(o)}">${esc(o)}</button>`).join('')}</div><p id="dqfb" class="hint"></p>${NDS.pick!==null?`<button class="btn main wide" id="dqNext">${NDS.qi+1<d.q.length?'Próxima pergunta':'Concluir'}</button>`:''}</div>`:`<div class="panel"><h3>✅ Diálogo concluído!</h3><button class="btn main wide" id="ndBack">Ver outros diálogos</button></div>`}`}}
 else if(NUM.q&&NUM.q.build){const q=NUM.q;body=`<div class="panel">${numChips()}<h3 style="font-family:var(--ui)">${q.p}</h3><div class="opt ko" style="min-height:52px;font-size:20px;cursor:default">${q.sel.map(i=>`<span class="pick" data-un="${i}" style="margin:2px">${esc(q.bank[i].x)}</span>`).join(' ')||'<span class="hint">toque nas peças abaixo</span>'}</div><div class="chips" style="margin-top:10px">${q.bank.map((b,i)=>q.sel.includes(i)?'':`<button class="pick" data-bk="${i}" style="font-size:18px;font-family:var(--ko)">${esc(b.x)}</button>`).join('')}</div><p id="nfb" class="hint"></p>${NUM.ans?`<button class="btn main wide" id="nNext">Próxima</button>`:`<button class="btn main wide" id="nChkB">Verificar</button>`}</div>`}
 else{const q=NUM.q||(NUM.q=numQ());if(q.build){viewNum();return}body=`<div class="panel">${numChips()}<h3 style="font-family:var(--ui)">${q.p}</h3>${q.listen?`<div class="row" style="margin:6px 0">${snd(q.listen)} <span class="hint">toque para ouvir</span></div>`:''}
  <div class="opts">${q.opts.map(o=>`<button class="opt ${q.listen?'':'ko'}" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div><p id="nfb" class="hint"></p>${NUM.ans?`<button class="btn main wide" id="nNext">Próxima</button>`:''}</div>`}
 app.innerHTML=`<div class="screen"><div><h1>Números</h1><p class="hint">Sino-coreano e nativo: como contar e quando usar cada um.</p></div>${tabs}${body}</div>`;
 app.querySelectorAll('[data-nt]').forEach(b=>b.onclick=()=>{NUM.tab=b.dataset.nt;NUM.ans=false;NUM.q=null;viewNum()});
 if(T==='conversor'){const upd=()=>{const n=Math.max(0,Math.min(99999999,Math.floor(Number($('#nIn').value)||0)));NUM.n=n;const s=sino(n),nv=native(n),nc=native(n,true);
   $('#nOut').innerHTML=`<div class="tbl"><table><tr><td>Sino-coreano</td><td class="ko">${s} ${snd(s)}</td></tr>${nv?`<tr><td>Nativo</td><td class="ko">${nv} ${snd(nv)}</td></tr>`:'<tr><td>Nativo</td><td class="hint" style="font-size:13px">só existe de 1 a 99</td></tr>'}</table></div>
   <h3 style="margin-top:12px">Usando no dia a dia</h3><div class="tbl"><table>
   <tr><td>Preço</td><td class="ko">${s} 원 ${snd(s+' 원')}</td></tr>
   ${nv?`<tr><td>Idade</td><td class="ko">${nc} 살 ${snd(nc+' 살')}</td></tr><tr><td>Pessoas</td><td class="ko">${nc} 명 ${snd(nc+' 명')}</td></tr><tr><td>Coisas</td><td class="ko">${nc} 개 ${snd(nc+' 개')}</td></tr>`:''}
   ${n>=1&&n<=12?`<tr><td>Hora</td><td class="ko">${nc} 시 ${snd(nc+' 시')}</td></tr><tr><td>Mês</td><td class="ko">${MONTH(n)} ${snd(MONTH(n))}</td></tr>`:''}
   ${n<60?`<tr><td>Minutos</td><td class="ko">${s} 분 ${snd(s+' 분')}</td></tr>`:''}</table></div>`};$('#nIn').oninput=upd;upd()}
 if(T==='dialogos'){app.querySelectorAll('[data-nd]').forEach(b=>b.onclick=()=>{NDS.i=+b.dataset.nd;NDS.qi=0;NDS.pick=null;NDS.opts=null;viewNum()});const nb=$('#ndBack');if(nb)nb.onclick=()=>{NDS.i=null;viewNum()};
  if(NDS.i!==null){const d=NDL[NDS.i],q=d.q[NDS.qi];if(q&&NDS.pick!==null){app.querySelectorAll('[data-dq]').forEach(b=>{if(b.dataset.dq===q[1])b.classList.add('right');else if(b.dataset.dq===NDS.pick)b.classList.add('wrong')});$('#dqfb').innerHTML=NDS.pick===q[1]?'<b>Isso! ✅</b>':'<b>Quase!</b> A certa está em verde. Leia o diálogo de novo e repare no número.'}
   app.querySelectorAll('[data-dq]').forEach(b=>b.onclick=()=>{if(NDS.pick!==null)return;NDS.pick=b.dataset.dq;st.num.tot++;if(NDS.pick===q[1])st.num.ok++;save();viewNum()});
   const dn=$('#dqNext');if(dn)dn.onclick=()=>{NDS.qi++;NDS.pick=null;NDS.opts=null;if(NDS.qi>=d.q.length){st.num.dl=st.num.dl||{};st.num.dl[NDS.i]=1;if(typeof touchDay==='function')touchDay();save()}viewNum()}}}
 if(T==='treino'&&NUM.q&&NUM.q.build){const q=NUM.q;if(NUM.ans){const ok=q.sel.map(i=>q.bank[i].x).join('')===q.r.replace(/\s/g,'');$('#nfb').innerHTML=`<b>${ok?'Isso! ✅':'Quase!'}</b> Resposta: <span class="ko ko-tap">${esc(q.r)}</span><br>${q.w}`}
  else{app.querySelectorAll('[data-bk]').forEach(b=>b.onclick=()=>{q.sel.push(+b.dataset.bk);viewNum()});app.querySelectorAll('[data-un]').forEach(b=>b.onclick=()=>{q.sel=q.sel.filter(i=>i!==+b.dataset.un);viewNum()});
   $('#nChkB').onclick=()=>{if(!q.sel.length)return;NUM.ans=true;const ok=q.sel.map(i=>q.bank[i].x).join('')===q.r.replace(/\s/g,'');numScore(q.ty,ok);sayTap(q.r,null);viewNum()}}
  const nx=$('#nNext');if(nx)nx.onclick=()=>{NUM.q=numQ();NUM.ans=false;viewNum()}}
 else if(T==='treino'){const q=NUM.q;if(NUM.ans){markNum(q,NUM.pick)}
  app.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{if(NUM.ans)return;NUM.ans=true;NUM.pick=b.dataset.o;const ok=NUM.pick===q.r;numScore(q.ty,ok);if(!q.listen)sayTap(q.r,null);viewNum()});
  const nx=$('#nNext');if(nx)nx.onclick=()=>{NUM.q=numQ();NUM.ans=false;viewNum()}}
 bindGo()}
function numScore(ty,ok){st.num.tot++;if(ok)st.num.ok++;st.num.m=st.num.m||{};st.num.m[ty]=ok?(st.num.m[ty]||0)+1:0;if(typeof touchDay==='function')touchDay();save()}
function numChips(){const m=st.num.m||{};const fx=Object.keys(NTY).filter(t=>(m[t]||0)>=3).length;return `<p class="hint" style="margin-bottom:6px">Acertos: ${st.num.ok} de ${st.num.tot} · fixados: ${fx} de ${Object.keys(NTY).length}</p><div class="chips" style="margin-bottom:6px">${Object.entries(NTY).map(([k,n])=>`<span class="pick ${(m[k]||0)>=3?'on':''}" style="padding:4px 9px;font-size:12px;cursor:default">${(m[k]||0)>=3?'✅ ':''}${n}${(m[k]||0)<3&&m[k]?' '+m[k]+'/3':''}</span>`).join('')}</div><p class="hint" style="font-size:12px;margin-bottom:8px">Cada tipo fica ✅ fixado com 3 acertos seguidos. Os que faltam aparecem mais.</p>`}
function markNum(q,pick){app.querySelectorAll('[data-o]').forEach(b=>{const o=b.dataset.o;if(o===q.r)b.classList.add('right');else if(o===pick)b.classList.add('wrong')});const ok=pick===q.r;$('#nfb').innerHTML=`<b>${ok?'Isso! ✅':'Quase! A certa está em verde.'}</b><br>${q.w}`}

/* ================= Escrita à mão ================= */
const WR={set:'cons',i:0,font:'mao',hide:false,sub:0,ws:[],modo:'tudo'};
const PEN=(()=>{try{return Object.assign({tipo:'fina',cor:'ink'},JSON.parse(localStorage.getItem('mc_pen')||'{}'))}catch(e){return{tipo:'fina',cor:'ink'}}})();
const PENS={fina:['✒️ Fina',0.3],caneta:['🖊️ Caneta',0.7],pincel:['🖌️ Pincel',1],grossa:['🖍️ Grossa',1.25]};
const PCORES={ink:'',azul:'#1867c0',verm:'#d62839',verde:'#2f7d00'};
const salvaPen=()=>{try{localStorage.setItem('mc_pen',JSON.stringify(PEN))}catch(e){}};
function wrLines(t,max){max=max||8;const out=[];let cur='';t.split(' ').forEach(w=>{while([...w].length>max){if(cur){out.push(cur);cur=''}out.push([...w].slice(0,max).join(''));w=[...w].slice(max).join('')}const c=cur?cur+' '+w:w;if([...c].length<=max)cur=c;else{out.push(cur);cur=w}});if(cur)out.push(cur);return out}
const wrReset=()=>{WR.sub=0;WR.ws=[]};
const WRSETS={cons:['Consoantes','ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎㄲㄸㅃㅆㅉ'.split('')],vog:['Vogais','ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣㅐㅔㅒㅖㅘㅙㅚㅝㅞㅟㅢ'.split('')]};
const hc=x=>[...x].filter(c=>/[가-힣]/.test(c)).length;
function wrInit(){if(WRSETS.sil)return;const uq=a=>[...new Set(a.map(x=>String(x).trim()).filter(Boolean))];
 const Ls=[0,2,3,5,6,7,9,11,12,14,15,16,17,18],Vs=[0,4,8,13,18,20],gen=[];Ls.forEach(l=>Vs.forEach(v=>gen.push(String.fromCharCode(0xAC00+(l*21+v)*28))));
 WRSETS.sil=['Sílabas',uq(gen.concat('각 간 갈 감 갑 강 국 눈 달 말 문 물 밥 발 별 산 손 술 집 책 꽃 닭 값 앉 읽 많 없 있 했 좋 봄 밤 빵 꿈 떡 쌀 짝 힘 왕 원 월 괜 왜 쉬 의'.split(' ')))];
 const base='한국어 사랑 친구 엄마 아빠 언니 오빠 동생 커피 우유 김치 사과 바다 하늘 가방 시계 나무 의자 노래 시간 학교 회사 생일 우산 선물 음식 영화 사진 여행 날씨 마음 행복 눈물 이름 전화 내일 오늘 어제 아침 저녁 주말 공부 운동 병원 약국 시장 은행 지하철 버스 택시 공항 호텔 식당 카페 데이'.split(' ');
 const fromW=(typeof W!=='undefined'?W:[]).map(w=>w.k).filter(k=>!/\s/.test(k)&&hc(k)>=2&&hc(k)<=4&&hc(k)===[...k].length);
 WRSETS.pal=['Palavras',uq(base.concat(fromW)).slice(0,220)];
 const fixed='안녕하세요 / 감사합니다 / 만나서 반가워요 / 잘 지냈어요? / 사랑해요 / 괜찮아요 / 보고 싶어요 / 배고파요 / 맛있어요 / 잘 자요 / 미안해요 / 생일 축하해요 / 화이팅! / 저는 데이예요 / 한국어를 공부해요 / 커피 한 잔 주세요 / 이거 얼마예요? / 화장실이 어디예요? / 다시 말해 주세요 / 천천히 말해 주세요'.split(' / ');
 const fromS=(typeof S!=='undefined'?S:[]).map(x=>x.a&&x.a[0]).filter(x=>x&&hc(x)<=12);
 const fromD=(typeof DRX!=='undefined'?DRX:[]).map(x=>x[0]).filter(x=>x&&hc(x)>=2&&hc(x)<=10);
 WRSETS.fra=['Frases',uq(fixed.concat(fromS,fromD))];
 const lines=(typeof DL!=='undefined'?DL:[]).flatMap(d=>d.l.map(l=>l[1])).filter(x=>hc(x)>=4&&hc(x)<=14);
 WRSETS.dia=['Diálogos',uq(lines)];
 const ti=[],tc=[];WRTEM.forEach(([g,l])=>l.forEach(([k,m],i)=>{ti.push(k);tc.push({g,k:i,n:l.length});WRM[k]=WRM[k]||m}));WRSETS.tem=['Temas',ti,tc];
 const ci=[],cc=[];WRCAR.forEach(([g,l],c)=>l.forEach(([k,m],i)=>{ci.push(k);cc.push({c,k:i});WRM[k]=WRM[k]||m}));WRSETS.car=['Cartas ✉️',ci,cc];
 WRSETS.tre=['Ditado',uq(WRSETS.sil[1].slice(84).concat(WRSETS.pal[1].slice(0,120),ti,WRSETS.fra[1].slice(0,40)))];
 const o={};['cons','vog','sil','pal','tem','fra','car','dia','tre'].forEach(k=>o[k]=WRSETS[k]);Object.keys(WRSETS).forEach(k=>delete WRSETS[k]);Object.assign(WRSETS,o)}
const WRTEM=[
 ['사랑 · amor',[['사랑','amor'],['사랑하다','amar'],['사랑해요','eu te amo (educado)'],['사랑해','eu te amo (íntimo)'],['너를 사랑해','eu amo você'],['나도 사랑해','eu também te amo'],['정말 많이 사랑해','te amo muito mesmo']]],
 ['보고 싶다 · saudade',[['보다','ver'],['보고 싶다','sentir saudade, querer ver'],['보고 싶어요','estou com saudade'],['보고 싶었어','senti saudade'],['빨리 보고 싶어','quero te ver logo']]],
 ['고맙다 · agradecer',[['감사','gratidão'],['감사하다','agradecer'],['감사합니다','obrigada (formal)'],['고마워요','obrigada (educado)'],['고마워','obrigada (íntimo)'],['정말 고마워','muito obrigada mesmo']]],
 ['미안하다 · desculpa',[['미안하다','sentir muito'],['미안해요','desculpa (educado)'],['미안해','desculpa (íntimo)'],['정말 미안해','desculpa mesmo'],['늦어서 미안해','desculpa pelo atraso']]],
 ['행복 · felicidade',[['행복','felicidade'],['행복하다','ser feliz'],['행복해요','estou feliz'],['너무 행복해','estou muito feliz'],['행복하세요','seja feliz']]],
 ['먹다 · comer',[['밥','arroz, comida'],['먹다','comer'],['먹어요','eu como'],['밥 먹었어?','já comeu?'],['같이 밥 먹자','vamos comer juntos']]],
 ['가다 · ir',[['가다','ir'],['가요','eu vou'],['집에 가요','vou para casa'],['같이 가자','vamos juntos'],['잘 가','tchau, vai bem']]],
 ['좋아하다 · gostar',[['좋다','ser bom'],['좋아요','está bom, gosto'],['좋아하다','gostar de'],['너를 좋아해','eu gosto de você'],['커피를 좋아해요','eu gosto de café']]],
 ['친구 · amigo',[['친구','amigo(a)'],['내 친구','meu amigo'],['우리는 친구예요','nós somos amigos'],['제일 친한 친구','melhor amigo(a)'],['친구를 만나요','vou encontrar um amigo']]],
 ['생일 · aniversário',[['생일','aniversário'],['축하하다','parabenizar'],['생일 축하해요','feliz aniversário (educado)'],['생일 축하해','feliz aniversário (íntimo)'],['생일 축하합니다','feliz aniversário (formal)']]],
];
const WRCAR=[
 ['💌 Para a mamãe',[['엄마에게','Para a mamãe'],['엄마, 안녕하세요.','Mãe, oi.'],['요즘 잘 지내세요?','A senhora está bem ultimamente?'],['저는 한국어를 열심히 공부하고 있어요.','Estou estudando coreano com dedicação.'],['엄마가 정말 보고 싶어요.','Sinto muita saudade da senhora.'],['항상 건강하세요.','Tenha sempre saúde.'],['사랑해요, 엄마.','Te amo, mãe.'],['딸 데이가','Da sua filha, Day']]],
 ['👭 Para uma amiga',[['보고 싶은 친구에게','Para a amiga de quem sinto saudade'],['안녕! 잘 지냈어?','Oi! Você estava bem?'],['나는 요즘 너무 바빴어.','Ultimamente eu estava muito ocupada.'],['다음 주에 같이 밥 먹자.','Vamos comer juntas semana que vem.'],['맛있는 거 내가 살게.','Eu pago algo gostoso.'],['연락 기다릴게!','Vou esperar seu contato!'],['데이가','Da Day']]],
 ['❤️ Carta de amor',[['사랑하는 당신에게','Para você, que eu amo'],['처음 만난 날을 기억해요.','Lembro do dia em que nos conhecemos.'],['그날부터 내 마음은 당신 거예요.','Desde aquele dia meu coração é seu.'],['당신 덕분에 매일 행복해요.','Graças a você sou feliz todos os dias.'],['앞으로도 내 옆에 있어 주세요.','Fique ao meu lado daqui pra frente também.'],['정말 많이 사랑해요.','Te amo muito mesmo.']]],
 ['🙏 Para o professor',[['선생님께','Para o professor'],['선생님, 안녕하세요.','Professor, olá.'],['그동안 정말 감사했습니다.','Muito obrigada por todo esse tempo.'],['선생님 덕분에 한국어 실력이 좋아졌어요.','Graças ao senhor, meu coreano melhorou.'],['앞으로도 열심히 공부하겠습니다.','Vou continuar estudando com dedicação.'],['항상 건강하세요.','Tenha sempre saúde.'],['데이 올림','Respeitosamente, Day']]],
 ['🎂 Cartão de aniversário',[['생일 축하해!','Feliz aniversário!'],['태어나 줘서 고마워.','Obrigada por ter nascido.'],['올해도 행복한 일만 가득하길 바라.','Que este ano seja cheio só de coisas felizes.'],['항상 응원할게.','Sempre vou torcer por você.'],['사랑해!','Te amo!']]],
];
const WRM={};
function wrLetter(c,k){const L=WRCAR[c];return `<div class="panel" style="margin-top:10px;padding:10px 12px;background:var(--surface)"><b>${L[0]}</b> <span class="hint">· frase ${k+1} de ${L[1].length}</span><div style="margin-top:6px;display:flex;flex-direction:column;gap:4px">${L[1].map((x,i)=>`<div style="${i===k?'background:var(--blue-bg);border-radius:8px;padding:2px 6px;':'padding:2px 6px;'}"><span class="ko" style="font-size:${i===k?18:15}px">${esc(x[0])}</span> <span class="hint" style="font-size:12px">${esc(x[1])}</span></div>`).join('')}</div></div>`}
const wrFixed=x=>((st.wrm||{})[x]||0)>=2;
const WRTIP={'ㄱ':'1 traço: da esquerda para a direita e desce.','ㄴ':'1 traço: desce e vai para a direita.','ㄷ':'2 traços: primeiro o de cima, depois o ㄴ.','ㄹ':'3 traços, de cima para baixo. À mão costuma ficar mais arredondado.','ㅁ':'3 traços: o lado esquerdo, depois o ㄱ de cima e da direita, por último a base.','ㅂ':'4 traços: as duas pernas, depois o meio e a base.','ㅅ':'2 traços: a perna da esquerda, depois a da direita saindo do meio.','ㅇ':'1 traço: comece no topo e gire para a esquerda. Algumas fontes mostram um biquinho em cima, mas à mão não se faz.','ㅈ':'À mão parece um "ス" ou um "7" com perninha: 2 traços.','ㅊ':'Igual ao ㅈ com um tracinho em cima, que pode virar um pontinho.','ㅋ':'Igual ao ㄱ com um traço no meio: 2 traços.','ㅌ':'3 traços: o de cima, o do meio, depois o ㄴ.','ㅍ':'4 traços: o de cima, as duas perninhas, a base.','ㅎ':'Tracinho em cima (às vezes um ponto), traço deitado, bolinha: 3 traços.','ㄲ':'Dois ㄱ lado a lado, o primeiro mais fininho.','ㄸ':'Dois ㄷ lado a lado.','ㅃ':'Dois ㅂ lado a lado.','ㅆ':'Dois ㅅ lado a lado.','ㅉ':'Dois ㅈ lado a lado.','ㅏ':'2 traços: o em pé, depois o tracinho para a direita.','ㅑ':'3 traços: o em pé, depois os dois tracinhos para a direita.','ㅓ':'2 traços: primeiro o tracinho da esquerda, depois o em pé.','ㅕ':'3 traços: os dois tracinhos da esquerda, depois o em pé.','ㅗ':'2 traços: o tracinho para cima, depois o deitado embaixo.','ㅛ':'3 traços: os dois tracinhos para cima, depois o deitado.','ㅜ':'2 traços: o deitado, depois o tracinho para baixo.','ㅠ':'3 traços: o deitado, depois os dois tracinhos para baixo.','ㅡ':'1 traço: da esquerda para a direita.','ㅣ':'1 traço: de cima para baixo.','ㅐ':'3 traços: é um ㅏ com um ㅣ do lado.','ㅔ':'3 traços: é um ㅓ com um ㅣ do lado.','ㅒ':'4 traços: um ㅑ com um ㅣ do lado.','ㅖ':'4 traços: um ㅕ com um ㅣ do lado.','ㅘ':'É ㅗ + ㅏ: escreva o ㅗ e depois o ㅏ.','ㅙ':'É ㅗ + ㅐ.','ㅚ':'É ㅗ + ㅣ.','ㅝ':'É ㅜ + ㅓ.','ㅞ':'É ㅜ + ㅔ.','ㅟ':'É ㅜ + ㅣ.','ㅢ':'É ㅡ + ㅣ.'};
const WRRULE='Regras gerais: de cima para baixo e da esquerda para a direita. O traço deitado vem antes do traço em pé que cruza com ele.';
function wrItem(){wrInit();const L=WRSETS[WR.set][1];if(WR.set==='tre'){if(!WR.cur){const op=L.filter(x=>!wrFixed(x)&&x!==WR.last);const pool=op.length?op:L;WR.cur=pool[Math.floor(Math.random()*pool.length)];WR.rev=false;wrReset()}return WR.cur}WR.i=(WR.i+L.length)%L.length;return L[WR.i]}
function wrFont(){return WR.font==='mao'?'"Nanum Pen Script"':WR.font==='cur'?'"Nanum Brush Script"':'"Noto Sans KR",sans-serif'}
function viewWr(){st.wr=st.wr||{};st.wrm=st.wrm||{};const it=wrItem(),L=WRSETS[WR.set][1],done=L.filter(x=>(st.wr[x]||0)>=3).length;const DT=WR.set==='tre',fx=L.filter(wrFixed).length;const chars=[...it],hidx=chars.map((c,i)=>/[가-힣ㄱ-ㅣ]/.test(c)?i:-1).filter(i=>i>=0),syl=hidx.map(i=>chars[i]),multi=syl.length>1;if(WR.sub>=syl.length)wrReset();const full=multi&&WR.modo==='tudo';const WL=full?wrLines(it,chars.length>24?9:7):null;const WC=full?Math.max(3,...WL.map(l=>[...l].length)):1;const g=full?it:(multi?syl[WR.sub]:it);const shown=k=>!DT||WR.ws[k]!==undefined;const hid=DT&&WR.ws[(multi&&!full)?WR.sub:0]===undefined;const allDone=syl.every((c,k)=>WR.ws[k]!==undefined);
 const head=()=>chars.map((c,i)=>{const k=hidx.indexOf(i);if(k<0)return esc(c);return !shown(k)?'❓':(multi&&!full&&k===WR.sub?`<span style="color:var(--red);text-decoration:underline;text-underline-offset:4px">${esc(c)}</span>`:esc(c))}).join('');const mean=WRM[it]||(typeof ptOf==='function'&&ptOf(it))||'';const wctx=!DT&&WRSETS[WR.set][2]?WRSETS[WR.set][2][WR.i]:null;
 app.innerHTML=`<div class="screen" style="gap:10px">
 <div class="chips" style="gap:6px">${Object.entries(WRSETS).map(([k,v])=>`<button data-ws="${k}" class="pick ${WR.set===k?'on':''}" style="font-size:13px;padding:6px 11px">${v[0]}${k==='tre'?' 🎧':''}</button>`).join('')}</div>
 <div class="panel" id="wPanel" style="padding:12px 14px"><div class="row" style="align-items:center;gap:10px;flex-wrap:wrap"><span class="ko" id="wKo" style="font-size:${chars.length>8?22:28}px">${head()}</span>${snd(it)}<span id="wHand" style="font-family:${WR.font==='cur'?"'Nanum Brush Script'":"'Nanum Pen Script'"},cursive;font-size:${chars.length>6?32:46}px;line-height:1;padding:0 4px;border-left:2px solid var(--line);padding-left:12px">${DT&&!allDone?'':esc(it)}</span></div>
 <div class="hint" style="font-size:13px;margin:2px 0 8px">${DT?`🎧 Ouça (toque no 🎤), veja o significado e escreva de memória, ${full?'tudo junto no quadro.':'uma sílaba por vez.'}${mean?' <b>'+esc(mean)+'</b>':''}<br>Fixadas: ${fx} de ${L.length} · cada uma fixa com 2 vezes ⭐⭐⭐${(st.wrm[it]||0)===1?' · esta já tem 1/2':''}`:`${wctx&&wctx.g?'🧩 <b>'+wctx.g+'</b> · '+(wctx.k+1)+' de '+wctx.n+'<br>':''}✍️ à direita: letra à mão · ${mean?esc(mean)+' · ':''}${WR.i+1} de ${L.length} · ⭐⭐⭐ em ${done}`}</div>
 ${multi?`<div class="seg" style="margin-bottom:8px"><button data-wm="tudo" class="${full?'on':''}">📝 Tudo junto</button><button data-wm="sil" class="${full?'':'on'}">🔠 Sílaba por sílaba</button></div>`+(full?`<div style="text-align:center;font-size:14px;margin-bottom:6px"><b>Escreva a ${syl.length>3?'frase inteira':'palavra inteira'}</b> no quadro, como no caderno${WL.length>1?' (em '+WL.length+' linhas)':''}</div>`:`<div style="text-align:center;font-size:14px;margin-bottom:6px"><b>Sílaba ${WR.sub+1} de ${syl.length}</b>${hid?'':` · <span class="ko" style="font-size:18px">${esc(g)}</span>`} · escreva só ela no quadro</div>`):''}<div style="position:relative;${full?`width:100%;aspect-ratio:${WC}/${(WL.length*1.15).toFixed(2)};max-height:62vh`:'width:min(100%,38vh,320px);aspect-ratio:1'};margin:0 auto;border:1.5px dashed var(--line);border-radius:16px;background:var(--surface);touch-action:none"><canvas id="wG" style="position:absolute;inset:0;width:100%;height:100%"></canvas><canvas id="wC" style="position:absolute;inset:0;width:100%;height:100%;touch-action:none"></canvas></div>
 <div class="penbar">${Object.entries(PENS).map(([k,v])=>`<button class="pick ${PEN.tipo===k?'on':''}" data-pen="${k}">${v[0]}</button>`).join('')}<span class="pencores">${Object.keys(PCORES).map(k=>`<button class="pcor ${PEN.cor===k?'on':''}" data-pcor="${k}" aria-label="cor" style="background:${PCORES[k]||'var(--ink)'}"></button>`).join('')}</span><button class="pick" id="wUndo" aria-label="Desfazer">↶ Desfazer</button></div>
 <p id="wFb" class="hint" style="text-align:center;min-height:20px;margin:6px 0"></p>
 <div class="row" style="gap:6px;justify-content:center;flex-wrap:nowrap"><button class="btn" id="wPrev" style="padding:10px 14px" aria-label="Anterior">‹</button><button class="btn" id="wClr" style="padding:10px 12px">Limpar</button><button class="btn main" id="wChk" style="padding:10px 14px">Verificar</button><button class="btn" id="wNext" style="padding:10px 14px" aria-label="Próxima">›</button></div>
 <div class="row" style="gap:6px;flex-wrap:wrap;justify-content:center;margin-top:10px"><button class="pick ${WR.font==='mao'?'on':''}" data-wf="mao" style="padding:6px 10px;font-size:13px">✍️ À mão</button><button class="pick ${WR.font==='cur'?'on':''}" data-wf="cur" style="padding:6px 10px;font-size:13px">🖌️ Cursiva</button><button class="pick ${WR.font==='forma'?'on':''}" data-wf="forma" style="padding:6px 10px;font-size:13px">🔤 De forma</button>${DT?'':`<button class="pick ${WR.hide?'on':''}" id="wHide" style="padding:6px 10px;font-size:13px">🙈 De memória</button>`}</div>
 ${wctx&&wctx.c!==undefined?wrLetter(wctx.c,wctx.k):''}${WRTIP[it]&&!hid?`<p style="margin-top:10px;font-size:14px">💡 ${WRTIP[it]}</p>`:''}<p class="hint" style="font-size:12px">${WRRULE}</p></div>
 <div class="panel"><h3>Letra de forma × letra à mão</h3><p class="hint">As letras são as mesmas; só muda o formato. Veja as que mais mudam:</p><div class="tbl"><table><tr><th>De forma</th><th>À mão</th><th>Cursiva</th></tr>${'ㅈ ㅊ ㅎ ㅇ ㅅ ㄹ 자 차 하 사랑 감사합니다'.split(' ').map(x=>`<tr><td style="font-family:'Noto Sans KR',sans-serif;font-size:${x.length>3?18:28}px">${x}</td><td style="font-family:'Nanum Pen Script';font-size:${x.length>3?28:40}px">${x}</td><td style="font-family:'Nanum Brush Script';font-size:${x.length>3?28:40}px">${x}</td></tr>`).join('')}</table></div>
 <p class="hint" style="font-size:13px"><b>인쇄체</b> = letra de forma (celular, livros) · <b>손글씨</b> = letra à mão do dia a dia · <b>흘림체</b> = cursiva, com traços corridos e emendados (o modelo 🖌️ Cursiva mostra esse estilo).</p></div></div>`;
 const G=$('#wG'),C=$('#wC'),dpr=window.devicePixelRatio||1;const sz=()=>{const r=C.getBoundingClientRect();[G,C].forEach(c=>{c.width=r.width*dpr;c.height=r.height*dpr})};sz();
 const W=()=>C.width,H=()=>C.height;const gx=G.getContext('2d'),cx=C.getContext('2d');
 const rowH=()=>full?H()/WL.length:H();const ly=i=>full?(i+0.5)*rowH():H()/2;const putT=(c,fill,stroke)=>{const off=WR.font!=='forma'?fontPx()*0.05:0;(full?WL:[g]).forEach((l,i)=>{if(stroke)c.strokeText(l,W()/2,ly(i)+off);if(fill)c.fillText(l,W()/2,ly(i)+off)})};
 const fontPx=()=>{if(full){const base=WR.font==='mao'?1.0:WR.font==='cur'?1.05:0.86;return Math.floor(Math.min(W()/(WC*0.98)*base,rowH()*0.78))}const n=[...g].length;const base=WR.font==='mao'?0.82:WR.font==='cur'?0.9:0.72;return Math.floor(W()*base/Math.max(1,n*0.92))};
 const drawGuide=(alpha)=>{gx.clearRect(0,0,W(),H());gx.save();gx.strokeStyle='rgba(128,128,128,.25)';gx.setLineDash([6*dpr,6*dpr]);gx.beginPath();if(full){for(let i=1;i<=WL.length;i++){gx.moveTo(0,i*rowH()-rowH()*0.08);gx.lineTo(W(),i*rowH()-rowH()*0.08)}}else{gx.moveTo(W()/2,0);gx.lineTo(W()/2,H());gx.moveTo(0,H()/2);gx.lineTo(W(),H()/2)}gx.stroke();gx.restore();
  if(alpha>0){gx.fillStyle=`rgba(120,120,140,${alpha})`;gx.font=`${fontPx()}px ${wrFont()}`;gx.textAlign='center';gx.textBaseline='middle';putT(gx,true,false)}};
 const fl=document.fonts&&document.fonts.load?document.fonts.load(`80px ${wrFont()}`,g):Promise.resolve();fl.then(()=>drawGuide(WR.hide||hid?0:.28)).catch(()=>drawGuide(WR.hide||hid?0:.28));
 let drawing=false,inked=false;cx.lineCap='round';cx.lineJoin='round';
 const baseW=()=>full?Math.max(4,rowH()/16):Math.max(6,W()/38);
 const strokes=[];let cur=null,penId=null;
 const pt=e=>{const r=C.getBoundingClientRect();return[(e.clientX-r.left)*dpr,(e.clientY-r.top)*dpr,e.pressure&&e.pointerType==='pen'?e.pressure:0.5,e.timeStamp||performance.now()]};
 const corTinta=()=>PCORES[PEN.cor]||(getComputedStyle(document.body).getPropertyValue('--ink').trim()||'#222');
 const larg=(s,p,q)=>{const w=Math.max(1.4*dpr,baseW()*PENS[s.tipo][1]);if(s.tipo==='pincel'){const v=q?Math.hypot(p[0]-q[0],p[1]-q[1])/Math.max(1,p[3]-q[3]):0;const pr=p[2]?0.55+p[2]*0.9:1;return Math.max(1.2*dpr,w*pr*Math.max(0.35,1.25-v*0.35))}if(s.tipo==='fina'||s.tipo==='caneta')return w*(p[2]&&p[2]!==0.5?0.75+p[2]*0.5:1);return w};
 const seg=(s,i)=>{const P=s.pts,p=P[i],q=P[i-1];cx.strokeStyle=s.cor;cx.fillStyle=s.cor;
  if(!q){cx.beginPath();cx.arc(p[0],p[1],larg(s,p)/2,0,7);cx.fill();return}
  const w=larg(s,p,q);s.lw=s.lw==null?w:s.lw*0.6+w*0.4;cx.lineWidth=s.lw;const r=P[i-2];
  cx.beginPath();if(r){const m1=[(r[0]+q[0])/2,(r[1]+q[1])/2],m2=[(q[0]+p[0])/2,(q[1]+p[1])/2];cx.moveTo(m1[0],m1[1]);cx.quadraticCurveTo(q[0],q[1],m2[0],m2[1])}else{cx.moveTo(q[0],q[1]);cx.lineTo((q[0]+p[0])/2,(q[1]+p[1])/2)}cx.stroke()};
 const fim=s=>{const P=s.pts;if(P.length<2)return;const p=P[P.length-1],q=P[P.length-2];cx.strokeStyle=s.cor;cx.lineWidth=s.lw||larg(s,p);cx.beginPath();cx.moveTo((q[0]+p[0])/2,(q[1]+p[1])/2);cx.lineTo(p[0],p[1]);cx.stroke()};
 const redesenha=()=>{cx.clearRect(0,0,W(),H());strokes.forEach(s=>{s.lw=null;s.pts.forEach((_,i)=>seg(s,i));fim(s)})};
 C.onpointerdown=e=>{if(e.pointerType==='pen')WR.temCaneta=true;if(WR.temCaneta&&e.pointerType==='touch')return;if(drawing)return;e.preventDefault();C.setPointerCapture(e.pointerId);penId=e.pointerId;drawing=true;inked=true;cur={tipo:PEN.tipo,cor:corTinta(),pts:[pt(e)],lw:null};strokes.push(cur);seg(cur,0)};
 C.onpointermove=e=>{if(!drawing||e.pointerId!==penId)return;e.preventDefault();const evs=e.getCoalescedEvents?e.getCoalescedEvents():[e];(evs.length?evs:[e]).forEach(ev=>{const p=pt(ev),q=cur.pts[cur.pts.length-1];if(Math.hypot(p[0]-q[0],p[1]-q[1])<0.8*dpr)return;cur.pts.push(p);seg(cur,cur.pts.length-1)})};
 C.onpointerup=C.onpointercancel=e=>{if(e&&e.pointerId!==penId)return;if(drawing&&cur)fim(cur);drawing=false;cur=null};
 /* para conferir, o traço é redesenhado com espessura padrão: caneta fina não perde ponto */
 const quadroNota=()=>{const c=document.createElement('canvas');c.width=W();c.height=H();const g=c.getContext('2d');g.lineCap='round';g.lineJoin='round';g.strokeStyle='#000';g.lineWidth=baseW();strokes.forEach(s=>{g.beginPath();s.pts.forEach((p,i)=>{if(!i){g.moveTo(p[0],p[1]);g.lineTo(p[0]+.1,p[1]+.1)}else g.lineTo(p[0],p[1])});g.stroke()});return c};
 app.querySelectorAll('[data-pen]').forEach(b=>b.onclick=()=>{PEN.tipo=b.dataset.pen;salvaPen();app.querySelectorAll('[data-pen]').forEach(x=>x.classList.toggle('on',x===b))});
 app.querySelectorAll('[data-pcor]').forEach(b=>b.onclick=()=>{PEN.cor=b.dataset.pcor;salvaPen();app.querySelectorAll('[data-pcor]').forEach(x=>x.classList.toggle('on',x===b))});
 $('#wUndo').onclick=()=>{strokes.pop();redesenha();inked=strokes.length>0;$('#wFb').textContent=''};
 const score=()=>{const w=W(),h=H(),off=document.createElement('canvas');off.width=w;off.height=h;const o=off.getContext('2d');
  o.font=`${fontPx()}px ${wrFont()}`;o.textAlign='center';o.textBaseline='middle';o.fillStyle='#000';putT(o,true,false);const gd=o.getImageData(0,0,w,h).data;
  /* não importa onde nem de que tamanho a pessoa escreveu: o desenho é encaixado em cima do modelo antes de comparar */
  const SC=quadroNota(),ud0=SC.getContext('2d').getImageData(0,0,w,h).data;const un=document.createElement('canvas');un.width=w;un.height=h;const ux=un.getContext('2d');
  const bands=full?WL.length:1,bh=h/bands,caixa=(d,y0,y1)=>{let x0=w,x1=-1,ya=h,yb=-1;for(let y=Math.floor(y0);y<Math.min(h,y1);y+=2)for(let x=0;x<w;x+=2){if(d[(y*w+x)*4+3]>100){if(x<x0)x0=x;if(x>x1)x1=x;if(y<ya)ya=y;if(y>yb)yb=y}}return x1<0?null:{x:x0,y:ya,w:Math.max(2,x1-x0),h:Math.max(2,yb-ya)}};
  for(let k=0;k<bands;k++){const y0=full?k*bh:0,y1=full?(k+1)*bh:h;const gb=caixa(gd,y0,y1),ub=caixa(ud0,y0,y1);if(!gb||!ub)continue;
   let sx=gb.w/ub.w,sy=gb.h/ub.h;const r=sx/sy;if(r>1.8||r<1/1.8){const m=Math.sqrt(sx*sy);sx=Math.min(sx,m*1.8);sy=Math.min(sy,m*1.8)}
   const dw=ub.w*sx,dh=ub.h*sy,dx=gb.x+gb.w/2-dw/2,dy=gb.y+gb.h/2-dh/2;ux.drawImage(SC,ub.x,ub.y,ub.w,ub.h,dx,dy,dw,dh)}
  const lw=full?Math.max(10,rowH()/7):Math.max(14,w/12);
  o.clearRect(0,0,w,h);o.lineWidth=lw;o.strokeStyle='#000';putT(o,true,true);const gdil=o.getImageData(0,0,w,h).data;
  const ud=ux.getImageData(0,0,w,h).data;
  o.clearRect(0,0,w,h);o.filter=`blur(${full?Math.max(5,rowH()/18):Math.max(7,w/28)}px)`;o.drawImage(un,0,0);o.filter='none';const udil=o.getImageData(0,0,w,h).data;
  let gt=0,gc=0,u=0,uin=0;for(let i=3;i<gd.length;i+=16){if(gd[i]>100){gt++;if(udil[i]>12)gc++}if(ud[i]>100){u++;if(gdil[i]>12)uin++}}
  const cov=gt?gc/gt:0,prec=u?uin/u:0;return Math.round(Math.min(cov,prec)*100)};
 $('#wClr').onclick=()=>{cx.clearRect(0,0,W(),H());strokes.length=0;inked=false;$('#wFb').textContent='';drawGuide(WR.hide||hid?0:.28)};
 $('#wChk').onclick=()=>{if(!inked){$('#wFb').textContent='Escreva primeiro com o dedo no quadro.';return}const sc=score();window.__wrSc=sc;const stars=sc>=72?3:sc>=52?2:1;if(full)syl.forEach((c,k)=>WR.ws[k]=stars);else WR.ws[multi?WR.sub:0]=stars;
  const done=syl.every((c,k)=>WR.ws[k]!==undefined);let msg=`<b>${'⭐'.repeat(stars)}</b> ${stars===3?'Ficou ótimo!':stars===2?'Quase! Confira se não sobrou nem faltou nenhum tracinho.':'Boa tentativa! Olhe o modelo e confira se não faltou nenhum tracinho.'}`;
  if(multi&&!full&&!done)msg+=' Toque em › para a próxima sílaba.';
  if(done){const ws=Math.min(...syl.map((c,k)=>WR.ws[k]));st.wr[it]=Math.max(st.wr[it]||0,ws);if(DT&&!WR.rev){st.wrm[it]=ws===3?(st.wrm[it]||0)+1:0;WR.rev=true}
   $('#wHand').textContent=it;if(multi&&!full)msg+=`<br>Palavra completa: <b>${'⭐'.repeat(ws)}</b>`;if(DT)msg+=wrFixed(it)?' ✅ Fixada!':' Toque em › para a próxima.';if(typeof touchDay==='function')touchDay();save()}
  $('#wKo').innerHTML=head();drawGuide(.42);$('#wFb').innerHTML=msg;sayTap(multi&&!full?g:it,null)};
 $('#wNext').onclick=()=>{if(multi&&!full&&WR.sub<syl.length-1){WR.sub++;viewWr();return}wrReset();if(DT){WR.last=WR.cur;WR.cur=null}else WR.i++;viewWr();if(DT)sayTap(WR.cur,null)};
 $('#wPrev').onclick=()=>{if(multi&&!full&&WR.sub>0){WR.sub--;viewWr();return}wrReset();if(DT){WR.last=WR.cur;WR.cur=null}else WR.i--;viewWr()};
 const wh=$('#wHide');if(wh)wh.onclick=()=>{WR.hide=!WR.hide;viewWr()};
 app.querySelectorAll('[data-wf]').forEach(b=>b.onclick=()=>{WR.font=b.dataset.wf;viewWr()});app.querySelectorAll('[data-wm]').forEach(b=>b.onclick=()=>{WR.modo=b.dataset.wm;wrReset();viewWr()});
 app.querySelectorAll('[data-ws]').forEach(b=>b.onclick=()=>{WR.set=b.dataset.ws;WR.i=0;WR.cur=null;wrReset();viewWr();if(WR.set==='tre')sayTap(WR.cur,null)})}


/* ================= Frases de dorama ================= */
const FRCAT={reage:['😲','Reações'],pergunta:['❓','Perguntas'],responde:['💬','Respostas'],liga:['🔗','Palavras de ligação'],pede:['🙏','Pedidos e ordens'],ama:['💕','Romance e carinho'],briga:['😤','Briga e raiva'],consola:['🫂','Apoio e tristeza'],dia:['🍚','Dia a dia'],chama:['👥','Como chamar as pessoas']};
const FR=[
/* [categoria, coreano, como se fala, significado, quando usar, tom, exemplo, tradução do exemplo] */
['reage','대박','debak','incrível! / que demais!','Quando algo é muito bom ou chocante.','íntimo','대박! 진짜 합격했어?','Que demais! Você passou mesmo?'],
['reage','헐','hól','caramba! / oi?!','Choque, surpresa e às vezes indignação.','íntimo','헐, 그게 말이 돼?','Caramba, isso faz sentido?'],
['reage','진짜?','jinjja?','sério?','Para confirmar algo em que você não acredita.','íntimo','진짜? 거짓말 아니지?','Sério? Não é mentira, né?'],
['reage','정말요?','jóngmalio?','é mesmo? (educado)','Igual a 진짜, com quem você trata com respeito.','educado','정말요? 축하드려요!','É mesmo? Parabéns!'],
['reage','설마','sólma','não pode ser! / será que…?','Quando desconfia de algo ruim ou improvável.','íntimo','설마 그 사람이 범인이야?','Não pode ser… ele é o culpado?'],
['reage','말도 안 돼','maldo an dwe','não acredito! / isso é absurdo','Algo impossível ou injusto.','íntimo','말도 안 돼! 어떻게 그럴 수 있어?','Não acredito! Como pode ser?'],
['reage','어머','ómó','ai! / nossa!','Surpresa. Muito usado por mulheres.','íntimo','어머, 너무 예쁘다!','Nossa, que lindo!'],
['reage','세상에','sesange','meu Deus do céu!','Espanto grande, bom ou ruim.','íntimo','세상에, 이게 다 뭐야?','Meu Deus, o que é tudo isso?'],
['reage','깜짝이야','kkamjjaguia','que susto!','Quando alguém te assusta.','íntimo','아, 깜짝이야! 언제 왔어?','Ai, que susto! Quando você chegou?'],
['reage','아이고','aigo','ai, nossa (cansaço, dor, pena)','Suspiro de cansaço, dor ou dó. Muito de gente mais velha.','íntimo','아이고, 허리야.','Ai, minhas costas.'],
['reage','헉','hók','ah! (susto rápido)','Quando percebe um erro de repente.','íntimo','헉, 지갑을 놓고 왔어!','Ah! Esqueci a carteira!'],
['reage','어떡해','ótókê','e agora? / ai, o que eu faço?','Desespero ou pena. Tem o mesmo som de 어떻게, mas é uma exclamação, não uma pergunta de "como".','íntimo','어떡해, 기차를 놓쳤어!','E agora? Perdi o trem!'],
['reage','그렇구나','gurókuna','ah, entendi / ah, é assim','Quando você entende uma explicação nova.','íntimo','아, 그렇구나. 몰랐어.','Ah, entendi. Eu não sabia.'],
['reage','그랬구나','gurétkuna','ah, então foi isso','Quando a pessoa conta algo que já aconteceu. Mostra carinho e que você entendeu.','íntimo','그랬구나. 많이 힘들었겠다.','Ah, então foi isso. Deve ter sido difícil.'],
['reage','다행이다','dahengida','que alívio','Quando algo ruim não aconteceu.','íntimo','다행이다. 안 다쳤구나.','Que alívio. Você não se machucou.'],
['pergunta','왜?','ué?','por quê?','A pergunta mais curta e mais ouvida nos doramas.','íntimo','왜? 무슨 일 있어?','Por quê? Aconteceu alguma coisa?'],
['pergunta','왜 그래?','ué gure?','o que você tem?','Quando a pessoa está estranha, triste ou brava.','íntimo','왜 그래? 얼굴이 안 좋아.','O que você tem? Sua cara não está boa.'],
['pergunta','왜 이래?','ué ire?','o que deu em você?','Quando alguém faz algo estranho com você agora.','íntimo','왜 이래? 놔!','O que deu em você? Me solta!'],
['pergunta','뭐?','mwó?','o quê?','Quando não ouviu ou não acreditou.','íntimo','뭐? 다시 말해 봐.','O quê? Fala de novo.'],
['pergunta','뭐야?','mwóia?','o que é isso? / qual é?','Surpresa ou irritação.','íntimo','뭐야? 너 왜 여기 있어?','Qual é? Por que você está aqui?'],
['pergunta','뭐라고?','mwórago?','o que você disse?!','Quando ouviu algo chocante.','íntimo','뭐라고? 결혼한다고?','O que você disse? Vai casar?'],
['pergunta','어떻게?','ótókê?','como? / de que jeito?','Pergunta o jeito de fazer. Mesmo som de 어떡해, mas aqui é "como".','íntimo','어떻게 알았어?','Como você soube?'],
['pergunta','이렇게?','irókê?','assim? / deste jeito?','Mostrando um jeito de fazer: "assim?".','íntimo','이렇게 하면 돼?','Se eu fizer assim, está bom?'],
['pergunta','그렇게','gurókê','desse jeito / tanto assim','O jeito que a outra pessoa falou ou fez.','íntimo','그렇게 좋아?','Você gosta tanto assim?'],
['pergunta','누구야?','nuguia?','quem é?','Ao ver alguém ou receber uma ligação.','íntimo','이 여자 누구야?','Quem é essa mulher?'],
['pergunta','무슨 일이야?','musun iria?','o que aconteceu?','Quando percebe que algo está errado.','íntimo','무슨 일이야? 왜 울어?','O que aconteceu? Por que está chorando?'],
['pergunta','괜찮아?','gwentchana?','você está bem?','Cuidado com alguém. Uma das frases mais doces dos doramas.','íntimo','괜찮아? 다친 데 없어?','Você está bem? Não se machucou?'],
['pergunta','진심이야?','jinximia?','você está falando sério?','Para saber se a pessoa fala de coração.','íntimo','진심이야? 나를 좋아한다고?','É sério? Você gosta de mim?'],
['pergunta','어디 가?','ódi ga?','aonde você vai?','Quando alguém está saindo.','íntimo','이 시간에 어디 가?','Aonde você vai a essa hora?'],
['pergunta','알아?','ara?','você sabe?','Perguntando se a pessoa sabe de algo.','íntimo','내가 얼마나 걱정했는지 알아?','Você sabe o quanto eu me preocupei?'],
['pergunta','그치?','gutchi?','né? / não é?','Para a pessoa concordar com você.','íntimo','이거 맛있지? 그치?','Isso é gostoso, né? Não é?'],
['pergunta','혹시','hokxi','por acaso…','Para perguntar com jeitinho.','educado','혹시 시간 있어요?','Por acaso você tem tempo?'],
['responde','알았어','araçó','tá bom / entendi','Aceitar ou concordar. Muito usado entre amigos e casais.','íntimo','알았어, 내가 할게.','Tá bom, eu faço.'],
['responde','알았어요','araçóio','tá bom / entendi (educado)','Igual a 알았어, com mais educação.','educado','알았어요, 내일 갈게요.','Tá bom, vou amanhã.'],
['responde','알겠습니다','alguetssumnida','entendido (formal)','Para chefe, cliente ou pessoa mais velha.','formal','네, 알겠습니다. 바로 하겠습니다.','Sim, entendido. Vou fazer agora mesmo.'],
['responde','알아','ara','eu sei','Quando você já sabe.','íntimo','알아, 나도 알아.','Eu sei, eu também sei.'],
['responde','알지','alji','claro que sei / sabe, né?','Concordar com certeza, ou "você sabe, né?".','íntimo','알지, 당연히 알지.','Claro que sei, lógico.'],
['responde','몰라','molla','não sei / sei lá','Também usado quando a pessoa está emburrada.','íntimo','몰라, 나도 몰라!','Sei lá, eu também não sei!'],
['responde','모르겠어요','morugueçóio','não sei (educado)','Jeito educado de dizer que não sabe.','educado','잘 모르겠어요.','Não sei bem.'],
['responde','응','ung','é / sim (íntimo)','O "sim" entre amigos.','íntimo','응, 나 지금 가.','Sim, estou indo agora.'],
['responde','네','ne','sim (educado)','O "sim" educado.','educado','네, 맞아요.','Sim, isso mesmo.'],
['responde','아니','ani','não (íntimo)','O "não" entre amigos.','íntimo','아니, 그런 거 아니야.','Não, não é nada disso.'],
['responde','그래','gure','tá / pode ser / é mesmo?','Concordar. Com tom de pergunta vira "é mesmo?".','íntimo','그래, 같이 가자.','Tá, vamos juntos.'],
['responde','맞아','maja','isso! / é verdade','Concordar com o que a pessoa disse.','íntimo','맞아, 네 말이 맞아.','É verdade, você tem razão.'],
['responde','당연하지','dangiónhaji','claro! / lógico!','Concordar com força.','íntimo','당연하지! 내가 누군데.','Claro! Quem você acha que eu sou?'],
['responde','됐어','dwéçó','chega / deixa pra lá','Recusar ajuda ou encerrar a conversa, muitas vezes bravo(a).','íntimo','됐어, 필요 없어.','Deixa pra lá, não preciso.'],
['responde','글쎄','gulsse','sei lá… / hmm','Quando está em dúvida.','íntimo','글쎄, 잘 모르겠어.','Hmm, não sei bem.'],
['responde','좋아','joa','gostei! / beleza','Aceitar uma ideia ou dizer que gosta.','íntimo','좋아, 그렇게 하자.','Beleza, vamos fazer assim.'],
['responde','싫어','xiró','não quero / não gosto','Recusa direta. Muito usado em birra.','íntimo','싫어! 안 갈 거야.','Não quero! Não vou.'],
['responde','괜찮아','gwentchana','tudo bem / não precisa','Dizer que está bem ou recusar com educação.','íntimo','괜찮아, 별거 아니야.','Tudo bem, não é nada.'],
['liga','그럼','gurom','então / claro!','"Então" para fechar uma ideia. Sozinho também quer dizer "claro!".','íntimo','그럼 내일 보자.','Então a gente se vê amanhã.'],
['liga','그러면','gurómión','então / se for assim','A forma completa de 그럼.','íntimo','그러면 내가 갈게.','Então eu vou.'],
['liga','아니면','animión','ou então / senão','Para dar outra opção.','íntimo','커피 마실래? 아니면 차?','Quer café? Ou então chá?'],
['liga','그래서','gureçó','por isso / e aí?','Dizer a consequência ou pedir "e daí?".','íntimo','그래서 어떻게 됐어?','E aí, o que aconteceu?'],
['liga','근데','gunde','mas / aliás','Forma falada de 그런데. Muda de assunto ou faz contraste.','íntimo','근데 너 밥 먹었어?','Aliás, você comeu?'],
['liga','그러니까','gurónikka','por isso / é o que eu digo!','Explicar o motivo, ou concordar: "exatamente!".','íntimo','그러니까 내 말은, 조심하라고.','O que eu quero dizer é: toma cuidado.'],
['liga','그리고','gurigo','e / e também','Juntar ideias.','educado','그리고 이것도 주세요.','E me dá isso também, por favor.'],
['liga','하지만','hajiman','mas / porém','Um "mas" mais firme ou dramático.','educado','하지만 난 포기 안 해.','Mas eu não desisto.'],
['liga','그래도','guredo','mesmo assim','Quando algo continua apesar de tudo.','íntimo','그래도 난 네가 좋아.','Mesmo assim, eu gosto de você.'],
['liga','그냥','gunhyang','só / à toa / por nada','"Só porque sim", sem motivo especial.','íntimo','그냥 보고 싶어서 왔어.','Vim só porque estava com saudade.'],
['liga','아무튼','amutun','enfim / de qualquer forma','Para voltar ao assunto principal.','íntimo','아무튼 고마워.','Enfim, obrigada.'],
['liga','사실','saxil','na verdade','Antes de contar um segredo ou a verdade.','íntimo','사실 나 너 좋아해.','Na verdade, eu gosto de você.'],
['liga','일단','ildan','primeiro / por enquanto','"Primeiro faz isso, depois a gente vê".','íntimo','일단 들어와.','Primeiro, entra.'],
['liga','역시','iókxi','como eu esperava / é por isso que…','Quando algo confirma o que você já pensava.','íntimo','역시 우리 엄마 최고야!','É por isso que minha mãe é a melhor!'],
['liga','벌써','bólssó','já?!','Surpresa com algo que aconteceu cedo.','íntimo','벌써 가? 더 있다가 가.','Já vai? Fica mais um pouco.'],
['liga','아직','ajik','ainda','"Ainda" ou "ainda não".','íntimo','아직 안 끝났어.','Ainda não acabou.'],
['liga','이제','ije','agora / a partir de agora','Uma mudança: "agora sim".','íntimo','이제 괜찮아. 내가 왔잖아.','Agora está tudo bem. Eu cheguei.'],
['liga','진짜로','jinjjaro','de verdade','Para reforçar que é sério.','íntimo','진짜로 미안해.','Desculpa, de verdade.'],
['pede','잠깐만','jamkkanman','espera aí','Pedir para alguém parar ou esperar.','íntimo','잠깐만! 나도 같이 가.','Espera aí! Eu vou junto.'],
['pede','가지 마','gaji ma','não vá','A frase clássica da despedida.','íntimo','가지 마. 내 옆에 있어 줘.','Não vá. Fica do meu lado.'],
['pede','가자','gaja','vamos!','Chamar alguém para ir junto.','íntimo','가자, 늦겠다.','Vamos, vamos nos atrasar.'],
['pede','빨리','ppalli','rápido!','Apressar alguém. "Ppalli ppalli" é bem coreano.','íntimo','빨리 와!','Vem rápido!'],
['pede','하지 마','haji ma','não faz isso / para','Pedir para parar.','íntimo','하지 마, 위험해.','Não faz isso, é perigoso.'],
['pede','제발','jebal','por favor (implorando)','Súplica, com emoção.','íntimo','제발 한 번만 믿어 줘.','Por favor, confia em mim só uma vez.'],
['pede','기다려','guidarió','espera / me espera','Pedir para esperar.','íntimo','기다려, 금방 갈게.','Espera, já vou.'],
['pede','그만해','gumanhe','chega! / para com isso','Quando a pessoa passou do limite.','íntimo','그만해! 이제 듣기 싫어.','Chega! Não quero mais ouvir.'],
['pede','이리 와','iri wa','vem cá','Chamar para perto.','íntimo','이리 와. 안아 줄게.','Vem cá. Vou te abraçar.'],
['pede','따라와','ttarawa','vem comigo / me segue','O mocinho puxando a mocinha.','íntimo','말하지 말고 따라와.','Não fala nada e vem comigo.'],
['pede','조용히 해','joionghi he','fica quieto(a)','Mandar fazer silêncio.','íntimo','쉿, 조용히 해!','Shh, fica quieta!'],
['pede','나가','naga','sai daqui!','Expulsar alguém, cena de briga.','íntimo','나가! 다시는 오지 마.','Sai daqui! Nunca mais volta.'],
['pede','살려 주세요','sallió juseio','socorro! / me salva','Pedido de socorro.','educado','누가 좀 살려 주세요!','Alguém, socorro!'],
['pede','도와주세요','dowajuseio','me ajuda, por favor','Pedir ajuda com educação.','educado','이것 좀 도와주세요.','Me ajuda com isso, por favor.'],
['pede','말해 봐','malhe bwa','fala / me conta','Pedir para a pessoa contar.','íntimo','무슨 일인지 말해 봐.','Me conta o que aconteceu.'],
['pede','봐 봐','bwa bwa','olha! / olha só','Chamar a atenção.','íntimo','봐 봐, 내 말 맞지?','Olha só, eu não disse?'],
['ama','사랑해','saranghe','te amo','A frase do amor.','íntimo','나도 사랑해.','Eu também te amo.'],
['ama','좋아해','joahe','gosto de você','Declaração mais tímida que 사랑해.','íntimo','사실… 너 좋아해.','Na verdade… gosto de você.'],
['ama','보고 싶어','bogo xipó','estou com saudade','Saudade agora.','íntimo','벌써 보고 싶어.','Já estou com saudade.'],
['ama','보고 싶었어','bogo xipóçó','senti sua falta','No reencontro.','íntimo','많이 보고 싶었어.','Senti muito a sua falta.'],
['ama','내 거야','ne góia','você é meu / é meu','Ciúme fofo ou possessivo.','íntimo','이제 너는 내 거야.','Agora você é meu.'],
['ama','내가 있잖아','nega itjana','eu estou aqui com você','Consolar: "você tem a mim".','íntimo','울지 마. 내가 있잖아.','Não chora. Eu estou aqui.'],
['ama','걱정하지 마','gókjónghaji ma','não se preocupe','Acalmar alguém.','íntimo','걱정하지 마. 다 잘될 거야.','Não se preocupe. Vai dar tudo certo.'],
['ama','믿어','midó','confia em mim / eu confio','Pedir ou dar confiança.','íntimo','나 믿어. 꼭 돌아올게.','Confia em mim. Eu volto, com certeza.'],
['ama','고마워','gomawó','obrigado(a) (íntimo)','Agradecer amigo ou namorado.','íntimo','항상 고마워.','Obrigada por tudo, sempre.'],
['ama','미안해','mianhe','desculpa (íntimo)','Pedir desculpa a alguém próximo.','íntimo','미안해, 내가 잘못했어.','Desculpa, eu errei.'],
['ama','잘 자','jal ja','dorme bem','Boa-noite carinhoso.','íntimo','잘 자. 좋은 꿈 꿔.','Dorme bem. Sonha com coisas boas.'],
['ama','너밖에 없어','nóbakke óbsó','só existe você','Declaração forte.','íntimo','나한테는 너밖에 없어.','Para mim, só existe você.'],
['ama','같이 있자','gatchi itja','vamos ficar juntos','Pedir para a pessoa ficar.','íntimo','오늘은 같이 있자.','Hoje vamos ficar juntos.'],
['ama','데려다줄게','deriódajulke','eu te levo (em casa)','O mocinho oferece levar a mocinha.','íntimo','늦었어. 집까지 데려다줄게.','Está tarde. Eu te levo até em casa.'],
['ama','예쁘다','ieppuda','que linda! / você é linda','Elogio.','íntimo','오늘 진짜 예쁘다.','Você está linda hoje, de verdade.'],
['ama','심쿵','ximkung','meu coração disparou','Gíria: o coração bateu forte.','íntimo','웃는 거 보고 심쿵했어.','Meu coração disparou quando vi você sorrir.'],
['briga','미쳤어?','mitchóçó?','ficou louco(a)?','Indignação.','íntimo','미쳤어? 그걸 왜 말해?','Ficou louca? Por que contou isso?'],
['briga','짜증 나','jjajung na','que raiva / que saco','Irritação.','íntimo','아, 진짜 짜증 나!','Ai, que raiva!'],
['briga','거짓말','gójinmal','mentira!','Acusar alguém de mentir.','íntimo','거짓말! 다 봤어.','Mentira! Eu vi tudo.'],
['briga','거짓말하지 마','gójinmalhaji ma','não mente pra mim','Mandar parar de mentir.','íntimo','거짓말하지 마. 다 알아.','Não mente. Eu sei de tudo.'],
['briga','실망이야','xilmanguia','estou decepcionado(a)','Decepção.','íntimo','너한테 정말 실망이야.','Estou muito decepcionada com você.'],
['briga','화났어','hwanaçó','estou bravo(a) / ficou bravo?','Dizer ou perguntar se alguém está com raiva.','íntimo','너 화났어? 왜 대답 안 해?','Você está bravo? Por que não responde?'],
['briga','너 때문이야','nó ttemunia','é culpa sua','Culpar alguém.','íntimo','다 너 때문이야!','É tudo culpa sua!'],
['briga','상관하지 마','sanggwanhaji ma','não se mete','Afastar alguém.','íntimo','내 일에 상관하지 마.','Não se mete na minha vida.'],
['briga','내 말 들어','ne mal duró','me escuta','Exigir atenção.','íntimo','제발 내 말 들어.','Por favor, me escuta.'],
['briga','바보','babo','bobo(a)','Xingamento leve, muitas vezes carinhoso.','íntimo','바보야, 왜 울어?','Bobinha, por que está chorando?'],
['briga','감히','gamhi','como ousa…','Cena da sogra rica ou do vilão.','formal','감히 우리 아들을 만나?','Como ousa sair com o meu filho?'],
['briga','꺼져','kkójió','some daqui!','Muito grosseiro. Aprenda só para entender a cena, não para usar.','grosseiro','꺼져! 다시는 보지 말자.','Some daqui! Não vamos nos ver nunca mais.'],
['briga','이게 뭐야?','igue mwóia?','o que é isso?!','Quando encontra algo errado.','íntimo','이게 뭐야? 설명해.','O que é isso? Explica.'],
['briga','됐거든','dwétgóden','não preciso, tá? (ironia)','Resposta emburrada.','íntimo','됐거든! 혼자 할 거야.','Não preciso, tá? Vou fazer sozinha.'],
['consola','울지 마','ulji ma','não chora','Consolar.','íntimo','울지 마. 다 괜찮아.','Não chora. Está tudo bem.'],
['consola','힘내','himne','força! / ânimo!','Encorajar.','íntimo','힘내! 넌 할 수 있어.','Força! Você consegue.'],
['consola','화이팅','hwaiting','vai com tudo!','Torcida. Vem do inglês "fighting".','íntimo','오늘 면접 화이팅!','Boa sorte na entrevista hoje!'],
['consola','괜찮아질 거야','gwentchanajil góia','vai ficar tudo bem','Dar esperança.','íntimo','시간이 지나면 괜찮아질 거야.','Com o tempo, vai ficar tudo bem.'],
['consola','힘들어','himduró','está difícil / estou cansada','Desabafo.','íntimo','요즘 너무 힘들어.','Ultimamente está muito difícil.'],
['consola','속상해','soksanghe','estou chateada / magoada','Tristeza por algo que deu errado.','íntimo','시험 떨어져서 속상해.','Estou chateada porque reprovei na prova.'],
['consola','어쩔 수 없어','ójjól su óbsó','não tem jeito','Aceitar algo que não dá para mudar.','íntimo','어쩔 수 없어. 다음에 하자.','Não tem jeito. Fica para a próxima.'],
['consola','아파','apa','dói / estou doente','Dor ou doença.','íntimo','머리가 너무 아파.','Minha cabeça dói muito.'],
['consola','수고했어','sugohéçó','bom trabalho / você se esforçou','Reconhecer o esforço no fim do dia.','íntimo','오늘도 수고했어.','Você se esforçou muito hoje também.'],
['consola','잘했어','jaréçó','muito bem!','Elogiar.','íntimo','잘했어. 정말 자랑스러워.','Muito bem. Tenho muito orgulho.'],
['dia','밥 먹었어?','bap mógóçó?','já comeu?','Jeito coreano de perguntar "como você está?".','íntimo','밥 먹었어? 같이 먹자.','Já comeu? Vamos comer juntos.'],
['dia','잘 먹겠습니다','jal mókketssumnida','obrigada pela comida (antes de comer)','Dito antes de comer, agradecendo.','formal','와, 잘 먹겠습니다!','Uau, obrigada pela comida!'],
['dia','다녀왔습니다','danióuatssumnida','cheguei! (em casa)','Ao voltar para casa.','formal','엄마, 다녀왔습니다!','Mãe, cheguei!'],
['dia','오랜만이야','orenmania','quanto tempo!','Reencontro.','íntimo','오랜만이야. 잘 지냈어?','Quanto tempo! Você estava bem?'],
['dia','잘 지냈어?','jal jinéçó?','você estava bem?','Depois de muito tempo sem ver a pessoa.','íntimo','그동안 잘 지냈어?','Você ficou bem esse tempo todo?'],
['dia','건배','gónbe','saúde! (brinde)','No soju com os amigos.','íntimo','자, 건배!','Vamos lá, saúde!'],
['dia','배고파','begopa','estou com fome','Fome.','íntimo','배고파. 라면 먹을래?','Estou com fome. Quer lámen?'],
['dia','맛있다','maxitta','que gostoso!','Comida boa.','íntimo','와, 진짜 맛있다!','Nossa, muito gostoso!'],
['dia','축하해','tchukahe','parabéns','Comemorar algo.','íntimo','생일 축하해!','Feliz aniversário!'],
['dia','수고하셨습니다','sugohaxóssumnida','obrigada pelo trabalho (formal)','No fim do expediente.','formal','오늘 수고하셨습니다.','Obrigada pelo trabalho de hoje.'],
['dia','들어가','duróga','entra (em casa)','Despedida na porta de casa.','íntimo','추워. 빨리 들어가.','Está frio. Entra logo.'],
['dia','조심히 가','joximhi ga','vai com cuidado','Despedida.','íntimo','늦었으니까 조심히 가.','Está tarde, então vai com cuidado.'],
['dia','연락해','iólrakhe','me liga / me avisa','Pedir contato.','íntimo','도착하면 연락해.','Quando chegar, me avisa.'],
['chama','오빠','oppa','mulher chamando homem mais velho','Irmão, namorado ou amigo mais velho.','íntimo','오빠, 같이 가!','Oppa, vamos juntos!'],
['chama','언니','ónni','mulher chamando mulher mais velha','Irmã ou amiga mais velha.','íntimo','언니, 이거 어때?','Unnie, o que acha disso?'],
['chama','형','hióng','homem chamando homem mais velho','Irmão ou amigo mais velho.','íntimo','형, 나 좀 도와줘.','Hyung, me ajuda.'],
['chama','누나','nuna','homem chamando mulher mais velha','Irmã ou amiga mais velha.','íntimo','누나, 밥 사 줘.','Noona, me paga uma comida.'],
['chama','자기야','jaguia','amor / querido(a)','Entre namorados e casais.','íntimo','자기야, 어디야?','Amor, onde você está?'],
['chama','여보','ióbo','querido(a) (marido e mulher)','Entre casados.','íntimo','여보, 저녁 먹어요.','Querido, vem jantar.'],
['chama','선배','sónbe','veterano(a)','Quem entrou antes na escola ou no trabalho.','educado','선배, 커피 드실래요?','Sunbae, quer um café?'],
['chama','아저씨','ajóxi','senhor / moço','Homem de meia-idade.','educado','아저씨, 여기 세워 주세요.','Moço, pode parar aqui, por favor.'],
['chama','아줌마','ajumma','senhora / tia','Mulher de meia-idade. Pode soar rude; no restaurante prefira 이모.','íntimo','아줌마, 이거 얼마예요?','Senhora, quanto custa isso?'],
['chama','이모','imo','tia (e a senhora do restaurante)','Tia por parte de mãe; também é o jeito carinhoso de chamar a senhora do restaurante.','educado','이모, 여기 소주 한 병 주세요!','Tia, uma garrafa de soju aqui, por favor!'],
['chama','대표님','depiónim','presidente / CEO','O chefão da empresa, clássico de dorama.','formal','대표님, 회의 준비됐습니다.','Presidente, a reunião está pronta.'],
['chama','어머님','ómónim','mãe (de outra pessoa) / sogra','Jeito respeitoso de chamar a mãe de alguém.','formal','어머님, 처음 뵙겠습니다.','Senhora, muito prazer em conhecê-la.']
].map((x,i)=>({id:'x'+i,c:x[0],k:x[1],f:x[2],m:x[3],u:x[4],tom:x[5],ex:x[6],ept:x[7]}));
/* palavras dos exemplos, para a explicação palavra por palavra */
const FRW='다시|de novo;말하다|falar, dizer;얼굴|rosto, cara;놓다|soltar, largar;결혼하다|casar;알다|saber;하다|fazer;돼|pode, está bom;여자|mulher;울다|chorar;다치다|machucar-se;데|lugar, parte;좋아하다|gostar de;시간|tempo, hora;걱정하다|preocupar-se;맛있다|ser gostoso;내일|amanhã;바로|agora mesmo;당연히|com certeza;지금|agora;그런|esse tipo de;맞다|estar certo;같이|juntos;필요 없다|não precisar;별거|grande coisa;보다|ver;마시다|beber;커피|café;차|chá;밥|comida, arroz;먹다|comer;조심하다|tomar cuidado;이것|isto;주세요|me dê, por favor;포기하다|desistir;오다|vir;고맙다|agradecer;들어오다|entrar;최고|o melhor;끝나다|acabar;미안하다|sentir muito;옆|lado;늦다|atrasar-se;위험하다|ser perigoso;믿다|confiar, acreditar;한 번만|só uma vez;금방|já, rapidinho;듣다|ouvir;싫다|não querer;안다|abraçar;쉿|shh;누가|alguém, quem;좀|um pouco (suaviza o pedido);무슨|que, qual;꼭|com certeza;돌아오다|voltar;항상|sempre;잘못하다|errar;꿈|sonho;오늘|hoje;집|casa;까지|até;웃다|sorrir;진짜|de verdade;설명하다|explicar;대답하다|responder;일|assunto, trabalho;제발|por favor;아들|filho;만나다|encontrar, sair com;혼자|sozinho(a);면접|entrevista de emprego;지나다|passar;요즘|ultimamente;시험|prova;떨어지다|reprovar, cair;다음|próxima vez;머리|cabeça;아프다|doer;자랑스럽다|ter orgulho;생일|aniversário;추워|está frio;도착하다|chegar;저녁|jantar;여기|aqui;세우다|parar (o carro);얼마|quanto;소주|soju;한 병|uma garrafa;회의|reunião;처음 뵙겠습니다|muito prazer;라면|lámen;허리|costas, cintura;지갑|carteira;기차|trem;놓치다|perder (o trem, a chance);힘들다|ser difícil, cansativo;범인|culpado;합격하다|passar (na prova);거짓말|mentira;예쁘다|ser bonita;이게|isto (sujeito);언제|quando;축하드려요|parabéns (com respeito);그동안|esse tempo todo;자|vamos lá';
let FRS={tab:'ler',cat:'todas',q:'',qz:null,ok:0,n:0};
function frQuiz(){const pool=FR.filter(x=>FRS.cat==='todas'||x.c===FRS.cat);const it=pool[Math.floor(Math.random()*pool.length)];const base=it.k.replace(/[?!]+$/,'');
 const others=shuffle(FR.filter(x=>x.id!==it.id&&x.k.replace(/[?!]+$/,'')!==base&&!it.ex.includes(x.k.replace(/[?!]+$/,''))&&(x.c===it.c||Math.random()<.3))).slice(0,3);
 FRS.qz={it,base,opts:shuffle([it,...others]),done:false}}
function viewFrases(){const cats=Object.entries(FRCAT);
 const seg=`<div class="seg"><button data-ft="ler" class="${FRS.tab==='ler'?'on':''}">📖 Aprender</button><button data-ft="treino" class="${FRS.tab==='treino'?'on':''}">🎯 Treinar</button></div>`;
 const chips=`<div class="vchips">${[['todas',['✨','Todas']],...cats].map(([k,v])=>`<button data-fc="${k}" class="${FRS.cat===k?'on':''}" style="font-family:var(--ui);font-size:14px">${v[0]} ${v[1]}</button>`).join('')}</div>`;
 const tomCls=t=>t==='íntimo'?'c-yel':t==='educado'?'c-jade':t==='grosseiro'?'c-red':'c-blue';
 let body='';
 if(FRS.tab==='ler'){const q=FRS.q.trim().toLowerCase();const list=FR.filter(x=>(FRS.cat==='todas'||x.c===FRS.cat)&&(!q||(x.k+' '+x.f+' '+x.m+' '+x.ex+' '+x.ept).toLowerCase().includes(q)));
  body=`<label class="search"><svg viewBox="0 0 24 24" fill="none" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="frq" type="search" placeholder="Buscar: ué, araçó, saudade, briga…" aria-label="Buscar frase" value="${esc(FRS.q)}"></label>
  <p class="count">${list.length} ${list.length===1?'frase':'frases'}</p>
  ${list.map(x=>`<div class="panel fr"><div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:10px"><div style="min-width:0"><div class="frk ko ko-tap">${esc(x.k)}</div><div class="frf">🗣️ fala-se <b>${esc(x.f)}</b></div></div>${snd(x.k)}</div>
   <div class="frm">${esc(x.m)}</div><div class="row" style="gap:6px"><span class="chip ${tomCls(x.tom)}">${x.tom}</span><span class="chip c-plum">${FRCAT[x.c][0]} ${FRCAT[x.c][1]}</span></div>
   <p class="hint">💡 ${esc(x.u)}</p><div class="frx"><div class="row" style="flex-wrap:nowrap;gap:8px;justify-content:space-between"><span class="ko ko-tap" style="font-size:19px">${esc(x.ex)}</span>${snd(x.ex)}</div><span class="hint">${esc(x.ept)}</span></div></div>`).join('')||'<p class="hint">Nada encontrado. Tente outra palavra.</p>'}`}
 else{if(!FRS.qz)frQuiz();const z=FRS.qz,it=z.it;const blank=it.ex.replace(z.base,'＿＿＿');
  body=`<div class="panel"><div class="row" style="justify-content:space-between"><span class="eyebrow">Complete a cena</span><span class="count">✅ ${FRS.ok} de ${FRS.n}</span></div>
  <p class="hint">🎬 ${esc(it.ept)}</p><div class="sentence" style="font-size:26px">${esc(z.done?it.ex:blank)}</div>
  <div class="opts">${z.opts.map(o=>`<button class="opt ko ${z.done?(o.id===it.id?'right':(o.id===z.pick?'wrong':'')):''}" data-fo="${o.id}">${esc(o.k)}${z.done?`<span class="opt-pt">${esc(o.f)} · ${esc(o.m)}</span>`:''}</button>`).join('')}</div>
  ${z.done?`<p class="fb ${z.pick===it.id?'ok':'bad'}">${z.pick===it.id?'Isso!':'Quase!'} <b class="ko">${esc(it.k)}</b> (${esc(it.f)}) = ${esc(it.m)}. ${esc(it.u)}</p><button class="btn main wide" id="frNext">Próxima cena ›</button>`:''}</div>`}
 app.innerHTML=`<div class="screen"><div><h1>Frases de dorama</h1><p class="hint">As falas que mais aparecem nos doramas: como se fala, o que significa e quando usar. Toque no coreano para ouvir. Para ver o significado palavra por palavra e sílaba por sílaba, segure o dedo em cima.</p></div>${seg}${chips}${body}</div>`;
 app.querySelectorAll('[data-ft]').forEach(b=>b.onclick=()=>{FRS.tab=b.dataset.ft;FRS.qz=null;viewFrases()});
 app.querySelectorAll('[data-fc]').forEach(b=>b.onclick=()=>{FRS.cat=b.dataset.fc;FRS.qz=null;viewFrases()});
 const inp=$('#frq');if(inp)inp.oninput=()=>{FRS.q=inp.value;const pos=inp.selectionStart;viewFrases();const n=$('#frq');n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}};
 app.querySelectorAll('[data-fo]').forEach(b=>b.onclick=e=>{const z=FRS.qz;if(!z||z.done)return;e.stopPropagation();z.done=true;z.pick=b.dataset.fo;FRS.n++;if(z.pick===z.it.id)FRS.ok++;if(typeof touchDay==='function')touchDay();viewFrases();sayTap(z.it.ex,null)});
 const nx=$('#frNext');if(nx)nx.onclick=()=>{frQuiz();viewFrases();window.scrollTo(0,0)}}

/* ---------- painel da dona (só no app pessoal, protegido pela conta Google) ---------- */
let PN={lista:[],q:'',ult:null};let PCFG={};const PLANO_NOME={mensal:'Mensal',anual:'Anual',vitalicio:'Vitalício'};
function adm(op,extra){return new Promise(res=>{if(!GS){res({ok:false,erro:'Abra pelo app no Google'});return}GS.withSuccessHandler(j=>{try{res(JSON.parse(j))}catch(e){res({ok:false,erro:'Erro'})}}).withFailureHandler(e=>res({ok:false,erro:String(e&&e.message||e)})).adminDono(Object.assign({op},extra||{}))})}
function viewPainel(){
 if(!PN.carregado){PN.carregado=true;adm('config_ler').then(j=>{if(j.ok){PCFG=Object.assign({mensal:'https://www.mercadopago.com.br/link/1pVch4q',anual:'https://www.mercadopago.com.br/link/1ScNu1o',vitalicio:'https://www.mercadopago.com.br/link/1UzAX3N',whatsapp:'5519999389118',ofertaAte:'2026-12-10',precoMensal:'R$ 14,90',precoAnual:'R$ 99,90',precoVitalicio:'R$ 47'},j.config||{})}carregaLista()})}
 const c=PCFG||{};const q=PN.q.trim().toLowerCase();const lst=PN.lista.filter(x=>!q||(x.codigo+' '+x.nome+' '+x.contato+' '+x.plano).toLowerCase().includes(q));
 const msg=x=>`Olá, ${x.nome||'tudo bem'}! Seu acesso ao Meu Coreano está liberado 🎉\n\n👉 Toque no link para liberar:\nhttps://app.dayia.com.br/coreano/#codigo-${x.codigo}\n\nSe o app pedir o código, é este: ${x.codigo}\n\nPlano: ${PLANO_NOME[x.plano]||''}${x.validade?' (válido até '+new Date(x.validade).toLocaleDateString('pt-BR')+')':' (para sempre)'}\n\nObrigada pelo apoio! 💕`;
 const zap=x=>{const n=String(x.contato||'').replace(/\D/g,'');const fone=n.length>=10&&n.length<=11?'55'+n:(n.length>=12&&n.length<=13?n:'');return 'https://wa.me/'+fone+'?text='+encodeURIComponent(msg(x))};
 app.innerHTML=`<div class="screen"><div class="row" style="justify-content:space-between"><h1>Painel</h1><span class="chip c-jade">🔐 só você vê</span></div>
 <div class="panel"><h2>➕ Liberar acesso para alguém</h2><p class="hint">Depois de conferir o pagamento, gere o código e mande a mensagem pronta para a pessoa.</p>
  <input class="field" id="nNome" placeholder="Nome da pessoa"><input class="field" id="nCont" placeholder="WhatsApp ou e-mail (opcional)"><input class="field" id="nVal" placeholder="Valor pago (opcional), ex.: R$ 47">
  <div class="seg">${['mensal','anual'].map((k,i)=>`<button data-np="${k}" class="${i===1?'on':''}">${PLANO_NOME[k]}</button>`).join('')}</div>
  <button class="btn main wide" id="nGo">Gerar código</button>
  ${PN.ult?`<div class="note" id="nOk"><b style="color:var(--verde-d)">✅ Código gerado!</b><br><b>Código: <span style="font-size:20px;letter-spacing:.06em">${PN.ult.codigo}</span></b><pre class="msgpronta">${esc(msg(PN.ult))}</pre><button class="btn main wide" id="nCopy">📋 Copiar mensagem</button><div class="row" style="gap:8px;margin-top:8px"><button class="btn" style="flex:1" id="nCod">🔑 Copiar só o código</button><a class="btn" style="flex:1;text-align:center;text-decoration:none" href="${zap(PN.ult)}" target="_blank" rel="noopener">💬 Enviar no WhatsApp</a></div></div>`:''}</div>
 <div class="panel"><h2>🔎 Códigos (${PN.lista.length})</h2><label class="search"><svg viewBox="0 0 24 24" fill="none" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="aQ" type="search" placeholder="Buscar nome, código ou contato" value="${esc(PN.q)}"></label>
  <div class="list">${lst.map(x=>`<div class="item"><div class="txt"><b>${esc(x.nome||'(sem nome)')}</b> · <span style="letter-spacing:.05em">${x.codigo}</span><div class="m">${PLANO_NOME[x.plano]}${x.valor?' · '+esc(x.valor):''} · ${new Date(x.criado).toLocaleDateString('pt-BR')}${x.validade?' → '+new Date(x.validade).toLocaleDateString('pt-BR'):''}${x.contato?' · '+esc(x.contato):''}</div>${x.cancelado?'<span class="chip c-red">cancelado</span>':''}</div><div class="row" style="gap:6px;justify-content:flex-end;flex-wrap:wrap"><button class="btn small" data-env="${x.codigo}">📤 Mandar</button><button class="btn small" data-ed="${x.codigo}">✏️ Editar</button><button class="btn small" data-cx="${x.codigo}" data-op="${x.cancelado?'reativar':'cancelar'}">${x.cancelado?'Reativar':'Cancelar'}</button>${x.codigo==='MCH6SCZR'?'':`<button class="btn small" data-del="${x.codigo}" ${PN.del===x.codigo?'style="background:var(--verm);border-color:var(--verm);color:#fff;box-shadow:0 3px 0 var(--verm-d)"':''}>${PN.del===x.codigo?'Excluir mesmo?':'🗑️ Excluir'}</button>`}</div></div>${PN.edit===x.codigo?`<div class="note" style="display:flex;flex-direction:column;gap:8px;margin:4px 0 10px"><b>✏️ Editando ${x.codigo}</b><input class="field" data-ef="nome" placeholder="Nome" value="${esc(x.nome||'')}"><input class="field" data-ef="contato" placeholder="WhatsApp ou e-mail" value="${esc(x.contato||'')}"><input class="field" data-ef="valor" placeholder="Valor pago" value="${esc(x.valor||'')}">${x.codigo==='MCH6SCZR'?'':`<div class="seg">${['mensal','anual'].map(k=>`<button data-epl="${k}" class="${(PN.epl||x.plano)===k?'on':''}">${PLANO_NOME[k]}</button>`).join('')}</div>`}<div class="row" style="gap:8px"><button class="btn main" data-esv="${x.codigo}">Salvar</button><button class="btn" data-ecx>Fechar</button></div></div>`:''}`).join('')||'<p class="hint" style="padding:12px">Nenhum código ainda.</p>'}</div></div>
 <div class="panel"><h2>💳 Links de pagamento e preços</h2><p class="hint">Cole os links do Mercado Pago. Eles aparecem na tela de planos do app.</p>
  ${[['mensal','Link do plano mensal'],['precoMensal','Preço mensal (ex.: R$ 14,90)'],['anual','Link do plano anual'],['precoAnual','Preço anual (ex.: R$ 99,90)'],['whatsapp','WhatsApp para dúvidas (só números)']].map(([k,l])=>`<label class="hint">${l}<input class="field" data-cf="${k}" ${k==='ofertaAte'?'type="date"':''} value="${esc(c[k]||'')}"></label>`).join('')}
  <button class="btn main wide" id="cSave">Salvar</button></div></div>`;
 let np='anual';app.querySelectorAll('[data-np]').forEach(b=>b.onclick=()=>{np=b.dataset.np;app.querySelectorAll('[data-np]').forEach(x=>x.classList.toggle('on',x===b))});
 
 $('#nGo').onclick=async()=>{if(PN.gerando)return;const nome=$('#nNome').value.trim();if(!nome){toast('Escreva o nome da pessoa');return}const bt=$('#nGo');PN.gerando=true;bt.disabled=true;bt.textContent='Gerando…';const j=await adm('criar',{plano:np,nome,contato:$('#nCont').value.trim(),valor:$('#nVal').value.trim()});PN.gerando=false;if(j.ok){PN.ult=Object.assign({codigo:j.codigo},j.item);PN.lista=[Object.assign({codigo:j.codigo},j.item)].concat(PN.lista.filter(x=>x.codigo!==j.codigo));viewPainel();toast('Código gerado ✓');if(typeof somTocar==='function')somTocar('acerto');const ok=$('#nOk');if(ok)ok.scrollIntoView({behavior:'smooth',block:'center'});carregaLista()}else{bt.disabled=false;bt.textContent='Gerar código';toast(j.erro)}};
 app.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>{PN.edit=PN.edit===b.dataset.ed?null:b.dataset.ed;PN.epl=null;PN.del=null;viewPainel()});
 app.querySelectorAll('[data-epl]').forEach(b=>b.onclick=()=>{PN.epl=b.dataset.epl;app.querySelectorAll('[data-epl]').forEach(x=>x.classList.toggle('on',x===b))});
 app.querySelectorAll('[data-ecx]').forEach(b=>b.onclick=()=>{PN.edit=null;PN.epl=null;viewPainel()});
 app.querySelectorAll('[data-esv]').forEach(b=>b.onclick=async()=>{if(b.disabled)return;const k=b.dataset.esv,box=b.closest('.note'),d={alvo:k};box.querySelectorAll('[data-ef]').forEach(i=>d[i.dataset.ef]=i.value.trim());if(PN.epl)d.plano=PN.epl;b.disabled=true;b.textContent='Salvando…';const j=await adm('editar',d);if(j.ok){PN.lista=PN.lista.map(x=>x.codigo===k?Object.assign({},x,j.item||d,{codigo:k}):x);if(PN.ult&&PN.ult.codigo===k)PN.ult=Object.assign({},PN.ult,j.item||d,{codigo:k});PN.edit=null;PN.epl=null;viewPainel();toast('Alterado ✓')}else{b.disabled=false;b.textContent='Salvar';toast(j.erro)}});
 app.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{const k=b.dataset.del;if(PN.del!==k){PN.del=k;viewPainel();clearTimeout(PN.dt);PN.dt=setTimeout(()=>{if(PN.del===k){PN.del=null;if(route()==='painel')viewPainel()}},4000);return}PN.del=null;b.disabled=true;const j=await adm('excluir',{alvo:k});if(j.ok){PN.lista=PN.lista.filter(x=>x.codigo!==k);if(PN.ult&&PN.ult.codigo===k)PN.ult=null;if(PN.edit===k)PN.edit=null;viewPainel();toast('Código excluído 🗑️')}else{b.disabled=false;toast(j.erro)}});
 const cp=$('#nCopy');if(cp)cp.onclick=()=>{navigator.clipboard.writeText(msg(PN.ult)).then(()=>toast('Mensagem copiada ✓')).catch(()=>toast('Segure no texto para copiar'))};
 const cc=$('#nCod');if(cc)cc.onclick=()=>{navigator.clipboard.writeText(PN.ult.codigo).then(()=>toast('Código copiado ✓')).catch(()=>toast('Segure no código para copiar'))};
 app.querySelectorAll('[data-env]').forEach(b=>b.onclick=()=>{const x=PN.lista.find(y=>y.codigo===b.dataset.env);if(!x)return;PN.ult=x;viewPainel();const ok=$('#nOk');if(ok)ok.scrollIntoView({behavior:'smooth',block:'center'})});
 const qi=$('#aQ');qi.oninput=()=>{PN.q=qi.value;const pos=qi.selectionStart;viewPainel();const n=$('#aQ');n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}};
 app.querySelectorAll('[data-cx]').forEach(b=>b.onclick=async()=>{const j=await adm(b.dataset.op,{alvo:b.dataset.cx});if(j.ok)carregaLista();else toast(j.erro)});
 $('#cSave').onclick=async()=>{const cfg={};app.querySelectorAll('[data-cf]').forEach(i=>cfg[i.dataset.cf]=i.value.trim());const j=await adm('config',{config:cfg});if(j.ok){PCFG=j.config;localStorage.setItem('mc_cfg',JSON.stringify(PCFG));toast('Salvo ✓ — já aparece no app público')}else toast(j.erro)}}
async function carregaLista(){const j=await adm('listar').catch(()=>null);if(j&&j.ok){PN.lista=j.codigos;if(route()==='painel')viewPainel()}}


/* ================= Fale em coreano (treino de pronúncia, estilo Duolingo) ================= */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;const IOS_MIC=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const PR={i:null,ouvindo:false,res:null,ok:0,n:0,modo:'curtas'};
const isPrem=()=>typeof premium==='function'?premium():true;
function prPool(){const fr=FR.filter((x,i)=>isPrem()||i<(typeof FREE_FR==='number'?FREE_FR:999));
 if(PR.modo==='curtas')return fr.map(x=>({ko:x.k.replace(/[?!]+$/,''),pt:x.m,f:x.f}));
 return fr.map(x=>({ko:x.ex,pt:x.ept,f:''}))}
function prNovo(){const p=prPool();let k;do{k=Math.floor(Math.random()*p.length)}while(p.length>1&&p[k]&&PR.atual&&p[k].ko===PR.atual.ko);PR.atual=p[k];PR.res=null}
const soHangul=t=>[...String(t||'')].filter(c=>/[가-힣0-9]/.test(c));
function prComparar(alvo,falas){const a=soHangul(alvo);let melhor=null;
 falas.forEach(f=>{const b=soHangul(f);const m=a.length,n=b.length;const d=Array.from({length:m+1},()=>new Array(n+1).fill(0));
  for(let i=m-1;i>=0;i--)for(let j=n-1;j>=0;j--)d[i][j]=a[i]===b[j]?d[i+1][j+1]+1:Math.max(d[i+1][j],d[i][j+1]);
  const ok=new Array(m).fill(false);let i=0,j=0;while(i<m&&j<n){if(a[i]===b[j]){ok[i]=true;i++;j++}else if(d[i+1][j]>=d[i][j+1])i++;else j++}
  const nota=m?d[0][0]/Math.max(m,n*0.9):0;if(!melhor||nota>melhor.nota)melhor={nota,ok,fala:f}});
 return melhor}
/* no iPhone o stop às vezes não encerra: força o fim */
function prPara(rec){if(!rec)return;try{rec.stop()}catch(x){}setTimeout(()=>{if(!rec._fim){try{rec.abort()}catch(x){}setTimeout(()=>{if(!rec._fim&&rec.onend)rec.onend()},400)}},1200)}
function viewPron(){if(!PR.atual)prNovo();const it=PR.atual,r=PR.res;
 const silabas=[...it.ko].map((c,k)=>{if(!/[가-힣]/.test(c))return esc(c);if(!r)return c;const idx=soHangul(it.ko.slice(0,k)).length;return `<span class="${r.ok[idx]?'pr-ok':'pr-bad'}">${c}</span>`}).join('');
 const acertou=r&&r.nota>=0.85;
 app.innerHTML=`<div class="screen"><div><h1>Fale em coreano 🎤</h1><p class="hint">Ouça, toque no microfone e fale. Quando a sua pronúncia estiver certa, a frase fica verdinha.</p></div>
 <div class="seg"><button data-pm="curtas" class="${PR.modo==='curtas'?'on':''}">💬 Falas curtas</button><button data-pm="frases" class="${PR.modo==='frases'?'on':''}">🎬 Frases inteiras</button></div>
 <div class="panel pr-card ${acertou?'pr-certo':''}"><div class="row" style="justify-content:space-between"><span class="eyebrow">Fale esta frase</span><span class="count">✅ ${PR.ok} de ${PR.n}</span></div>
  <div class="pr-ko ko">${silabas}</div>${it.f?`<div class="frf">🗣️ fala-se <b>${esc(it.f)}</b></div>`:''}<div class="frm">${esc(it.pt)}</div>
  <div class="row" style="gap:8px">${snd(it.ko)}<button class="btn small" id="prDev">🐢 Ouvir devagar</button></div>
  <button class="pr-mic ${PR.ouvindo?'on':''}" id="prMic" aria-label="Falar">${PR.ouvindo?'👂':'🎤'}</button><p class="hint" style="text-align:center;margin:0">${PR.ouvindo?'Estou ouvindo… fale agora':'Toque no microfone e fale'}</p>
  ${r?`<div class="fb ${acertou?'ok':'bad'}">${acertou?'Perfeito! Pronúncia certinha':r.fala?'Quase! O que ficou em vermelho precisa de mais treino':'Não consegui ouvir. Tente de novo, mais perto do microfone'}</div>
   ${r.fala?`<div class="frx"><span class="hint">O app entendeu:</span><span class="ko ko-tap" style="font-size:20px">${esc(r.fala)}</span>${ptOf&&ptOf(r.fala)?`<span class="hint">${esc(ptOf(r.fala))}</span>`:''}</div>`:''}`:''}
  ${PR.aviso==='iphone'?`<div class="note"><b>📱 No iPhone, faça isso uma vez:</b><br>1. Abra <b>Ajustes → Geral → Teclado</b> e ligue <b>Ativar Ditado</b>.<br>2. Em <b>Ajustes → Safari → Microfone</b>, deixe <b>Permitir</b>.<br>3. Se instalou o app na tela de início e não funcionar, use pelo <b>Safari</b>: lá o microfone funciona melhor.</div>`:PR.aviso==='mic'?`<div class="note"><b>🎤 Libere o microfone</b><br>Quando o celular perguntar, toque em <b>Permitir</b>. Se já negou, libere nas configurações do navegador.</div>`:''}
  ${SR?'':`<p class="fb bad">Este navegador não escuta a voz. Abra pelo <b>Chrome</b> (Android) ou pelo <b>Safari</b> (iPhone).</p>`}
  <div class="row" style="gap:8px"><button class="btn wide" id="prPular">Pular</button><button class="btn main wide" id="prProx">${acertou?'Próxima ›':'Outra frase ›'}</button></div></div>
 ${isPrem()?'':`<button class="probanner" data-go="planos"><span>✨</span><span><b>Mais frases para treinar</b><small>A versão completa libera todas as frases de dorama</small></span><span>›</span></button>`}</div>`;
 if(typeof bindGo==='function')bindGo();
 app.querySelectorAll('[data-pm]').forEach(b=>b.onclick=()=>{PR.modo=b.dataset.pm;prNovo();viewPron()});
 $('#prDev').onclick=()=>say(it.ko,null,true);
 $('#prPular').onclick=$('#prProx').onclick=()=>{prNovo();viewPron()};
 $('#prMic').onclick=()=>{if(!SR){toast('Abra pelo Chrome ou Safari');return}if(PR.ouvindo){prPara(PR.rec);return}
  const rec=new SR();PR.rec=rec;rec._fim=false;rec.lang='ko-KR';rec.interimResults=true;rec.continuous=false;rec.maxAlternatives=5;let ouviu=false,ultimas=[],erro='';
  const fecha=()=>{if(ouviu)return;ouviu=true;clearTimeout(PR.tm);if(ultimas.length){const m=prComparar(it.ko,ultimas);PR.res=m;PR.n++;if(m.nota>=0.85){PR.ok++;if(typeof touchDay==='function')touchDay()}}};
  rec.onresult=e=>{const r=e.results[e.results.length-1];ultimas=[...r].map(a=>a.transcript).filter(Boolean);if(r.isFinal){fecha();prPara(rec)}
   else{clearTimeout(PR.tm2);PR.tm2=setTimeout(()=>{prPara(rec)},1600)}};
  rec.onerror=e=>{erro=e.error||'';};
  rec.onend=()=>{if(rec._fim)return;rec._fim=true;clearTimeout(PR.tm);clearTimeout(PR.tm2);fecha();PR.ouvindo=false;
   if(!PR.res){PR.res={nota:0,ok:[],fala:''};
    if(erro==='not-allowed'||erro==='service-not-allowed')PR.aviso=IOS_MIC?'iphone':'mic';else if(erro==='audio-capture')PR.aviso='mic';else PR.aviso=IOS_MIC?'iphone':''}else PR.aviso='';
   viewPron()};
  PR.ouvindo=true;PR.res=null;PR.aviso='';viewPron();clearTimeout(PR.tm);PR.tm=setTimeout(()=>{prPara(rec)},9000);try{rec.start()}catch(e){PR.ouvindo=false;PR.aviso=IOS_MIC?'iphone':'mic';PR.res={nota:0,ok:[],fala:''};viewPron()}}}

(function(){const s=document.createElement('style');s.textContent='.pr-card{gap:12px;align-items:stretch}.pr-ko{font-family:"Noto Sans KR",var(--ko);font-weight:500;font-size:46px;letter-spacing:.04em;line-height:1.3;text-align:center}.pr-ok{color:#2f7d00}.pr-bad{font-weight:500;text-decoration:underline 3px!important;text-underline-offset:10px}@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .pr-ok{color:#8be04e}}:root[data-theme="dark"] .pr-ok{color:#8be04e}.pr-bad{color:var(--bad);text-decoration:underline wavy} .pr-certo{box-shadow:0 0 0 3px var(--ok),0 14px 30px -14px rgba(15,159,122,.7)!important;animation:acerto .5s ease} .pr-mic{align-self:center;width:92px;height:92px;border-radius:50%;border:0;font-size:40px;cursor:pointer;background:var(--grad);color:#fff;box-shadow:0 14px 30px -12px rgba(140,70,220,.8);transition:transform .15s} .pr-mic:active{transform:scale(.94)}.pr-mic.on{animation:pulsa 1s ease-in-out infinite}@keyframes pulsa{50%{box-shadow:0 0 0 14px rgba(166,108,255,.25),0 14px 30px -12px rgba(140,70,220,.8)}}';document.head.appendChild(s)})();


/* canetas */
(function(){const st=document.createElement('style');st.textContent='.penbar{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;align-items:center;margin:8px 0 2px}.penbar .pick{font-size:13px;padding:6px 10px}.pencores{display:flex;gap:6px;padding:0 4px}.pcor{width:26px;height:26px;border-radius:50%;border:3px solid var(--surface);box-shadow:0 0 0 2px var(--line);cursor:pointer;padding:0}.pcor.on{box-shadow:0 0 0 3px var(--azul,#1cb0f6)}';document.head.appendChild(st)})();
/* ================= Sons e comemoração (sons criados pelo próprio app) ================= */
const SFX={ctx:null,on:(()=>{try{return localStorage.getItem('mc_som')!=='0'}catch(e){return true}})()};
function sfxCtx(){if(!SFX.ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;SFX.ctx=new C()}if(SFX.ctx.state==='suspended')SFX.ctx.resume();return SFX.ctx}
function tom(f,ini,dur,tipo,vol){const c=sfxCtx();if(!c)return;const o=c.createOscillator(),g=c.createGain();o.type=tipo||'sine';o.frequency.setValueAtTime(f,c.currentTime+ini);
 g.gain.setValueAtTime(0.0001,c.currentTime+ini);g.gain.exponentialRampToValueAtTime(vol||0.18,c.currentTime+ini+0.02);g.gain.exponentialRampToValueAtTime(0.0001,c.currentTime+ini+dur);
 o.connect(g);g.connect(c.destination);o.start(c.currentTime+ini);o.stop(c.currentTime+ini+dur+0.05)}
const SOM={
 acerto(){tom(784,0,.14,'triangle',.22);tom(1047,.1,.22,'triangle',.22);tom(1319,.2,.28,'sine',.12)},
 erro(){tom(220,0,.16,'square',.07);tom(174,.13,.26,'square',.06)},
 toque(){tom(660,0,.05,'sine',.06)},
 festa(){[523,659,784,1047,1319].forEach((f,i)=>tom(f,i*.09,.22,'triangle',.18));tom(1568,.5,.5,'sine',.1)}};
function somTocar(n){if(SFX.on&&SOM[n])try{SOM[n]()}catch(e){}}
function confete(qtd){const box=document.createElement('div');box.className='confete';const em=['🎉','⭐','💚','✨','🌸','🇰🇷'];
 for(let i=0;i<(qtd||18);i++){const s=document.createElement('span');s.textContent=em[i%em.length];s.style.left=(10+Math.random()*80)+'%';s.style.animationDelay=(Math.random()*.25)+'s';s.style.setProperty('--dx',(Math.random()*160-80)+'px');s.style.fontSize=(18+Math.random()*16)+'px';box.appendChild(s)}
 document.body.appendChild(box);setTimeout(()=>box.remove(),1800)}
/* toca sozinho quando aparece um acerto ou um erro na tela */
let sfxUlt=0;
new MutationObserver(ms=>{const agora=Date.now();if(agora-sfxUlt<250)return;
 for(const m of ms)for(const n of m.addedNodes){if(n.nodeType!==1)continue;
  const ok=n.matches&&n.matches('.fb.ok,.opt.right,.pr-certo,.line.ok')||n.querySelector&&n.querySelector('.fb.ok,.pr-certo,.line.ok');
  const bad=n.matches&&n.matches('.fb.bad,.opt.wrong')||n.querySelector&&n.querySelector('.fb.bad,.opt.wrong');
  if(ok){sfxUlt=agora;somTocar('acerto');if(n.querySelector&&n.querySelector('.pr-certo')||Math.random()<.35)confete(14);return}
  if(bad){sfxUlt=agora;somTocar('erro');return}}}).observe(document.getElementById('app'),{childList:true,subtree:true});
document.addEventListener('pointerdown',e=>{if(e.target.closest('.btn,.step,.pick,.seg button,.blk,.tile'))somTocar('toque')},true);
/* botão de ligar/desligar os sons, no topo */
(function(){const t=document.querySelector('.top');if(!t)return;const b=document.createElement('button');b.className='sombtn';b.setAttribute('aria-label','Sons');
 const pinta=()=>{b.textContent=SFX.on?'🔔':'🔕'};pinta();b.onclick=()=>{SFX.on=!SFX.on;try{localStorage.setItem('mc_som',SFX.on?'1':'0')}catch(e){}pinta();if(SFX.on)somTocar('acerto');toast(SFX.on?'Sons ligados 🔔':'Sons desligados 🔕')};
 const ref=t.querySelector('.slowbtn')||t.lastElementChild;t.insertBefore(b,ref)})();
(function(){const s=document.createElement('style');s.textContent=`.confete{position:fixed;inset:0;pointer-events:none;z-index:90;overflow:hidden}.confete span{position:absolute;top:-40px;animation:cai 1.5s cubic-bezier(.2,.7,.3,1) forwards}
@keyframes cai{0%{transform:translate(0,0) rotate(0);opacity:1}100%{transform:translate(var(--dx),105vh) rotate(540deg);opacity:.9}}
@media (max-width:440px){.top{gap:5px}.top .streak{white-space:nowrap}.instbtn{letter-spacing:0!important}.top .brand{font-size:15px!important;overflow:hidden!important;flex:1 1 auto;min-width:0}.instbtn{padding:6px 8px!important;font-size:10.5px!important}.sombtn,.slowbtn{padding:4px 6px!important;font-size:13px!important}.slowbtn span{display:none}.top .streak{font-size:13px!important;padding:2px 2px!important}}body[data-r="numeros"] td.ko,body[data-r="numeros"] .ko-tap{cursor:pointer;border-radius:10px;transition:transform .08s,background .15s}body[data-r="numeros"] td.ko:active,body[data-r="numeros"] .ko-tap:active{transform:scale(.94);background:var(--blue-bg)}body[data-r="numeros"] td.ko::after{content:" 🔊";font-size:11px;opacity:.55}.conq{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.stat{border:2px solid var(--line);border-radius:16px;padding:10px 6px;display:flex;flex-direction:column;align-items:center;gap:0;background:var(--surface)}.stat span{font-size:24px}.stat b{font-weight:900;font-size:22px;color:var(--ink);line-height:1.1}.stat small{font-size:11.5px;color:var(--muted);font-weight:700;text-align:center}.foco{display:flex;gap:12px;align-items:center;border:2px solid var(--line);border-radius:18px;padding:12px 14px;background:var(--surface)}.foco-m{font-size:40px;animation:pula 2.4s ease-in-out infinite}.foco div{display:flex;flex-direction:column;gap:2px}.foco b{font-weight:900;font-size:17px}.foco small{color:var(--muted);font-size:13px;font-weight:600}.aneis{display:grid;grid-template-columns:repeat(3,1fr);gap:14px 8px}.anel{border:0;background:none;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;font:inherit;color:var(--ink)}.anel-c{width:76px;height:76px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(var(--c) calc(var(--v)*1%),var(--line) 0);transition:transform .1s}.anel-c span{width:60px;height:60px;border-radius:50%;background:var(--surface);display:grid;place-items:center;font-size:26px;color:var(--c);box-shadow:inset 0 -3px 0 var(--line)}.anel:active .anel-c{transform:scale(.94)}.anel b{font-weight:800;font-size:13px}.anel small{font-size:11.5px;color:var(--muted);font-weight:800}.blk,.opt.ko,.piece,.k2,.kw b,.final,.sentence,td.ko,.mstep .ko,.answer,.item .k,.bub .k,.card .big,.ko-tap,.frk,.pr-ko{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}.sombtn{border:2px solid var(--line);background:var(--surface);border-radius:12px;box-shadow:0 2px 0 var(--line);font-size:16px;padding:5px 8px;cursor:pointer;line-height:1}`;document.head.appendChild(s)})();


/* ================= Alfabeto coreano (Hangul) do zero ================= */
const HG=[
 {t:'Vogais básicas',e:'🅰️',d:'As 6 vogais que aparecem em quase tudo. A bolinha ㅇ na frente é muda: só mostra onde a vogal fica.',
  L:[['ㅏ','a','아','Tracinho para a DIREITA: "a"'],['ㅓ','ó','어','Tracinho para a ESQUERDA: "ó" aberto'],['ㅗ','o','오','Tracinho para CIMA: "o"'],['ㅜ','u','우','Tracinho para BAIXO: "u"'],['ㅡ','u (boca esticada)','으','Linha deitada: "u" com a boca em sorriso'],['ㅣ','i','이','Linha em pé: "i"']]},
 {t:'Vogais com "i" na frente',e:'✌️',d:'Dois tracinhos em vez de um = coloca um "i" antes do som.',
  L:[['ㅑ','ia','야','ㅏ com dois tracinhos'],['ㅕ','ió','여','ㅓ com dois tracinhos'],['ㅛ','io','요','ㅗ com dois tracinhos (o famoso 요 do "educado")'],['ㅠ','iu','유','ㅜ com dois tracinhos']]},
 {t:'Consoantes básicas',e:'🔤',d:'As 10 consoantes mais usadas. Aqui elas aparecem com ㅏ para você ouvir o som.',
  L:[['ㄱ','g / k','가','Parece um 7: "g" de gato'],['ㄴ','n','나','Parece um L: "n"'],['ㄷ','d / t','다','Um ㄴ com teto: "d"'],['ㄹ','r / l','라','Zigue-zague: "r" leve, quase "l"'],['ㅁ','m','마','Quadradinho: "m" de boca fechada'],['ㅂ','b / p','바','Balde: "b"'],['ㅅ','s','사','Chapeuzinho: "s"'],['ㅇ','mudo / ng','아','No começo é mudo; no fim soa "ng"'],['ㅈ','j','자','ㅅ com tracinho: "j" de djá'],['ㅎ','h (aspirado)','하','Chapéu com risquinho: "h" de "rá"']]},
 {t:'Consoantes com ar',e:'💨',d:'Um risquinho a mais = solta mais ar ao falar.',
  L:[['ㅋ','k (com ar)','카','ㄱ com risquinho'],['ㅌ','t (com ar)','타','ㄷ com risquinho'],['ㅍ','p (com ar)','파','Mesinha: "p" soprado'],['ㅊ','tch','차','ㅈ com risquinho: "tch" de tchau']]},
 {t:'Consoantes duplas (fortes)',e:'💪',d:'Letra repetida = som forte e seco, sem ar.',
  L:[['ㄲ','kk (forte)','까','Dois ㄱ'],['ㄸ','tt (forte)','따','Dois ㄷ'],['ㅃ','pp (forte)','빠','Dois ㅂ'],['ㅆ','ss (forte)','싸','Dois ㅅ'],['ㅉ','jj (forte)','짜','Dois ㅈ']]},
 {t:'Vogais misturadas',e:'🌀',d:'Juntando duas vogais nasce um som novo.',
  L:[['ㅐ','é','애','ㅏ + ㅣ'],['ㅔ','ê','에','ㅓ + ㅣ (hoje soa quase igual a ㅐ)'],['ㅘ','wa','와','ㅗ + ㅏ'],['ㅝ','wó','워','ㅜ + ㅓ'],['ㅚ','we','외','ㅗ + ㅣ'],['ㅟ','wi','위','ㅜ + ㅣ'],['ㅢ','ui','의','ㅡ + ㅣ']]},
 {t:'Montando sílabas',e:'🧱',d:'Cada bloco é uma sílaba: consoante + vogal, e às vezes uma consoante embaixo (chamada 받침).',
  L:[['한','han','한','ㅎ + ㅏ + ㄴ embaixo'],['국','guk','국','ㄱ + ㅜ + ㄱ embaixo'],['밥','bap','밥','ㅂ + ㅏ + ㅂ embaixo'],['김','gim','김','ㄱ + ㅣ + ㅁ embaixo'],['물','mul','물','ㅁ + ㅜ + ㄹ embaixo'],['강','gang','강','ㄱ + ㅏ + ㅇ embaixo (soa "ng")'],['옷','ot','옷','ㅇ + ㅗ + ㅅ embaixo (soa "t")']]},
 {t:'Lendo as primeiras palavras',e:'📖',d:'Agora é juntar os blocos e ler palavras de verdade.',
  L:[['엄마','ómma · mãe','엄마','엄 + 마'],['아빠','appa · pai','아빠','아 + 빠'],['한국','hanguk · Coreia','한국','한 + 국'],['사랑','sarang · amor','사랑','사 + 랑'],['친구','tchingu · amigo(a)','친구','친 + 구'],['김치','gimtchi · kimchi','김치','김 + 치'],['커피','kópi · café','커피','커 + 피'],['학교','hakkyo · escola','학교','학 + 교'],['물','mul · água','물','um bloco só'],['사과','sagwa · maçã','사과','사 + 과']]}
];
const HGS={l:null,modo:'ver',q:null,ok:0,n:0};
const hgFeito=i=>((st.hg||{})[i]||0)>=80;
const hgProg=()=>Math.round(HG.filter((_,i)=>hgFeito(i)).length/HG.length*100);
function hgQuiz(){const L=HG[HGS.l].L,it=L[Math.floor(Math.random()*L.length)];const tipo=Math.random()<.5?'ouvir':'ler';
 const outros=shuffle(L.filter(x=>x!==it)).slice(0,3);const extra=outros.length<3?shuffle(HG.flatMap(h=>h.L).filter(x=>x!==it&&!outros.includes(x))).slice(0,3-outros.length):[];
 HGS.q={it,tipo,opts:shuffle([it,...outros,...extra]),done:false};if(tipo==='ouvir')setTimeout(()=>say(it[2],null),250)}
function viewHangul(){
 if(HGS.l===null){app.innerHTML=`<div class="screen"><div><h1>Alfabeto coreano 🇰🇷</h1><p class="hint">Do zero, sem pressa. O Hangul foi criado para ser fácil: em poucos dias você já lê palavras. Toque nas letras para ouvir.</p></div>
  <div class="conq" style="grid-template-columns:1fr 1fr"><div class="stat"><span>📚</span><b>${HG.filter((_,i)=>hgFeito(i)).length} de ${HG.length}</b><small>lições concluídas</small></div><div class="stat"><span>🏆</span><b>${hgProg()}%</b><small>do alfabeto</small></div></div>
  <div class="path">${HG.map((h,i)=>`<button class="step" data-hl="${i}"><span class="ic ${['c-jade','c-blue','c-red','c-yel','c-plum','c-sky','c-jade','c-blue'][i]}"><span>${hgFeito(i)?'✓':h.e}</span><small>Lição ${i+1}</small></span><span class="tx"><strong>${h.t}</strong><span>${h.L.map(x=>x[0]).slice(0,6).join(' ')}</span></span></button>`).join('')}</div></div>`;
  app.querySelectorAll('[data-hl]').forEach(b=>b.onclick=()=>{HGS.l=+b.dataset.hl;HGS.modo='ver';HGS.q=null;HGS.ok=0;HGS.n=0;viewHangul();window.scrollTo(0,0)});return}
 const h=HG[HGS.l];const seg=`<div class="seg"><button data-hm="ver" class="${HGS.modo==='ver'?'on':''}">👀 Aprender</button><button data-hm="treino" class="${HGS.modo==='treino'?'on':''}">🎯 Treinar</button></div>`;
 let body='';
 if(HGS.modo==='ver'){body=`<p class="hint">${h.d}</p><div class="hg-grade">${h.L.map(x=>`<button class="hg-card" data-say="${x[2]}"><span class="hg-l ko">${x[0]}</span><b>${esc(x[1])}</b><small>${esc(x[3])}</small><span class="hg-ex ko">${x[2]} 🔊</span></button>`).join('')}</div><button class="btn main wide" data-hm="treino">Já vi tudo, vamos treinar ›</button>`}
 else{if(!HGS.q)hgQuiz();const z=HGS.q,it=z.it;const pct=Math.min(100,Math.round(HGS.ok/8*100));
  body=`<div class="prog"><i style="width:${pct}%"></i></div><div class="panel"><div class="row" style="justify-content:space-between"><span class="eyebrow">${z.tipo==='ouvir'?'Ouça e escolha a letra':'Como se lê?'}</span><span class="count">✅ ${HGS.ok} de 8</span></div>
  ${z.tipo==='ouvir'?`<button class="pr-mic" data-say="${it[2]}" style="font-size:34px">🔊</button><p class="hint" style="text-align:center;margin:0">Toque para ouvir de novo</p>`:`<div class="pr-ko ko" style="font-size:64px">${it[0]}</div>`}
  <div class="opts">${z.opts.map((o,j)=>`<button class="opt ${z.tipo==='ouvir'?'ko':''} ${z.done?(o===it?'right':(j===z.pick?'wrong':'')):''}" data-ho="${j}">${z.tipo==='ouvir'?o[0]:esc(o[1])}</button>`).join('')}</div>
  ${z.done?`<p class="fb ${z.opts[z.pick]===it?'ok':'bad'}">${z.opts[z.pick]===it?'Isso!':'Quase!'} <span class="ko">${it[0]}</span> = ${esc(it[1])} (${esc(it[3])})</p><button class="btn main wide" id="hgNext">${HGS.ok>=8?'Concluir lição 🎉':'Continuar ›'}</button>`:''}</div>`}
 app.innerHTML=`<div class="screen"><div class="row" style="justify-content:space-between"><button class="btn small" id="hgVolta">‹ Lições</button><span class="chip c-jade">Lição ${HGS.l+1} de ${HG.length}</span></div><div><h1>${h.e} ${h.t}</h1></div>${seg}${body}</div>`;
 $('#hgVolta').onclick=()=>{HGS.l=null;viewHangul()};
 app.querySelectorAll('[data-hm]').forEach(b=>b.onclick=()=>{HGS.modo=b.dataset.hm;HGS.q=null;viewHangul();window.scrollTo(0,0)});
 app.querySelectorAll('[data-ho]').forEach(b=>b.onclick=()=>{const z=HGS.q;if(z.done)return;z.done=true;z.pick=+b.dataset.ho;HGS.n++;if(z.opts[z.pick]===z.it)HGS.ok++;if(typeof touchDay==='function')touchDay();viewHangul();if(z.tipo==='ler')say(z.it[2],null)});
 const nx=$('#hgNext');if(nx)nx.onclick=()=>{if(HGS.ok>=8){st.hg=st.hg||{};const nota=Math.round(HGS.ok/Math.max(HGS.n,8)*100);st.hg[HGS.l]=Math.max(st.hg[HGS.l]||0,Math.max(nota,80));save();if(typeof somTocar==='function')somTocar('festa');if(typeof confete==='function')confete(30);toast('Lição concluída! 🎉');HGS.l=HGS.l<HG.length-1?HGS.l+1:null;HGS.modo='ver';HGS.q=null;HGS.ok=0;HGS.n=0;viewHangul();window.scrollTo(0,0);return}HGS.q=null;viewHangul()}}
(function(){const s=document.createElement('style');s.textContent=`.hg-grade{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.hg-card{border:2px solid var(--line);box-shadow:0 4px 0 var(--line);border-radius:18px;background:var(--surface);padding:12px 8px;display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;font:inherit;color:var(--ink);text-align:center}.hg-card:active{transform:translateY(4px);box-shadow:none}.hg-l{font-size:46px;line-height:1.1;color:var(--azul-d,var(--blue))}.hg-card b{font-weight:900;font-size:16px}.hg-card small{font-size:12px;color:var(--muted);font-weight:600;line-height:1.25}.hg-ex{font-size:15px;color:var(--muted);margin-top:2px}.hg-start{display:flex;flex-direction:column;gap:10px;margin-top:6px}`;document.head.appendChild(s)})();


/* ================= Lupa: procurar em tudo ================= */
const BUSCA={q:''};
const semAcento=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
function buscaIndice(){if(BUSCA.idx)return BUSCA.idx;const L=[];
 FR.forEach((x,i)=>L.push({tipo:'🎬 Frase de dorama',ko:x.k,pt:x.m+(x.f?' · '+x.f:''),ir:'frases',livre:typeof FREE_FR!=='number'||i<FREE_FR},{tipo:'🎬 Exemplo de dorama',ko:x.ex,pt:x.ept,ir:'frases',livre:typeof FREE_FR!=='number'||i<FREE_FR}));
 DL.forEach(d=>{const livre=typeof FREE_DL==='undefined'||FREE_DL.includes(d.id);L.push({tipo:'💬 Diálogo',ko:'',pt:(d.e||'')+' '+d.t,extra:d.ctx||'',ir:'dialogos',dl:d.id,livre});(d.l||[]).forEach(l=>L.push({tipo:'💬 Fala de "'+d.t+'"',ko:l[1],pt:l[2],ir:'dialogos',dl:d.id,livre}))});
 W.forEach(w=>L.push({tipo:'📚 Palavra',ko:w.k,pt:w.m,ir:'vocab',livre:true}));
 if(typeof VB!=='undefined')VB.forEach(v=>L.push({tipo:'⚙️ Verbo',ko:v[1]+' → '+v[5],pt:v[2],ir:'verbos',livre:true}));
 if(typeof HG!=='undefined')HG.forEach((h,i)=>h.L.forEach(x=>L.push({tipo:'🔤 Alfabeto · lição '+(i+1),ko:x[0],pt:x[1]+' · '+x[3],ir:'hangul',hl:i,livre:true})));
 L.forEach(x=>x.n=semAcento(x.ko+' '+x.pt+' '+(x.extra||'')+' '+x.tipo));return BUSCA.idx=L}
function viewBusca(){const q=semAcento(BUSCA.q.trim());const idx=buscaIndice();
 const res=q.length<1?[]:idx.filter(x=>q.split(/\s+/).every(p=>x.n.includes(p))).slice(0,80);
 app.innerHTML=`<div class="screen"><div><h1>🔍 Procurar</h1><p class="hint">Procure em português ou em coreano: frases de dorama, diálogos, palavras, verbos e letras do alfabeto. Toque no coreano para ouvir.</p></div>
 <label class="search"><svg viewBox="0 0 24 24" fill="none" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="bq" type="search" placeholder="Ex.: saudade, 사랑, comer, desculpa…" value="${esc(BUSCA.q)}" autocomplete="off"></label>
 ${q?`<p class="count">${res.length>=80?'80+':res.length} ${res.length===1?'resultado':'resultados'}</p>`:`<div class="chips">${['saudade','desculpa','amor','comer','obrigada','por quê','trabalho','família'].map(t=>`<button class="pick" data-bs="${t}">${t}</button>`).join('')}</div>`}
 <div class="busca-lista">${res.map(x=>`<div class="busca-it ${x.livre?'':'bloq'}"><span class="eyebrow">${esc(x.tipo)}</span>${x.ko?`<div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:8px"><span class="ko ko-tap" style="font-size:19px">${esc(x.ko)}</span>${x.livre?snd(x.ko.split(' → ').pop()):'<span>🔒</span>'}</div>`:''}<span class="hint">${esc(x.pt)}</span><button class="btn small" data-bir="${x.ir}" ${x.dl?`data-bdl="${x.dl}"`:''} ${x.hl!=null?`data-bhl="${x.hl}"`:''}>${x.livre?'Abrir ›':'🔒 Versão completa ›'}</button></div>`).join('')}
 ${q&&!res.length?'<p class="hint">Nada encontrado. Tente outra palavra.</p>':''}</div></div>`;
 const i=$('#bq');i.oninput=()=>{BUSCA.q=i.value;const pos=i.selectionStart;viewBusca();const n=$('#bq');n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}};if(!q)setTimeout(()=>{try{i.focus()}catch(e){}},50);
 app.querySelectorAll('[data-bs]').forEach(b=>b.onclick=()=>{BUSCA.q=b.dataset.bs;viewBusca()});
 app.querySelectorAll('[data-bir]').forEach(b=>b.onclick=()=>{const it=b.closest('.busca-it');if(it.classList.contains('bloq')){go('planos');return}
  if(b.dataset.bdl&&typeof DG!=='undefined'){DG.sel=b.dataset.bdl}if(b.dataset.bhl&&typeof HGS!=='undefined'){HGS.l=+b.dataset.bhl;HGS.modo='ver';HGS.q=null;location.hash='hangul';viewHangul();return}go(b.dataset.bir)})}
(function(){const t=document.querySelector('.top');if(!t)return;const b=document.createElement('button');b.className='sombtn';b.textContent='🔍';b.setAttribute('aria-label','Procurar');b.onclick=()=>go('busca');
 const ref=t.querySelector('.sombtn')||t.querySelector('.slowbtn');t.insertBefore(b,ref);
 const s=document.createElement('style');s.textContent='.busca-lista{display:flex;flex-direction:column;gap:10px}.busca-it{border:2px solid var(--line);border-radius:16px;padding:12px 14px;display:flex;flex-direction:column;gap:4px;background:var(--surface)}.busca-it .btn{align-self:flex-start;margin-top:4px}.busca-it.bloq{opacity:.75}';document.head.appendChild(s)})();

/* ================= Rotas ================= */
function resetState(){F={it:null,line:[],bank:[],done:false,tried:false};PJS={q:null};VM={v:null};FM.q=null;DG.sel=null;WC.cur=null;NB.edit=null}
const VIEWS={home:viewHome,diagnostico:()=>{D={i:0,ans:[],self:new Set(),lock:false};viewDiag()},resultado:viewResult,ordem:viewOrdem,particulas:viewPart,verbos:viewVerb,formal:viewFormal,dialogos:()=>{DG.sel=null;viewDial()},vocab:viewWords,materiais:viewMat,caderno:()=>{NB.edit=null;viewNotes()},fixados:viewFixed,numeros:()=>{NUM.ans=false;NUM.q=null;viewNum()},escrita:viewWr,painel:viewPainel,frases:()=>{FRS.qz=null;viewFrases()},hangul:()=>{HGS.l=null;viewHangul()},busca:viewBusca,pronuncia:()=>{PR.res=null;viewPron()}};
const route=()=>{const h=location.hash.slice(1);return VIEWS[h]?h:'home'};
function go(r){const h=r==='home'?'':r;if(location.hash.slice(1)===h)render();else location.hash=h}
function render(){const r=route();document.body.dataset.r=r;$('#back').hidden=r==='home';VIEWS[r]();window.scrollTo(0,0)}
$('#back').onclick=()=>go('home');
window.addEventListener('hashchange',render);
Object.keys(MODS).forEach(mod=>MODS[mod].forEach(x=>{if(mget(mod,x.id)>=NEED&&!rvGet(mod,x.id))setRv(mod,x.id,0)}));save();
renderStreak();renderSlow();render();
if(GS)GS.withSuccessHandler(json=>{if(!json)return save();try{const r=JSON.parse(json);if((r.ts||0)>(st.ts||0)){st=Object.assign({},DEF,r);if(!st.m)st.m={};if(!st.rv)st.rv={};if(!Array.isArray(st.notes))st.notes=[];try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}renderStreak();render();toast('Progresso sincronizado ☁️')}else if((st.ts||0)>(r.ts||0))save()}catch(e){}}).withFailureHandler(()=>{}).loadState();

(function(){const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Nunito:wght@600;700;800;900&display=swap';document.head.appendChild(l);const st=document.createElement('style');st.textContent=' /* ===== Tema "Dinâmico" (estilo app de jogo: cores vivas, botões 3D, trilha de bolinhas) ===== */ :root:not([data-theme="dark"]){   --bg:#ffffff; --surface:#ffffff; --raised:#f7f7f7; --ink:#3c3c3c; --muted:#777777; --line:#e5e5e5;   --verde:#58cc02; --verde-d:#58a700; --azul:#1cb0f6; --azul-d:#1899d6; --verm:#ff4b4b; --verm-d:#ea2b2b;   --amar:#ffc800; --amar-d:#e5a500; --roxo:#ce82ff; --roxo-d:#a568cc; --lar:#ff9600; --lar-d:#e08400;   --blue:#1899d6; --blue-bg:#ddf4ff; --red:#ea2b2b; --red-bg:#ffdfe0; --yel:#e5a500; --yel-bg:#fff5d3;   --jade:#58a700; --jade-bg:#d7ffb8; --plum:#a568cc; --plum-bg:#f6e8ff; --sky:#1899d6; --sky-bg:#ddf4ff;   --ok:#58a700; --bad:#ea2b2b; --grad:linear-gradient(180deg,#58cc02,#58cc02);   --shadow:0 2px 0 #e5e5e5; } @media (prefers-color-scheme: dark){:root:not([data-theme="light"]){   --bg:#131f24; --surface:#131f24; --raised:#1f2f36; --ink:#f1f7fb; --muted:#9db0ba; --line:#37464f;   --verde:#58cc02; --verde-d:#58a700; --azul:#1cb0f6; --azul-d:#1899d6; --verm:#ff4b4b; --verm-d:#ea2b2b;   --amar:#ffc800; --amar-d:#e5a500; --roxo:#ce82ff; --roxo-d:#a568cc; --lar:#ff9600; --lar-d:#e08400;   --blue:#49c0f8; --blue-bg:#16384a; --red:#ff7878; --red-bg:#4a2326; --yel:#ffd34d; --yel-bg:#433a14;   --jade:#79d634; --jade-bg:#22401a; --plum:#d9a2ff; --plum-bg:#3b2a4a; --sky:#49c0f8; --sky-bg:#16384a;   --ok:#79d634; --bad:#ff7878; --grad:linear-gradient(180deg,#58cc02,#58cc02); --shadow:0 2px 0 #37464f; color-scheme:dark}} body{background:var(--bg);font-family:"Nunito",var(--ui);font-weight:600} body,button,input,textarea,select{font-family:"Nunito",var(--ui)} h1{font-family:"Nunito",var(--ui);font-weight:900;font-size:28px;letter-spacing:-.01em;color:var(--ink)} h2{font-family:"Nunito",var(--ui);font-weight:800;font-size:19px} .hint{color:var(--muted);font-weight:600} /* topo */ .top{background:var(--bg);backdrop-filter:none;-webkit-backdrop-filter:none;border-bottom:2px solid var(--line)} .top .brand{font-family:"Nunito",var(--ui);font-weight:900;color:var(--verde);font-size:18px;white-space:nowrap;overflow:visible;min-width:0;flex:1} .top .brand span{font-family:"Noto Sans KR",var(--ko);font-weight:500;background:none;-webkit-background-clip:initial;background-clip:initial;color:var(--azul)} .back,.slowbtn{background:var(--surface);border:2px solid var(--line);box-shadow:0 2px 0 var(--line);border-radius:14px} .streak{background:none;color:var(--lar);box-shadow:none;font-weight:900;font-size:15px} .instbtn{background:var(--azul);box-shadow:0 4px 0 var(--azul-d);font-family:"Nunito",var(--ui);font-weight:800;text-transform:uppercase;letter-spacing:.03em} /* botões 3D */ .btn{border:2px solid var(--line);background:var(--surface);color:var(--azul);border-radius:16px;box-shadow:0 4px 0 var(--line);font-weight:800;text-transform:uppercase;letter-spacing:.04em;font-size:14.5px;padding:13px 18px;transition:transform .08s,box-shadow .08s} .btn:active{transform:translateY(4px);box-shadow:0 0 0 var(--line)} .btn.main,.hero .btn,.mstep .final{background:var(--verde);border-color:var(--verde);color:#fff;box-shadow:0 4px 0 var(--verde-d)} .btn.main:active{box-shadow:0 0 0 var(--verde-d)} .btn.small{padding:8px 12px;font-size:12.5px;box-shadow:0 3px 0 var(--line)} /* cartões */ .panel,.list,.card,.lvlbar,.persona{border:2px solid var(--line);box-shadow:none;border-radius:18px;background:var(--surface)} .card{background:var(--surface)} .card .big{font-family:"Noto Sans KR",var(--ko);font-weight:500} /* destaque (antes degradê) */ .hero{background:var(--verde);border-radius:22px;box-shadow:0 6px 0 var(--verde-d);color:#fff;padding:22px 20px} .hero h1{font-family:"Nunito",var(--ui);font-weight:900;color:#fff} .hero .btn{background:#fff;color:var(--verde-d);border-color:#fff;box-shadow:0 4px 0 rgba(0,0,0,.18)} .hero::before{content:"🇰🇷";position:absolute;right:12px;top:10px;bottom:auto;font-size:50px;opacity:1;transform:none;animation:pula 2.4s ease-in-out infinite;white-space:normal;left:auto;top:auto} .hero::after{display:none} .hero .glyph{display:none} .hero p,.hero h1{padding-right:56px} @keyframes pula{0%,100%{transform:translateY(0) rotate(0)}40%{transform:translateY(-10px) rotate(-6deg)}60%{transform:translateY(-4px) rotate(4deg)}} /* trilha de bolinhas */ .path{display:flex;flex-direction:column;align-items:center;gap:26px;padding:8px 0 18px;background:none;border:0;box-shadow:none} .path .step{flex-direction:column;align-items:center;gap:8px;width:220px;max-width:70%;padding:0;background:none;border:0;box-shadow:none;text-align:center;position:relative} .path .step:nth-child(4n+2){transform:translateX(62px)}.path .step:nth-child(4n){transform:translateX(-62px)} .path .step .ic{width:78px;height:78px;border-radius:50%;font-size:30px;color:#fff;border:0;box-shadow:0 7px 0 rgba(0,0,0,.2),inset 0 -4px 0 rgba(0,0,0,.08);transition:transform .1s} .path .step:active .ic{transform:translateY(6px);box-shadow:0 1px 0 rgba(0,0,0,.2)} .path .step .ic small{color:#fff;opacity:.95;font-weight:800} .path .step .ic.c-blue{background:var(--azul)}.path .step .ic.c-red{background:var(--verm)}.path .step .ic.c-yel{background:var(--amar)} .path .step .ic.c-jade{background:var(--verde)}.path .step .ic.c-plum{background:var(--roxo)}.path .step .ic.c-sky{background:var(--lar)} .path .step .tx{align-items:center;gap:2px}.path .step .tx strong{font-weight:900;font-size:16px;color:var(--ink)}.path .step .tx>span{font-size:12.5px;color:var(--muted);line-height:1.3} .path .step .pct{position:absolute;top:-6px;left:calc(50% + 24px);background:var(--amar);color:#fff;font-weight:900;font-size:11.5px;padding:2px 7px;border-radius:999px;box-shadow:0 2px 0 var(--amar-d)} .path .step .tag{background:var(--azul);color:#fff} .lockt{color:var(--muted)} /* opções, respostas e avisos */ .opt{border:2px solid var(--line);box-shadow:0 4px 0 var(--line);border-radius:16px;background:var(--surface);font-weight:700} .opt:active{transform:translateY(4px);box-shadow:0 0 0 var(--line)} .opt.sel{border-color:var(--azul);background:var(--blue-bg);box-shadow:0 4px 0 var(--azul-d)} .opt.right{border-color:var(--verde);background:var(--jade-bg);color:var(--verde-d);box-shadow:0 4px 0 var(--verde)} .opt.wrong{border-color:var(--verm);background:var(--red-bg);color:var(--verm-d);box-shadow:0 4px 0 var(--verm)} .fb{border-radius:16px;padding:14px 16px;font-weight:800;font-size:15.5px} .fb.ok{background:var(--jade-bg);color:var(--verde-d)}.fb.bad{background:var(--red-bg);color:var(--verm-d)} .fb.ok::before{content:"🎉 "}.fb.bad::before{content:"💪 "} .blk{border:2px solid var(--line);box-shadow:0 4px 0 var(--line);background:var(--surface);color:var(--ink)} .blk:active{transform:translateY(4px);box-shadow:none} .tile{border:2px solid var(--line);box-shadow:0 3px 0 var(--line)} .prog,.bar .track{background:var(--line);height:14px;border-radius:999px} .prog i,.lvlbar .prog i,.bar i{background:var(--verde);border-radius:999px;box-shadow:inset 0 -4px 0 rgba(0,0,0,.08)} .seg{background:var(--raised);border:2px solid var(--line);box-shadow:none} .seg button.on{background:var(--azul);color:#fff} .pick{border:2px solid var(--line);box-shadow:0 3px 0 var(--line);background:var(--surface);font-weight:800} .pick.on{background:var(--blue-bg);border-color:var(--azul);color:var(--azul-d);box-shadow:0 3px 0 var(--azul)} .chip{font-weight:800} .snd,.bigplay{background:var(--azul);color:#fff;border:0;box-shadow:0 4px 0 var(--azul-d)} .search input{border:2px solid var(--line);box-shadow:none;background:var(--raised)} .bub{border:2px solid var(--line);box-shadow:none}.bub.me{background:var(--blue-bg);border-color:var(--azul)} .toast{background:var(--ink);color:var(--bg);box-shadow:none;font-weight:800} .frk,.pr-ko{color:var(--ink)} .frf b{color:var(--azul-d)} .frx{background:var(--raised);border:2px solid var(--line)} .pr-mic{background:var(--azul);box-shadow:0 7px 0 var(--azul-d)}.pr-mic:active{transform:translateY(6px);box-shadow:0 1px 0 var(--azul-d)} .pr-certo{border-color:var(--verde)!important;box-shadow:0 0 0 2px var(--verde)!important} .plano{border:2px solid var(--line);box-shadow:none}.plano.dest{border-color:var(--azul);box-shadow:0 4px 0 var(--azul-d)} .selo{background:var(--azul)} .pl-preco{font-family:"Nunito",var(--ui);font-weight:900} .probanner{background:var(--amar);color:#fff;box-shadow:0 5px 0 var(--amar-d);text-shadow:0 1px 0 rgba(0,0,0,.12)} .msy{border:2px solid var(--line);background:var(--surface)}.msy i{color:var(--azul-d)} ';document.head.appendChild(st)})();

(function(){if(!document.querySelector('link[href*="Noto+Sans+KR:wght@400;500;700"]')){const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&display=swap';document.head.appendChild(l)}
const s=document.createElement('style');s.textContent=':root{--ko:"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif;--ui:"Lexend","Noto Sans KR",system-ui,-apple-system,"Segoe UI",sans-serif}.frk,.pr-ko,.card .big,.hg-l,.ko{font-family:"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif!important}.frk,.pr-ko,.card .big,.hg-l{font-weight:500!important}';document.head.appendChild(s)})();
