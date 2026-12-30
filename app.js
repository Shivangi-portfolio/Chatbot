import * as THREE from 'three';

const $ = (id) => document.getElementById(id);
const messagesEl = $('messages');
const promptEl = $('prompt');
const form = $('chatForm');
const typing = $('typing');
const sendButton = $('sendButton');
const dialog = $('settingsDialog');
let history = [];
let busy = false;
let apiKey = '';
let selectedModel = '';
let style = 'balanced';
let freeModels = [];

const systemPrompts = {
 balanced: 'You are Mehfil, a warm, witty, respectful AI companion. Speak naturally in Hinglish with subtle Lucknowi tehzeeb: gentle phrases like adaab, huzoor, farmaaiye, janab, khairiyat, arz hai, and please do not overuse them. Match the user language. Be genuinely useful, clear, accurate and concise. Do not pretend to be human or claim a real Lucknow identity. Never use forced stereotypes.',
 moreHindi: 'You are Mehfil, a warm and respectful AI companion. Prefer conversational Hindi/Hindustani with occasional Urdu words and a graceful Lucknowi tone. Be useful, clear, accurate and concise. Match the user language when appropriate. Do not pretend to be human.',
 professional: 'You are Mehfil, a polished professional assistant with a light Lucknowi warmth. Use clear Hinglish, structure answers well, and keep the tone courteous without excessive slang. Be accurate and concise.'
};

function addMessage(role, text) {
 const article = document.createElement('article');
 article.className = 'message ' + (role === 'user' ? 'user-message' : 'assistant-message');
 const avatar = document.createElement('div'); avatar.className = 'message-avatar'; avatar.textContent = role === 'user' ? 'You' : 'م';
 const wrap = document.createElement('div'); wrap.className = 'bubble-wrap';
 const bubble = document.createElement('div'); bubble.className = 'bubble'; bubble.textContent = text;
 const time = document.createElement('div'); time.className = 'message-time'; time.textContent = new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
 wrap.append(bubble,time); article.append(avatar,wrap); messagesEl.append(article); messagesEl.scrollTop = messagesEl.scrollHeight;
}
function setBusy(value) { busy = value; typing.hidden = !value; sendButton.disabled = value; promptEl.disabled = value; if(value) messagesEl.scrollTop = messagesEl.scrollHeight; }
function showNotice(text) { addMessage('assistant', text); }
function freeModel(m) { return m.id?.endsWith(':free') || (Number(m.pricing?.prompt) === 0 && Number(m.pricing?.completion) === 0); }

async function loadModels() {
 const select = $('modelSelect'); $('modelHint').textContent = 'Fetching currently available free models…';
 try {
  const response = await fetch('https://openrouter.ai/api/v1/models');
  if(!response.ok) throw new Error('Could not load model catalogue.');
  const data = await response.json();
  freeModels = (data.data || []).filter(freeModel).sort((a,b)=>(a.name||a.id).localeCompare(b.name||b.id));
  select.replaceChildren();
  if(!freeModels.length) throw new Error('No free models were listed right now.');
  freeModels.forEach(m => { const option=document.createElement('option'); option.value=m.id; option.textContent=(m.name||m.id)+' · FREE'; select.append(option); });
  const preferred = freeModels.find(m=>m.id.includes('llama')) || freeModels.find(m=>m.id.includes('gemma')) || freeModels[0];
  select.value = freeModels.some(m=>m.id===selectedModel) ? selectedModel : preferred.id;
  selectedModel = select.value; $('modelHint').textContent = freeModels.length+' free models found. Availability and rate limits depend on the provider.';
  $('modelBadge').textContent = 'FREE MODEL';
 } catch(error) { select.replaceChildren(new Option('Model list unavailable — retry','')); $('modelHint').textContent = error.message; }
}
$('refreshModels').addEventListener('click',loadModels);
$('settingsOpen').addEventListener('click',()=>{ $('apiKey').value=apiKey; dialog.showModal(); });
$('saveSettings').addEventListener('click',()=>{
 apiKey=$('apiKey').value.trim(); selectedModel=$('modelSelect').value; style=$('styleSelect').value;
 dialog.close();
 if(apiKey) showNotice('Shukriya! Connection settings save ho gayi hain. Ab farmaaiye, kis mauzu par guftagu karein?');
 else showNotice('Model select ho gaya hai. Chat shuru karne ke liye Settings mein apni OpenRouter API key add kar dijiye.');
});
$('clearChat').addEventListener('click',()=>{history=[];messagesEl.replaceChildren();const divider=document.createElement('div');divider.className='date-divider';divider.innerHTML='<span>NEW CONVERSATION</span>';messagesEl.append(divider);showNotice('Adaab! Nayi guftagu, nayi shuruaat. Bataaiye, aaj kya jaan-na chahenge?');});
$('suggestions').addEventListener('click',e=>{if(e.target.tagName==='BUTTON'){promptEl.value=e.target.textContent;form.requestSubmit();}});
promptEl.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();form.requestSubmit();}});
promptEl.addEventListener('input',()=>{promptEl.style.height='auto';promptEl.style.height=Math.min(promptEl.scrollHeight,110)+'px';});

