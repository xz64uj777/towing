// Level 12. Long school bus, nose-down in a mountain snowbank.
// Both rotator lines have to take weight. One lead is enough to swing the bus.
export const LEVEL=12;
export const BUS_MASS=12;
export const BUS={x:4.4,z:-102,yaw:Math.PI/2,roll:.2,span:2.2};
export const GOAL={x:-1.6,z:-102,r:3.3};
export const START={x:-2.4,z:-118};
export const FAIL_X=10.2;
const BOUNDS={minX:-14,maxX:18,minZ:-132,maxZ:-62};
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export function height(x,z){
 const drop=smooth(5.5,12,x)*3.1;
 const crown=(1-smooth(0,4.5,Math.abs(Math.min(x,3))))*.05;
 return .16+crown-drop+.03*Math.sin((z+100)*.04);
}
export function gradeAt(x,z){
 const h=.25;
 return {x:(height(x+h,z)-height(x-h,z))/(2*h),z:(height(x,z+h)-height(x,z-h))/(2*h)};
}
export function surface(x){
 if(x<2.3&&x>-7)return {name:'PAVEMENT',traction:.9,lateralGrip:.88,drag:.42,depth:0};
 if(x<4.6)return {name:'PACKED SNOW',traction:.5,lateralGrip:.48,drag:1.25,depth:0};
 return {name:'SNOWBANK',traction:.32,lateralGrip:.3,drag:1.85,depth:0};
}
export const job={
 name:'Bus in a Snowbank',level:LEVEL,x:BUS.x,z:BUS.z,yaw:BUS.yaw,roll:BUS.roll,
 pay:5200,kind:'heavy',truck:'rotator',weight:BUS_MASS,vehicle:'delivery',color:0xf0c53a,scale:1.05,span:BUS.span,
 brief:'A school bus is nose-down in the snowbank with its tail still on the mountain road. Rig both rotator lines and bring it back onto the pavement. One line swings it; sliding farther down the bank fails the call.'
};
export const site={kind:'snowbank',sky:0xd7e4ee,hideDepot:true,start:START,goals:[GOAL],bounds:BOUNDS};
const inBay=(pos,roll)=>Math.abs(roll)<.28&&Math.hypot(pos.x-GOAL.x,pos.z-GOAL.z)<GOAL.r;
export function recoveryReady(primary,_secondary,late){
 return !!late&&!late.failed&&late.lines[0]&&late.lines[1]&&Math.abs(late.pitch)<.2&&inBay(primary.pos,primary.roll);
}
const FRONT_AXLE=3.45,REAR_AXLE=3.25;
export function restingPitch(x,z,yaw){
 const dx=Math.sin(yaw),dz=-Math.cos(yaw);
 const front=height(x+FRONT_AXLE*dx,z+FRONT_AXLE*dz);
 const rear=height(x-REAR_AXLE*dx,z-REAR_AXLE*dz);
 return Math.atan2(front-rear,FRONT_AXLE+REAR_AXLE);
}
export function createState(){return {pitch:restingPitch(BUS.x,BUS.z,BUS.yaw),pitchVel:0,lines:[false,false],rigNote:false,failed:false};}
export function step(s,dt,input={}){
 const state=s.late;if(!state||state.failed)return {};
 const loads=input.loads??[];
 for(let i=0;i<2;i++)if(loads[i]?.motor>0&&loads[i].tension>=1000)state.lines[i]=true;
 const grade=restingPitch(s.pickPos.x,s.pickPos.z,s.pickYaw);
 const lift=Math.min(42000,Math.max(0,input.upward??0))/42000;
 const target=grade+lift*.16;
 const onRoad=s.pickPos.x<2.3&&s.pickPos.x>-7;
 const acc=(target-state.pitch)*6;
 state.pitchVel=Math.max(-.8,Math.min(.8,(state.pitchVel+acc*dt)*Math.exp(-4.5*dt)));
 state.pitch=Math.max(-1.15,Math.min(.45,state.pitch+state.pitchVel*dt));
 if(s.pickPos.x>FAIL_X){state.failed=true;return {fail:'RECOVERY FAILED: The bus slid off the mountain road. MENU → RESTART JOB.'};}
 if((!state.lines[0]||!state.lines[1])&&!state.rigNote&&onRoad&&Math.abs(state.pitch)<.25&&inBay(s.pickPos,s.pickRoll??0)){
  state.rigNote=true;return {notice:'BOTH LINES NEED LOAD. A single lead will swing this bus.'};
 }
 return {};
}
function material(T,color,roughness=.9,metalness=.03){return new T.MeshStandardMaterial({color,roughness,metalness});}
function addBox(T,scene,name,size,pos,mat){
 const mesh=new T.Mesh(new T.BoxGeometry(...size),mat);
 mesh.name=name;mesh.position.set(pos[0],pos[1],pos[2]);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;
}
export function dress(T,bus){
 bus.userData.body.visible=false;
 const yellow=material(T,0xf0c53a,.62,.08),black=material(T,0x1c2124,.5,.2),red=material(T,0xb4332c,.5,.1);
 addBox(T,bus,'school bus body',[2.28,1.85,8.7],[0,2.12,0],yellow);
 for(let z=-3.1;z<=3.2;z+=1.05)for(const side of [-1,1])addBox(T,bus,'school bus window',[.06,.52,.78],[side*1.16,2.35,z],black);
 addBox(T,bus,'school bus rub rail',[2.34,.1,8.5],[0,1.35,0],black);
 addBox(T,bus,'school bus stop lamp',[.2,.16,.16],[0,3.12,-4.15],red);
 const scale=bus.userData.scale;
 const archRadius=.48*scale+.055,axleY=.62*scale,skirtBottom=.45,skirtTop=1.22;
 const axles=[-FRONT_AXLE,REAR_AXLE];
 const sideProfile=new T.Shape();
 sideProfile.moveTo(-4.35,skirtTop);
 sideProfile.lineTo(-4.35,skirtBottom);
 for(const axle of axles){
  sideProfile.lineTo(axle-archRadius,skirtBottom);
  sideProfile.lineTo(axle-archRadius,axleY);
  sideProfile.absarc(axle,axleY,archRadius,Math.PI,0,true);
  sideProfile.lineTo(axle+archRadius,skirtBottom);
 }
 sideProfile.lineTo(4.35,skirtBottom);
 sideProfile.lineTo(4.35,skirtTop);
 sideProfile.closePath();
 const geometry=new T.ExtrudeGeometry(sideProfile,{depth:.065,bevelEnabled:false,curveSegments:16});
 geometry.rotateY(-Math.PI/2);
 for(const side of [-1,1]){
  const skirt=new T.Mesh(geometry,yellow);
  skirt.name='school bus wheel arch skirt';skirt.position.x=side*1.14+(side<0?.065:0);
  skirt.castShadow=true;bus.add(skirt);
 }
 addBox(T,bus,'school bus chassis',[1.48,.23,8.35],[0,.78,0],black);
 // Front/rear glazing, lamps and school-bus identification keep the model readable.
 const glass=material(T,0x354b59,.25,.25),chrome=material(T,0x87969d,.4,.45);
 addBox(T,bus,'split windshield',[2.05,.64,.06],[0,2.58,-4.38],glass);
 addBox(T,bus,'windshield divider',[.055,.67,.08],[0,2.58,-4.42],black);
 addBox(T,bus,'front radiator grille',[1.52,.48,.08],[0,1.53,-4.39],black);
 addBox(T,bus,'front bumper',[2.32,.24,.2],[0,.93,-4.42],chrome);
 addBox(T,bus,'rear emergency door window',[.82,.6,.06],[0,2.57,4.38],glass);
 for(const x of [-.88,.88]){
  addBox(T,bus,'headlight',[.31,.23,.08],[x,1.55,-4.43],chrome);
  addBox(T,bus,'rear tail lamp',[.23,.22,.08],[x,1.52,4.43],red);
  addBox(T,bus,'front warning lamp',[.23,.15,.08],[x,2.99,-4.43],red);
 }
 const points=[];
 for(const x of [-1.14,1.14])for(const z of [-4.35,-2.85,0,2.65,4.35]){
  points.push({x,y:skirtBottom,z});
 }
 for(const x of [-1.14,0,1.14])for(const z of [-4.35,-2.9,-1.45,0,1.45,2.9,4.35]){
  points.push({x,y:1.195,z},{x,y:3.045,z});
 }
 for(const wheel of bus.userData.wheels??[]){
  wheel.position.z=wheel.position.z<0?-FRONT_AXLE:REAR_AXLE;
  for(const side of [-1,1])for(let i=0;i<16;i++){
   const angle=i*Math.PI/8;
   points.push({x:wheel.position.x+side*.10*scale,y:wheel.position.y+Math.cos(angle)*.48*scale,
    z:wheel.position.z+Math.sin(angle)*.48*scale});
  }
 }
 bus.userData.terrainContacts=points;
}
export function create(T,scene){
 const geo=new T.PlaneGeometry(48,84,56,72);
 geo.rotateX(-Math.PI/2);geo.translate(1,0,-98);
 const pos=geo.attributes.position,colors=[];
 const snow=new T.Color(0xe7eef2),asphalt=new T.Color(0x596068),bank=new T.Color(0xd5e0e8);
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i);
  pos.setY(i,height(x,z));
  const c=asphalt.clone();
  if(x>2.2)c.copy(bank);
  else if(x>1.4||x<-6)c.lerp(snow,.65);
  c.multiplyScalar(.93+.07*Math.sin(x*1.9+z*.79)*Math.cos(z*.47));
  colors.push(c.r,c.g,c.b);
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 const ground=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.96}));
 ground.name='snowy mountain road';ground.receiveShadow=true;ground.castShadow=false;scene.add(ground);
 const white=material(T,0xf4f7f8,.45,0),wood=material(T,0x6b543c,.8,.02),amber=material(T,0xe0a43d,.5,.1),steel=material(T,0xb7b8b2,.55,.2);
 for(const x of [-1.15,1.15])addBox(T,scene,'mountain road edge line',[.1,.02,62],[x,height(x,-98)+.03,-98],white);
 const obstacles=[];
 for(let i=0;i<7;i++){
  const z=-124+i*8,x=13+ (i%2)*1.4,y=height(x,z);
  const pile=new T.Mesh(new T.SphereGeometry(1.3,10,8),material(T,0xf7fbfd,.8,0));
  pile.name='plowed snow pile';pile.position.set(x,y+.45,z);pile.scale.set(1.4,.7,2.1);scene.add(pile);
  obstacles.push({x,z,r:1.15});
 }
 // Plow tracks and roadside delineators are visual only, outside the casualty path.
 const track=material(T,0x41494f,.87,0);
 for(const x of [-4.5,-2.7])for(let z=-126;z<-68;z+=5){
  const strip=addBox(T,scene,'compacted tire track',[.27,.012,4.5],[x,height(x,z)+.018,z],track);strip.castShadow=false;
 }
 for(const z of [-120,-108,-96,-84,-72]){
  addBox(T,scene,'roadside snow marker',[.08,1.18,.08],[-7.5,height(-7.5,z)+.59,z],amber);
 }
 for(const z of [-112,-102,-92]){
  const rail=addBox(T,scene,'broken guardrail',[.16,.18,3.2],[2.6,height(2.6,z)+.45,z],steel);
  rail.rotation.z=.35;rail.rotation.y=.2;
 }
 for(let i=0;i<16;i++){
  const x=i<8?-10.5- (i%3)*1.2:14.5+(i%3),z=-128+(i%8)*8.2,y=height(x,z);
  addBox(T,scene,'roadside pine trunk',[.28,3.4,.28],[x,y+1.7,z],wood);
  const crown=new T.Mesh(new T.ConeGeometry(.9,2.4,7),material(T,0x2f4a34,.9,0));
  crown.name='roadside pine crown';crown.position.set(x,y+3.8,z);scene.add(crown);
  obstacles.push({x,z,r:.7});
 }
 addBox(T,scene,'bus recovery bay',[6.2,.025,.16],[GOAL.x,height(GOAL.x,GOAL.z)+.04,GOAL.z-GOAL.r*.55],amber);
 return {ground,obstacles};
}
