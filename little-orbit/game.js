'use strict'
const $=s=>document.querySelector(s), canvas=$('canvas'), c=canvas.getContext('2d',{alpha:false}), controls=$('#controls')
const TAU=Math.PI*2,{min,max,sin,cos}=Math
const data=[
// Name, invitation, discovery, question, target on the illustrated disk, approximate diameter in km
['Mercury','Can you spot a crater?','Mercury is the smallest planet and the closest to the Sun.','Which planet is closest to the Sun?',.39,.68,4879],
['Venus','Touch the golden clouds!','Thick clouds cover Venus. It is the hottest planet.','Which planet is the hottest?',.48,.46,12104],
['Earth','Can you find the ocean?','Earth is our home. Water covers most of its surface.','Where do we live?',.26,.55,12742],
['Mars','Find a polar ice cap!','Mars has rusty red dust and ice at its poles.','Which one is the red planet?',.5,.07,6779],
['Jupiter','Find the Great Red Spot!','The Great Red Spot is a giant storm on Jupiter, our biggest planet.','Which planet has the Great Red Spot?',.65,.67,139820],
['Saturn','Can you touch a ring?','Saturn has wide rings made of countless pieces of ice and rock.','Which planet has big bright rings?',1.25,.62,116460],
['Uranus','Tap the pale blue planet!','Uranus spins on its side, like a rolling ball.','Which planet spins on its side?',.5,.5,50724],
['Neptune','Find the dark storm!','Neptune is the farthest planet from the Sun. Its winds are very fast.','Which planet is farthest from the Sun?',.68,.46,49244],
['Ceres','Find the bright spots!','Those bright spots are salts. Ceres lives in the asteroid belt between Mars and Jupiter.','Which dwarf planet lives between Mars and Jupiter?',.54,.41,940],
['Pluto','Can you find the heart?','That bright heart is made of ice. Pluto has five moons!','Which dwarf planet has an icy heart?',.63,.52,2377],
['Haumea','Touch the long icy world!','Haumea spins so fast that it is stretched out like a football. It has a ring too!','Which dwarf planet is shaped like a football?',.5,.5,1595],
['Makemake','Touch the red dwarf planet!','Makemake is a little reddish world far beyond Neptune. It has a moon.','Which little red world is Makemake?',.5,.5,1430],
['Eris','Tap the icy white world!','Eris is a very cold dwarf planet. Its moon is called Dysnomia.','Which dwarf planet has a moon called Dysnomia?',.5,.5,2326],
['Sun','Touch the glowing star!','The Sun is our very own star. It gives Earth light and warmth.','Which one is a star?',.5,.5,1392700],
['Moon','Find a dark patch!','The dark patches are ancient lava plains. The Moon travels around Earth.','Which world goes around Earth?',.35,.43,3475]]
const names=data.map(a=>a[0]), groups=[[0,1,2,3,4,5,6,7],[8,9,10,11,12],[13,14]]
const groupTitles=['Planets','Dwarf Planets','Sun & Moon']
const group=i=>i<8?0:i<13?1:2
const gold='#ffdc30',ice='#80edff',navy='#081948'
let W,H,P,U,T=0,mode='home',id=5,category=0,hint=false,found=false,voice=true,question='',stamp=0,earned=[],audio,melody=0
let hit=[],active=-1,ready=false,task=0,choices=[],answer=-1,wrong=-1,order=[],sorted=[],stars=[],ship,goal,moving=false,flightCount=0,arrived=false
try{earned=JSON.parse(localStorage.getItem('orbit-stickers')||'[]');if(!Array.isArray(earned))earned=[]}catch{}
const image=src=>new Promise((resolve,reject)=>{let a=new Image();a.onload=()=>resolve(a);a.onerror=reject;a.src=src})
let sky,worlds,crew
function atlas(img,n){
 return Array.from({length:n*n},(_,i)=>{
 const a=document.createElement('canvas'),s=a.width=a.height=Math.floor(img.width/n),p=a.getContext('2d')
 p.drawImage(img,i%n*s,Math.floor(i/n)*s,s,s,0,0,s,s)
 if(n===4){
  p.globalCompositeOperation='destination-in';p.beginPath();p.arc(s*.5,s*.5,s*.44,0,TAU);p.fill()
 }else{
  const raw=p.getImageData(0,0,s,s),v=raw.data
  for(let k=0;k<v.length;k+=4){let light=max(v[k],v[k+1],v[k+2]);v[k+3]=min(255,light*9)}
  p.putImageData(raw,0,0)
 }
 return a})
}
function resize(){
 let rect=canvas.getBoundingClientRect(),r=rect.width/rect.height
 if(!r||!isFinite(r))return
 P=r<.96;U=P?480:720
 W=P?480:720*r;H=P?480/r:720
 let d=min(2,window.devicePixelRatio||1)
 canvas.width=Math.round(rect.width*d);canvas.height=Math.round(rect.height*d)
 c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
 if(mode==='flight')layoutFlight()
 if(ready)paint()
}
function sound(m,l=.38,vol=.09,delay=0){
 if(!audio||!voice||document.hidden)return
 let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay
 o.frequency.value=440*2**((m-69)/12);g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(vol,t+.025);g.gain.exponentialRampToValueAtTime(.00001,t+l)
 o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+l+.02)
}
function unlock(){
 if(!voice)return
 try{if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)()
 setInterval(()=>{if(!voice||document.hidden||audio.state!=='running')return
 let m=[60,67,72,76,62,69,74,0,57,64,69,72,53,60,67,0][melody++%16];if(m)sound(m,1.9,.021)},630)}
 audio.resume().catch(()=>{})}catch{}
}
function say(s){
 question=s
 if(!('speechSynthesis' in window))return
 speechSynthesis.cancel()
 if(!voice)return
 const msg=new SpeechSynthesisUtterance(s.replaceAll('Makemake','Mah keh mah keh').replaceAll('Haumea','How may ah'))
 msg.lang='en-US';msg.rate=.86;msg.pitch=1.09
 const en=speechSynthesis.getVoices().find(v=>v.lang==='en-US'&&v.localService)
 if(en)msg.voice=en
 speechSynthesis.speak(msg)
}
function cheer(){stamp=T;[72,76,79,84].forEach((m,i)=>sound(m,.55,.09,i*.115))}
function award(i){if(!earned.includes(i)){earned.push(i);try{localStorage.setItem('orbit-stickers',JSON.stringify(earned))}catch{}}}
function go(next,words){
 dragging=false;mode=next;hint=found=false;wrong=-1;stamp=-10;active=-1
 say(words);paint()
}
function home(){go('home','Little Orbit! Choose a mission.')}
function gallery(g){
 category=g;go('gallery',groupTitles[g]+'. Pick a world to explore!')
}
function visit(i){id=i;category=group(id);go('visit',names[id]+'. '+data[id][1])}
function roundRect(x,y,w,h,r,fill,stroke,l=2){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
 if(stroke){c.lineWidth=l;c.strokeStyle=stroke;c.stroke()}
}
function gradient(y,h,...palette){let g=c.createLinearGradient(0,y,0,y+h);palette.forEach((v,i)=>g.addColorStop(i/(palette.length-1),v));return g}
function disk(x,y,r,f){c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
function glow(x,y,r,f){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,f);g.addColorStop(1,'#00000000');disk(x,y,r,g)}
function label(str,x,y,size,color='white',limit=W*.96,outline=true){
 c.save();c.textAlign='center';c.textBaseline='middle';c.font='900 '+size+'px Orbit,ui-rounded,"Arial Rounded MT Bold",system-ui,sans-serif'
 if(outline){c.strokeStyle='#041331';c.lineJoin='round';c.lineWidth=size*.14;c.strokeText(str,x,y,limit)}
 c.lineWidth=size*.031;c.strokeStyle=color;c.strokeText(str,x,y,limit);c.fillStyle=color;c.fillText(str,x,y,limit);c.restore()
}
function wrap(str,x,y,w,font){
 c.font='900 '+font+'px Orbit,system-ui'
 const lines=['']
 for(const part of str.split(' ')){const line=lines.at(-1)+' '+part;if(c.measureText(line).width>w)lines.push(part);else lines[lines.length-1]=line.trim()}
 lines.forEach((l,i)=>label(l,x,y+(i-(lines.length-1)/2)*font*1.22,font,'white',w))
}
function icon(i,x,y,s){c.drawImage(crew[i],x-s/2,y-s/2,s,s)}
function planet(i,x,y,s,tilt=0){
 c.save();c.translate(x,y);c.rotate(tilt)
 if(i===5||i===10){
  c.rotate(i===5?.18:-.26)
  const rings=front=>{
   c.save();c.scale(1,.215)
   const colors=['#443123','#bd976a','#fae6ab','#bca181','#8f795c','#efd4a5']
   for(let j=0;j<(i===10?2:68);j++){
    if(j>=44&&j<=47)continue
    c.beginPath();c.arc(0,0,s*((i===10?.73:.616)+j*.0067),front?0:Math.PI,front?Math.PI:TAU)
    c.strokeStyle=i===10?'#dce6f6':colors[(j*19+Math.floor(j/3))%6];c.lineWidth=s*.008;c.globalAlpha=j<8?.5:.95;c.stroke()
   }
   c.restore()
  }
  rings(false);c.drawImage(worlds[i],-s*.568,-s*(i===10?.29:.535),s*1.136,s*(i===10?.58:1.07));rings(true)
 }else{
  if(i===13)glow(0,0,s*.86,'#ff7600ee')
  c.shadowColor=i===13?'#ff8b20':i===2?'#4ed5ff':'#83aff7aa';c.shadowBlur=min(17,s*.085)
  c.drawImage(worlds[i],-s*.568,-s*.568,s*1.136,s*1.136)
 }
 c.restore()
}
function zone(name,x,y,w,h,fn,round=false){hit.push({name,x,y,w,h,fn,round})}
function button(name,x,y,w,h,fn,yellow=false,txt=name){
 const r=h/2
 c.save();c.translate(x,y)
 c.shadowBlur=yellow?19:10;c.shadowColor=yellow?'#ffb30099':'#00c7ff88'
 roundRect(-w/2,-r+4,w,h,r,yellow?'#c16b00':'#081749');c.shadowBlur=0
 roundRect(-w/2,-r,w,h,r,yellow?gradient(-r,h,'#fffaae','#ffdb00','#ffbc00'):gradient(-r,h,'#205eb7','#102f80','#061746'),yellow?'#fffbd1':'#50e7ff',3)
 roundRect(-w/2+6,-r+4,w-12,h*.4,r*.75,gradient(-r,h*.45,'#ffffff3a','#fff0'))
 if(txt)label(txt,0,0,min(h*.52,w*.178),yellow?navy:'white',w-h*.5,false)
 c.restore();zone(name,x,y,w,h,fn)
}
const paths={home:'M-16 -2 L0 -16 16 -2 12 -2 12 13 4 13 4 3 -4 3 -4 13 -12 13 -12 -2Z',back:'M-17 0 -2 -15 3 -10 -4 -3 16 -3 16 3 -4 3 3 10 -2 15Z',sound:'M-17 -6 -10 -6 0 -15 0 15 -10 6 -17 6Z',mute:'M-17 -6 -10 -6 0 -15 0 15 -10 6 -17 6Z',help:'M-6 7 Q-6 4 -10 0 A12 12 0 1 1 10 0 Q6 4 6 7Z M-5 10H5V14H-5Z',play:'M-9 -16 16 0 -9 16Z'}
function circle(type,name,x,y,fn,s=P?58:68){
 button(name,x,y,s,s,fn,false,'');c.save();c.translate(x,y);c.scale(s/52,s/52);c.fillStyle='white';c.fill(new Path2D(paths[type]))
 c.strokeStyle='white';c.lineWidth=3.3;c.lineCap='round'
 if(type==='sound')for(let r of [8,15]){c.beginPath();c.arc(-1,0,r,-.85,.85);c.stroke()}
 if(type==='mute')c.stroke(new Path2D('M5 -5L14 5 M5 5L14 -5'))
 c.restore()
}
function header(title,back=home){
 const y=P?44:54
 circle(back===home?'home':'back',back===home?'Home':'Back',y,y,back)
 label(title,W/2,y,P?34:46,'white',W-y*4)
 circle(voice?'sound':'mute',voice?'Mute':'Sound on',W-y,y,()=>{voice=!voice;if(voice)unlock();else audio?.suspend();say(question)})
}
function listen(x,y){circle('sound','Listen again',x,y,()=>{voice=true;unlock();say(question)},P?56:64)}
function background(){
 let f=max(W/sky.width,H/sky.height)
 c.drawImage(sky,(W-f*sky.width)/2,(H-f*sky.height)/2,sky.width*f,sky.height*f)
 for(let i=1;i<45;i++){let x=i*347.16%W,y=i*173.7%H,r=1.1+sin(T*1.8+i)
 disk(x,y,r,'#efffffcd');if(i%6===0){glow(x,y,r*9,'#52beff99');c.fillStyle='#fffd';c.fillRect(x-4*r,y-.5,8*r,1);c.fillRect(x-.5,y-4*r,1,8*r)}}
}
function welcome(){
 const h=P?44:54
 circle('home','Kane’s World',h,h,()=>location.href='../kanes-world/')
 circle(voice?'sound':'mute',voice?'Mute':'Sound on',W-h,h,()=>{voice=!voice;if(voice){unlock();say('Welcome to Little Orbit!')}else{audio?.suspend();say('')}})
 label('Little Orbit',W/2,h+4,P?51:76,gradient(10,78,'#fff','#e2faff','#89deff'),W-h*4)
 const sy=H*.341,sz=min(H*.395,W*.398)
 glow(W*.73,sy,sz,'#284bb86b')
 planet(5,W*.644,sy,sz)
 icon(1,W*.219,H*.412+6*sin(2*T),min(W*.403,H*.41))
 for(let i=0;i<3;i++)icon(2,W*(.382+i*.048),H*(.356-.028*i)+3*sin(T*2+i),min(W*.053,H*.055)-i*3)
 button('Fly to Saturn',W*.5,H*.59,P?298:360,min(79,H*.101),()=>fly(5),true,'Fly to Saturn!')
 const entries=[['Planets',2,()=>gallery(0)],['Dwarf Planets',9,()=>gallery(1)],['Sun & Moon',13,()=>gallery(2)],['Quiz',-1,quiz],['In order',-2,()=>sortStart(0)],['Stickers',-3,album]]
 entries.forEach(([txt,i,fn],k)=>{
  const count=P?3:6,bw=W*.955/count,x=W*.0225+bw*(k%count+.5),y=P?H*(.727+.157*Math.floor(k/3)):H*.802
  const s=min(bw*.59,H*(P?.089:.14))
  if(i>=0){planet(i,x,y,s);if(i===13)planet(14,x+s*.37,y+s*.19,s*.47)}
  if(i===-1)icon(0,x,y,s*1.35)
  if(i===-2)[3,2,4].forEach((a,b)=>planet(a,x+(b-1)*s*.41,y-(b-1)*s*.19,s*(.33+b*.13)))
  if(i===-3)icon(2,x,y,s*1.09)
  label(txt,x,y+s*.74+6,min(26,bw*.146,H*.032),'white',bw*.91)
  zone(txt,x,y+s*.19,bw*.99,s*1.71,fn)
 })
}
function galleryView(){
 header(groupTitles[category])
 const list=groups[category],area=H-(P?175:205),rows=category===0?(P?4:2):category===1?(P?3:2):P?2:1
 let k=0
 for(let row=0;row<rows;row++){
  const num=category===0?8/rows:category===1?(P?[2,2,1]:[2,3])[row]:2/rows
  const w=W/(num+(num===1?.55:.18)),h=area/rows
  for(let col=0;col<num;col++){
   let i=list[k++],x=W/2+w*(col-(num-1)/2),y=(P?87:104)+h*(row+.415),s=min(w*.67,h*.68)
   planet(i,x,y,s*(i===5?.69:i===10?.73:1))
   label(names[i],x,y+s*.5+17,min(P?25:32,h*.185),'white',w*.93)
   if(earned.includes(i))icon(2,x+s*.36,y-s*.33,min(s*.36,42))
   zone(names[i],x,y+h*.08,w*.98,h*.99,()=>visit(i))
  }
 }
 const y=H-(P?45:53)
 if(category===0)button('Solar System',W*.235,y,W*.41,59,()=>go('map','Our solar system! Tap a planet to visit it.'),false,'Solar System')
 else button('Other worlds',W*.235,y,W*.41,59,()=>gallery((category+1)%3),false,groupTitles[(category+1)%3])
 button('Play quiz',W*.756,y,W*.39,59,()=>quiz(category),true,'Quiz')
}
function inspect(){
 header(names[id],()=>gallery(category))
 const [,ask,fact,,dx,dy]=data[id],ring=id===5||id===10
 const x=W*(P?.5:.302),y=H*(P?.421:.509),s=P?min(W*(ring?.48:.795),H*.406):min(W*(ring?.276:.466),H*.6)
 const rx=P?W/2:W*.766
 const q=found?fact:ask
 const fs=P?min(26,H*.033):30
 wrap(q,rx,P?(found?H*.713:min(111,H*.17)):H*.30,P?W*.9:W*.402,fs)
 planet(id,x,y,s)
 if(id===9||id===2){
  let a=T*.31,r=s*.55
  planet(id===9?15:14,x+cos(a)*r,y+sin(a)*r,s*.10)
 }
 const tx=x+(dx-.5)*s,ty=y+(dy-.5)*s
 if(hint&&!found){
  const r=max(24,s*.102)*(1+.12*sin(T*5))
  glow(tx,ty,r*1.8,'#fff577c9');c.strokeStyle=gold;c.lineWidth=5;c.beginPath();c.arc(tx,ty,r,0,TAU);c.stroke()
 }
 if(!found){
  zone('Find the feature',x,y,s*(ring?2.16:1.04),s*1.06,(a,b)=>{
   const u=(a-x)/s,v=(b-y)/s
   let good=Math.hypot(a-tx,b-ty)<max(30,s*(id===8?.143:.185))
   if(id===2)good=Math.hypot(u,v)<.48&&((u<-.08&&v>-.12)||u>.22||v>.24)
   if(id===5){const r=Math.hypot(u*cos(.18)+v*sin(.18),(v*cos(.18)-u*sin(.18))/.215);good=r>.46&&r<1.38&&(Math.abs(u)>.4||v>0)}
   if([1,6,10,11,12,13].includes(id))good=Math.hypot(u,v)<.52
   if(id===3)good=Math.abs(v)>.27
   if(id===0||id===14)good=Math.hypot(u,v)<.5
   if(good){found=true;award(id);cheer();say('You found it! '+fact)}
   else{hint=true;say('Look for the glowing circle. '+ask)}
  })
 }
 const low=P?H*.77:H*.596
 if(!found){
  icon(0,P?W*.215:rx-99,low+sin(T*2)*6,min(P?W*.36:155,H*.212))
  button('Hint',P?W*.66:rx+71,low,P?165:147,65,()=>{hint=true;say(ask)},true,'Hint')
 }else{icon(2,rx,P?H*.837:H*.565,66+5*sin(T*4))}
 const bottom=P?H-49:H*.827
 listen(P?54:rx-129,bottom)
 button('Fly to '+names[id],P?W*.497:rx,bottom,P?269:165,65,()=>fly(id),true,'Fly!')
 circle('play','Next world',P?W-54:rx+126,bottom,()=>visit((id+1)%15),P?56:64)
}
function layoutFlight(){
 const target=P?[W*.56,H*.231]:[W*.805,H*.42]
 goal={x:target[0],y:target[1]}
 const spots=P?[[.49,.73],[.73,.63],[.39,.55],[.23,.43],[.55,.37]]:[[.25,.693],[.354,.466],[.493,.592],[.59,.335],[.69,.448]]
 stars=spots.map(([x,y])=>({x:x*W,y:y*H}))
 ship={...(flightCount?stars[flightCount-1]:{x:W*.165,y:H*.81})};moving=false
}
function fly(i){id=i;flightCount=0;moving=arrived=false;layoutFlight();go('flight','Fly to '+names[i]+'! Tap the five stars.')}
function steer(a,b){
 if(arrived||mode!=='flight'||!stars.length)return
 goal={x:max(18,min(W-18,a)),y:max(90,min(H-24,b))};moving=true
}
let previous=0
function flight(){
 const dt=min(.05,T-previous);previous=T
 const x=P?W*.56:W*.805,y=P?H*.231:H*.42
 const r=P?min(H*.23,W*.49):min(W*.255,H*.42)
 planet(id,x,y,r*(id===5||id===10?.88:1))
 if(moving){
  let dx=goal.x-ship.x,dy=goal.y-ship.y,d=Math.hypot(dx,dy),v=min(d,dt*max(W,H)*.96)
  if(d>.1){ship.x+=dx*v/d;ship.y+=dy*v/d}
  if(d<1)moving=false
 }
 let size=P?65:72
 c.save();c.setLineDash([3,14]);c.strokeStyle='#ffed9a88';c.lineWidth=3;c.beginPath();c.moveTo(ship.x,ship.y)
 for(let i=flightCount;i<5;i++)c.lineTo(stars[i].x,stars[i].y)
 c.stroke();c.restore()
 if(flightCount<5){
  const next=stars.findIndex((a,k)=>k>=flightCount&&Math.hypot(ship.x-a.x,ship.y-a.y)<size*.74)
  if(next>flightCount)[stars[next],stars[flightCount]]=[stars[flightCount],stars[next]]
  const s=stars[flightCount]
  if(Math.hypot(ship.x-s.x,ship.y-s.y)<size*.74){
   sound(72+flightCount*2);flightCount++
   if(flightCount===5){arrived=true;goal={x,y};moving=true;cheer();say('We made it to '+names[id]+'!')}
  }
 }
 for(let i=flightCount;i<5;i++){
  const s=stars[i],k=i===flightCount
  if(k)glow(s.x,s.y,size,'#ffe51a99')
  icon(2,s.x,s.y,k?size+sin(T*5)*6:size*.74)
  zone('Star '+(i+1),s.x,s.y,size*1.35,size*1.35,()=>steer(s.x,s.y))
 }
 if(!arrived||moving)icon(1,ship.x,ship.y+sin(T*3)*4,P?128:186)
 header('Fly to '+names[id]+'!',()=>gallery(group(id)))
 if(arrived)button('Explore',W/2,H-65,min(W*.85,380),75,()=>visit(id),true,'Explore '+names[id])
 else{
  icon(2,W*.5-44,H-44,48);label(flightCount+'/5',W*.5+12,H-44,32)
  label('Tap the stars!',W*.5,H-91,24,ice)
 }
}
function shuffle(a){
 let out=[...a];for(let j=out.length-1;j>0;j--){let i=Math.floor(Math.random()*(j+1));[out[i],out[j]]=[out[j],out[i]]}return out
}
let pool=[],cycle=[],kind=0
function quiz(g=-1){
 pool=g===-1?names.map((_,i)=>i):groups[g]
 cycle=shuffle(pool);task=0;nextQuiz()
}
function nextQuiz(){
 if(!cycle.length)cycle=shuffle(pool)
 answer=cycle.pop()
 if(task%3===2&&pool.length>3){
  kind=2;choices=shuffle(pool.filter(i=>i<13)).slice(0,3)
  answer=choices.reduce((a,b)=>data[a][6]>data[b][6]?a:b)
 }else{
  kind=task%3
  const rest=pool.filter(i=>i!==answer&&!(answer===11&&i===3))
  choices=shuffle([answer,...shuffle(rest).slice(0,2)])
 }
 task++
 go('quiz',kind===2?'Which world is biggest?':kind===1?'Can you find '+names[answer]+'?':data[answer][3])
}
function quizView(){
 header('Space Quiz')
 const prompt=kind===2?'Which world is biggest?':kind===1?'Can you find '+names[answer]+'?':data[answer][3]
 wrap(found?'Yes! '+names[answer]+'!':prompt,W/2,H*.247,W*.91,P?27:37)
 choices.forEach((v,j)=>{
  const x=P&&choices.length===3?(j===2?W*.5:W*(.26+.48*j)):W/choices.length*(j+.5)
  const y=P&&choices.length===3?H*(j===2?.682:.439):H*.53
  let s=P?min(W*.335,H*.166):min(W*.247,H*.315)
  if(kind===2)s*=.52+.48*data[v][6]/data[answer][6]
  if(v===answer&&(hint||found))glow(x,y,s*.96,'#ffec4cdd')
  c.save();if(wrong===v)c.globalAlpha=.5
  planet(v,x,y,s*(v===5||v===10?.7:1))
  label(names[v],x,y+s*.5+18,P?22:31);c.restore()
  if(!found)zone(names[v],x,y,P?W*.425:W*.314,max(s*1.35,100),()=>{
   if(v===answer){found=true;cheer();say('Well done! '+names[v]+'. '+data[v][2]);award(v)}
   else{wrong=v;hint=true;say('That is '+names[v]+'. Try the glowing world!')}
  })
 })
 const y=H*.90
 listen(W*.17,y)
 button(found?'Next':'Hint',W*.52,y,min(W*.4,274),P?62:78,found?nextQuiz:()=>{hint=true;say(prompt)},true)
 icon(0,W*.856,y-6+4*sin(T*2),min(H*.18,W*.22))
}
function sortStart(g){
 category=g;order=shuffle(groups[g]);sorted=[]
 go('order','Start at the Sun. Tap '+names[groups[g][0]]+' first.')
}
function orderView(){
 header('From the Sun')
 const arr=groups[category],target=arr[sorted.length],total=arr.length
 const y=H*.255
 const pitch=W/(total+1.3)
 planet(13,pitch*.51,y,pitch*.74)
 for(let j=0;j<total;j++){
  const x=pitch*(j+1.62)
  disk(x,y,pitch*.432,'#144979');disk(x,y,pitch*.393,'#071433')
  if(j<sorted.length){planet(sorted[j],x,y,pitch*(sorted[j]===5?.49:.76))}
  else label(j+1+'',x,y,pitch*.45,j===sorted.length?gold:ice)
 }
 const title=found?'You did it!':(sorted.length?'Next: ':'First: ')+names[target]
 label(title,W/2,H*.393,P?31:40,found?gold:'white')
 order.forEach((v,j)=>{
  const count=category===1?3:4,x=W/count*(j%count+.5),y=H*(j<count?.537:.733)
  const s=min(W/count*.675,H*.13)
  if(sorted.includes(v))return
  if(hint&&v===target)glow(x,y,s,'#ffdd20cf')
  planet(v,x,y,s*(v===5||v===10?.69:1))
  label(names[v],x,y+s*.5+14,min(P?19:24,W/count*.18))
  zone(names[v],x,y,W/count*.97,H*.189,()=>{
   if(v!==target){say('That is '+names[v]+'. Find '+names[target]+'.');hint=true;return}
   sorted.push(v);hint=false;sound(64+sorted.length*2)
   if(sorted.length===total){found=true;cheer();say('Amazing! You put them in order from the Sun.')}
   else say('Yes! Next, tap '+names[arr[sorted.length]]+'.')
  })
 })
 const bottom=H*.91
 button(category?'Planets':'Dwarf Planets',W*.284,bottom,W*.458,60,()=>sortStart(1-category))
 button(found?'Again':'Hint',W*.765,bottom,W*.34,60,found?()=>sortStart(category):()=>{hint=true;say(title)},true)
}
function album(){go('album','Your sticker book. Find a feature or solve a quiz to collect each world!')}
function book(){
 header('My Stickers')
 const cols=P?3:5,rows=15/cols,h=(H-178)/rows,w=W/cols
 for(let i=0;i<15;i++){
  const x=w*(i%cols+.5),y=93+h*(Math.floor(i/cols)+.416),s=min(w*.64,h*.62)
  const got=earned.includes(i)
  if(got)glow(x,y,s,'#008aff99')
  c.save();c.globalAlpha=got?1:.4;planet(i,x,y,s*(i===5||i===10?.68:1));c.restore()
  if(got)icon(2,x+s*.35,y-s*.29,s*.4)
  label(names[i],x,y+s*.5+13,min(23,h*.19))
  zone(names[i],x,y+h*.08,w*.94,h*.98,()=>visit(i))
 }
 icon(2,W*.5-61,H-42,55);label(earned.length+' / 15',W*.5+20,H-42,33,gold)
}
let angle=0,spin=true
function mapView(){
 header('Solar System',()=>gallery(0))
 const cx=W*.5,cy=H*.49,r=min(W*.445,H*.368),ry=min(H*.35,W*.59)
 const pitch=ry/r,rad=[.23,.33,.43,.53,.66,.78,.9,1]
 const locations=[],incline=P?.28:.49
 for(let i=0;i<8;i++){
  const a=angle+[.2,2,4.1,5.24,2.88,.8,4.76,3.8][i],d=rad[i]
  c.strokeStyle='#89baff76';c.lineWidth=1.5;c.beginPath();c.ellipse(cx,cy,r*d,r*d*pitch,0,0,TAU);c.stroke()
  const z=sin(a)*d*incline
  locations.push({i,z,x:cx+r*d*cos(a),y:cy+ry*d*sin(a),s:[.093,.138,.143,.11,.24,.135,.156,.155][i]*r*(1+z*.44)})
 }
 locations.push({i:13,z:0,x:cx,y:cy,s:r*.316})
 locations.sort((a,b)=>a.z-b.z)
 for(const p of locations){
  planet(p.i,p.x,p.y,p.s)
  const size=max(p.s*1.25,54)
  zone(names[p.i],p.x,p.y,size,size,()=>visit(p.i))
 }
 label('Sizes and orbits are for play',W/2,H-103,P?16:18,ice)
 button('Turn left',W*.18,H-48,110,58,()=>{angle-=.45;spin=false},false,'Left')
 button(spin?'Pause':'Spin',W*.5,H-48,min(204,W*.337),59,()=>spin=!spin,true)
 button('Turn right',W*.82,H-48,110,58,()=>{angle+=.45;spin=false},false,'Right')
}

