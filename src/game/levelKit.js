// Small helpers shared by the extra dispatch levels (night repo, flooded underpass,
// low bridge, trench). Kept apart from TowingGame.jsx so level work stays in its own files.
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};

// Plain mesh helpers. `T` is the three.js namespace handed in by the game.
export function kit(T,scene){
 const mats=new Map();
 const mat=(color,roughness=.85,metalness=.05,extra={})=>{
  const key=[color,roughness,metalness,JSON.stringify(extra)].join('|');
  if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({color,roughness,metalness,...extra}));
  return mats.get(key);
 };
 const make=(name,geo,m,x,y,z,parent=scene)=>{const o=new T.Mesh(geo,m);o.name=name;o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;};
 const box=(name,d,p,color,parent=scene,extra)=>make(name,new T.BoxGeometry(...d),typeof color==='number'?mat(color,.85,.05,extra):color,...p,parent);
 const flat=(name,d,p,color)=>{const o=box(name,d,p,color);o.castShadow=false;return o;};
 return {mat,make,box,flat};
}

// A simple parked car for scenery (the real casualty is built by the game).
export function sceneryCar(T,scene,{x,z,yaw=0,color=0x6a7b88,name='stalled car'}){
 const {box,make,mat}=kit(T,scene);
 const g=new T.Group();g.name=name;g.position.set(x,0,z);g.rotation.y=-yaw;scene.add(g);
 box(name+' body',[1.8,.62,4.3],[0,.72,0],color,g);
 box(name+' cabin',[1.55,.55,2.2],[0,1.28,.2],mat(0x1d252b,.3,.2),g);
 for(const sx of [-.9,.9])for(const sz of [-1.45,1.45]){
  const w=make(name+' wheel',new T.CylinderGeometry(.38,.38,.26,14),mat(0x202325,.95),sx,.38,sz,g);w.rotation.z=Math.PI/2;
 }
 return g;
}

// On-screen readout owned by a level. A plain DOM box inside the scene host, so it
// needs no React state and is removed by dispose().
export function createLevelHud(host){
 const el=document.createElement('div');
 el.setAttribute('data-extra-level-hud','1');
 el.style.cssText='position:absolute;z-index:3;left:12px;top:calc(64px + env(safe-area-inset-top));width:min(210px,46vw);padding:7px 9px;border-radius:10px;background:rgba(10,15,20,.82);border:1px solid rgba(255,255,255,.16);color:#e9eef2;font:700 10px/1.35 Inter,system-ui,Arial,sans-serif;letter-spacing:.3px;pointer-events:none;display:flex;flex-direction:column;gap:5px';
 const title=document.createElement('div');title.style.cssText='font-size:9px;letter-spacing:1.4px;color:#e6b84f';
 const lines=document.createElement('div');lines.style.cssText='display:flex;flex-direction:column;gap:3px';
 const bars=document.createElement('div');bars.style.cssText='display:flex;flex-direction:column;gap:4px';
 // Compact button row inside the readout (short labels), so nothing covers the game controls.
 const buttons=document.createElement('div');buttons.setAttribute('data-extra-level-buttons','1');
 buttons.style.cssText='display:flex;gap:4px;pointer-events:auto';
 el.append(title,lines,bars,buttons);host.appendChild(el);
 let lastKey='';
 const bar=(label,color)=>{
  const row=document.createElement('div'),text=document.createElement('div'),track=document.createElement('div'),fill=document.createElement('div');
  row.style.cssText='display:flex;align-items:center;gap:6px';
  text.style.cssText='flex:0 0 92px;font-size:8px;color:#b9c4cc;letter-spacing:.5px;white-space:nowrap;overflow:hidden';
  track.style.cssText='flex:1;height:7px;border-radius:4px;background:rgba(255,255,255,.14);overflow:hidden';
  fill.style.cssText='height:100%;width:0;background:'+color+';transition:width .15s';
  track.appendChild(fill);row.append(text,track);bars.appendChild(row);
  return {set(fraction,note='',nextColor){fill.style.width=(clamp(fraction,0,1)*100).toFixed(0)+'%';if(nextColor)fill.style.background=nextColor;text.textContent=label+(note?' • '+note:'');}};
 };
 const button=(label,onClick)=>{
  const b=document.createElement('button');b.type='button';b.textContent=label;
  b.style.cssText='border:1px solid rgba(255,255,255,.25);background:#b77c1d;color:#fff;border-radius:8px;font:800 10px Inter,system-ui,Arial,sans-serif;letter-spacing:.5px;padding:6px 0;flex:1;min-height:34px;touch-action:manipulation';
  b.addEventListener('click',onClick);buttons.appendChild(b);return b;
 };
 return {el,bar,button,
  set(heading,textLines){
   const key=heading+'\n'+textLines.join('\n');if(key===lastKey)return;lastKey=key;
   title.textContent=heading;lines.replaceChildren(...textLines.map(t=>{const d=document.createElement('div');d.textContent=t;return d;}));},
  // Hide while the game menu is open so the readout never covers it.
  syncMenu(){el.style.display=host.parentElement?.classList.contains('menu-active')?'none':'flex';},
  dispose(){el.remove();}};
}