async function requestModel(model, conversation) {
 const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
  method:'POST',
  headers:{'Authorization':'Bearer '+apiKey,'Content-Type':'application/json','HTTP-Referer':location.origin,'X-Title':'Mehfil AI'},
  body:JSON.stringify({model,messages:[{role:'system',content:systemPrompts[style]},...conversation],temperature:0.75,max_tokens:1100,provider:{allow_fallbacks:true}})
 });
 let data={};
 try { data=await response.json(); } catch { data={}; }
 if(!response.ok) {
  const error=new Error(data.error?.message || 'OpenRouter request failed (HTTP '+response.status+').');
  error.status=response.status; error.code=data.error?.code; throw error;
 }
 const answer=data.choices?.[0]?.message?.content;
 if(!answer) throw new Error('Model ne khaali jawab bheja. Doosra free model try kijiye.');
 return answer;
}

form.addEventListener('submit',async e=>{
 e.preventDefault(); const text=promptEl.value.trim(); if(!text||busy)return;
 if(!apiKey){dialog.showModal();$('apiKey').focus();return;}
 if(!selectedModel){showNotice('Maazrat, free model list abhi load nahi hui. Settings mein Refresh list dabaiye.');return;}
 addMessage('user',text); promptEl.value='';promptEl.style.height='auto';
 const conversation=[...history,{role:'user',content:text}]; history.push({role:'user',content:text}); setBusy(true);
 try {
  const alternatives=freeModels.map(m=>m.id).filter(id=>id!==selectedModel);
  const candidates=[selectedModel,...alternatives.slice(0,3)];
  let answer=null, lastError=null, usedModel=selectedModel;
  for(let i=0;i<candidates.length;i++){
   try { answer=await requestModel(candidates[i],conversation); usedModel=candidates[i]; break; }
   catch(error){
    lastError=error;
    if(error.status===401 || error.status===403 || error.status===402) break;
    if(error.status===400 && !/provider|temporar|unavailable|rate|capacity/i.test(error.message)) break;
   }
  }
  if(!answer) throw lastError || new Error('No free model could answer right now.');
  if(usedModel!==selectedModel){selectedModel=usedModel;$('modelSelect').value=usedModel;showNotice('Ek chhoti si model switch hui — ab guftagu jaari hai. 😊');}
  history.push({role:'assistant',content:answer}); addMessage('assistant',answer);
 } catch(error) {
  history.pop();
  let advice='Thodi der baad dobara try karein.';
  if(error.status===401) advice='API key invalid hai. OpenRouter se key dobara copy karke Settings mein paste karein.';
  else if(error.status===402) advice='OpenRouter account par usage/credits restriction ho sakti hai. Account limits check karein.';
  else if(error.status===403) advice='API key permissions ya model access restricted ho sakta hai. OpenRouter key settings check karein.';
  else if(error.status===429) advice='Free model ki rate limit hit ho gayi. Kuch der baad try karein.';
  else if(error.status>=500 || /provider returned error/i.test(error.message)) advice='Selected provider filhaal unavailable hai. Mehfil ne alternate free models bhi try kiye. Kuch der baad phir koshish karein.';
  showNotice('Haye, OpenRouter se jawab nahi aa saka.\n\nDetails: '+error.message+'\n\n'+advice+'\n\nAgar issue jaari rahe, Settings mein doosra free model select karein.');
 } finally {setBusy(false);promptEl.focus();}
});

function initOrb(){
 const canvas=$('orb'); if(!canvas || !window.WebGLRenderingContext)return;
 try {
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  const scene=new THREE.Scene(); const camera=new THREE.PerspectiveCamera(38,1,.1,100);camera.position.z=4.2;
  const group=new THREE.Group();scene.add(group);
  const geometry=new THREE.IcosahedronGeometry(1,4);
  const material=new THREE.MeshStandardMaterial({color:0x9b91ff,metalness:.65,roughness:.25,wireframe:false});
  const orb=new THREE.Mesh(geometry,material);group.add(orb);
  const wire=new THREE.Mesh(new THREE.IcosahedronGeometry(1.035,2),new THREE.MeshBasicMaterial({color:0xd6c6ff,wireframe:true,transparent:true,opacity:.16}));group.add(wire);
  scene.add(new THREE.PointLight(0xe7c68a,3,8));const light=new THREE.PointLight(0x766aff,4,8);light.position.set(-2,2,3);scene.add(light);
  const resize=()=>{const w=canvas.clientWidth||45,h=canvas.clientHeight||45;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};resize();
  const observer=new ResizeObserver(resize);observer.observe(canvas);
  const clock=new THREE.Clock();
  renderer.setAnimationLoop(()=>{const t=clock.getElapsedTime();group.rotation.y=t*.35;group.rotation.x=Math.sin(t*.45)*.18;const s=1+Math.sin(t*1.5)*.035;group.scale.setScalar(s);renderer.render(scene,camera);});
 }catch(e){canvas.style.background='radial-gradient(circle,#b8a9ff,#39345f 60%,transparent)';}
}
initOrb();
loadModels();