let actions=''
function paint(){
 hit=[];background()
 ;({home:welcome,map:mapView,gallery:galleryView,visit:inspect,flight,quiz:quizView,order:orderView,album:book})[mode]()
 if(T-stamp<1.6){
  const k=(T-stamp)/1.6
  c.save();c.globalAlpha=1-k
  for(let i=0;i<21;i++)icon(2,W/2+cos(i*2.4)*W*k*.65,H/2+sin(i*2.4)*H*k*.5+H*(k*k*.55-k*.36),23+i%4*7)
  c.restore()
 }
 const key=[mode,W,H,...hit.map(h=>h.name)].join('|')
 if(key!==actions){
  actions=key;controls.replaceChildren()
  hit.forEach((a,i)=>{
   const b=document.createElement('button');b.setAttribute('aria-label',a.name)
   b.style.cssText='left:'+100*(a.x-a.w/2)/W+'%;top:'+100*(a.y-a.h/2)/H+'%;width:'+100*a.w/W+'%;height:'+100*a.h/H+'%'
   b.onclick=e=>{if(e.detail===0&&hit[i]){unlock();hit[i].fn(hit[i].x,hit[i].y);paint()}}
   controls.append(b)
  })
 }
}
function point(e){let r=controls.getBoundingClientRect();return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]}
let dragging=false
controls.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 unlock()
 const [x,y]=point(e)
 const a=hit.slice().reverse().find(h=>Math.abs(x-h.x)<=h.w/2&&Math.abs(y-h.y)<=h.h/2)
 if(mode==='flight'&&!arrived&&y>95){dragging=true;controls.setPointerCapture(e.pointerId)}
 if(a){sound(76,.1,.036);a.fn(x,y);paint()}else if(dragging)steer(x,y)
}
controls.onpointermove=e=>{if(dragging&&e.isPrimary)steer(...point(e))}
controls.onpointerup=controls.onpointercancel=controls.onlostpointercapture=()=>dragging=false
document.addEventListener('touchend',()=>{if(voice&&audio?.state!=='running')unlock()},{passive:true})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){audio?.suspend();window.speechSynthesis?.cancel()}
 else if(voice)audio?.resume().catch(()=>{})
})
window.addEventListener('resize',resize)
window.addEventListener('keydown',e=>{if(e.key==='Escape')home()})
let last=0
function loop(ms){
 if(ms-last>=(mode==='flight'?15:33)){if(mode==='map'&&spin)angle+=min(70,ms-last)*.00014
 T=ms*.001;last=ms;paint()}
 requestAnimationFrame(loop)
}
Promise.all([image(skyImage),image(worldsImage),image(crewImage),image(plutoImage)]).then(([bg,a,b,pluto])=>{
 sky=bg;worlds=atlas(a,4);crew=atlas(b,2)
 const detail=document.createElement('canvas');detail.width=detail.height=750
 const dc=detail.getContext('2d');dc.beginPath();dc.arc(375,375,329,0,TAU);dc.clip();dc.drawImage(pluto,45,45,660,660);worlds[9]=detail
 ready=true;resize();$('#loading').remove();requestAnimationFrame(loop)
}).catch(e=>{$('#loading').textContent='Please reload Little Orbit';console.error(e)})
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{})
