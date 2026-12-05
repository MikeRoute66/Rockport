function face(points,panel=-1,material='body'){faces.push({points,panel,material});}
function strip(fn,nu,nv,panel,material){for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)face([fn(i/nu,j/nv),fn((i+1)/nu,j/nv),fn((i+1)/nu,(j+1)/nv),fn(i/nu,(j+1)/nv)],panel,material);}
function config(i){return state.panels[i];}
function baseWidth(x){return .87+.13*Math.cos(x*.6)-.08*Math.pow(Math.abs(x)/2.5,4)+(state.vehicle==='wide'?.14:state.vehicle==='sport'?-.05:0);}
function topY(x){if(x<-1.05)return .72+(x+2.5)*.16;if(x<.7)return .95;if(x<1.6)return .92-(x-.7)*.12;return .81-(x-1.6)*.1;}
function build(){faces=[];
 // Longitudinal body shell, split into independently editable panel groups.
 const sections=[[-2.5,-1.05,1],[-1.05,.75,2],[.75,2.5,3]];
 for(const [a,b,id] of sections){for(const side of [-1,1])strip((u,v)=>{let x=a+(b-a)*u;const p=config(id),active=state.symmetry||side===-1;let z=baseWidth(x);const wheel=Math.max(Math.exp(-Math.pow((x+1.55)/.56,6)),Math.exp(-Math.pow((x-1.5)/.56,6)));let lower=.18+wheel*.64;let y=lower+(topY(x)-lower)*v;z+=.06*Math.sin(v*Math.PI)+(active?(p.width/1000+p.flare/1000*(1-v)):0);y+=active?p.crown/1000*Math.sin(u*Math.PI)*Math.sin(v*Math.PI):0;return[x+(active?p.length/1000:0),y,side*z];},40,12,id,'body');}
 const tops=[[-2.5,-1.05,0],[.75,2.5,4]];
 for(const [a,b,id] of tops)strip((u,v)=>{const p=config(id),x=a+(b-a)*u,z=(v*2-1)*(baseWidth(x)+p.width/1000);return[x+p.length/1000,topY(x)+.05*Math.sin(v*Math.PI)+p.crown/1000*Math.sin(v*Math.PI)*Math.sin(u*Math.PI)+p.flare/1000*Math.pow(Math.abs(v*2-1),4),z];},28,22,id,'body');
 // Roof and glazed cabin, with sloping windshield and rear glass.
 strip((u,v)=>{const p=config(5);return[-.55+u*1.04+p.length/1000,1.49+.065*Math.sin(v*Math.PI)+p.crown/1000*Math.sin(u*Math.PI), (v*2-1)*(.71+p.width/1000+p.flare/1000*u)];},14,12,5,'body');
 strip((u,v)=>[-1.05+u*.5,.96+u*.53,(v*2-1)*(.87-u*.16)],8,12,-1,'glass');
 strip((u,v)=>[.49+u*.65,1.49-u*.59,(v*2-1)*(.71+u*.16)],8,12,-1,'glass');
 for(const s of [-1,1]){face([[-1.0,.98,s*.9],[-.51,1.46,s*.73],[.4,1.46,s*.73],[.8,.98,s*.93]],-1,'glass');face([[-.02,1.48,s*.74],[.055,1.48,s*.74],[.18,.96,s*.94],[.1,.96,s*.94]],-1,'trim');}
 // Front/rear fascias, grilles, narrow LED signatures.
 for(const [x,id] of [[-2.5,0],[2.5,4]]){face([[x,.2,-.86],[x,.2,.86],[x,topY(x),.86],[x,topY(x),-.86]],id,'body');face([[x-.003,.27,-.62],[x-.003,.27,.62],[x-.003,.46,.62],[x-.003,.46,-.62]],-1,'trim');for(const s of [-1,1])face([[x+(x<0?-.007:.007),.57,s*.44],[x+(x<0?-.007:.007),.57,s*.86],[x+(x<0?-.007:.007),.63,s*.86],[x+(x<0?-.007:.007),.63,s*.44]],-1,x<0?'light':'rearLight');}
 for(const x of [-1.55,1.5])for(const s of [-1,1]){const z=s*(baseWidth(x)+.014);for(let i=0;i<48;i++){let a=i*Math.PI/24,b=(i+1)*Math.PI/24;face([[x+Math.cos(a)*.47,.47+Math.sin(a)*.47,z-.12],[x+Math.cos(b)*.47,.47+Math.sin(b)*.47,z-.12],[x+Math.cos(b)*.47,.47+Math.sin(b)*.47,z+.12],[x+Math.cos(a)*.47,.47+Math.sin(a)*.47,z+.12]],-1,'rubber');const outer=z+s*.125;face([[x,.47,outer],[x+Math.cos(a)*.45,.47+Math.sin(a)*.45,outer],[x+Math.cos(b)*.45,.47+Math.sin(b)*.45,outer]],-1,'rubber');face([[x,.47,outer+s*.003],[x+Math.cos(a)*.32,.47+Math.sin(a)*.32,outer+s*.003],[x+Math.cos(b)*.32,.47+Math.sin(b)*.32,outer+s*.003]],-1,i%4<2?'rim':'trim');} }
 applyBoxes();
 $('meshInfo').textContent=`${faces.length.toLocaleString()} FACES / LIVE MESH`;
}
function rotate(p){const [x,y,z]=p;let a=x*Math.cos(yaw)-z*Math.sin(yaw),b=x*Math.sin(yaw)+z*Math.cos(yaw);return[a,(y-.7)*Math.cos(pitch)+b*Math.sin(pitch),-(y-.7)*Math.sin(pitch)+b*Math.cos(pitch)];}
function project(p){const r=rotate(p),scale=Math.min(W/6.9,H/4.4)*zoom,depth=1+r[2]/12;return[W*.52+r[0]*scale/depth,H*.57-r[1]*scale/depth,r[2]];}
function path(points){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();}
function rgb(hex){return[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
function draw(){ctx.clearRect(0,0,W,H);ctx.lineWidth=.6;
 for(let i=-12;i<=12;i++){ctx.strokeStyle=i===0?'#56616a65':'#69747d22';for(const pts of [[[i*.5,-.025,-6],[i*.5,-.025,6]],[[-6,-.025,i*.5],[6,-.025,i*.5]]]){const a=project(pts[0]),b=project(pts[1]);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();}}
 const center=project([0,.01,0]);ctx.save();ctx.translate(center[0],center[1]+15);ctx.scale(1,.24);const gradient=ctx.createRadialGradient(0,0,10,0,0,Math.min(W*.4,320)*zoom);gradient.addColorStop(0,'#0009');gradient.addColorStop(1,'#0000');ctx.fillStyle=gradient;ctx.fillRect(-W,-H,W*2,H*2);ctx.restore();
 hitFaces=faces.map(f=>({...f,screen:f.points.map(project),depth:f.points.reduce((sum,p)=>sum+rotate(p)[2],0)/f.points.length})).sort((a,b)=>b.depth-a.depth);
 const base=rgb(state.color);
 for(const f of hitFaces){const p=f.points,a=p[0],b=p[1],c=p[2],u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);let normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],n=Math.hypot(...normal)||1;let light=.48+.39*Math.abs((normal[0]*-.35+normal[1]*.85+normal[2]*-.4)/n);let color;
 if(f.material==='body'){const shine=Math.pow(Math.abs(normal[1]/n),12)*state.metallic/100*.28;let col=base.map(c=>Math.min(255,Math.round(c*light+shine*140)));color=`rgb(${col})`;}else color={glass:'#243941',trim:'#141b1e',rubber:'#111516',rim:'#8b969d',light:'#d9f5f4',rearLight:'#d95849'}[f.material];
 path(f.screen);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle=wire?'#b1d6dc55':color;ctx.lineWidth=wire?.55:.65;ctx.stroke();
 }
 drawCages();
}
