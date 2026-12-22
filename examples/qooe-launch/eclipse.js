// Paint the font once. The GPU rolls only changed digits and shades the bevel.
function renderer(timer) {
 const canvas=document.createElement('canvas')
 const gl=canvas.getContext('webgl',{alpha:true,depth:false,antialias:false})
 if(!gl) return
 const program=gl.createProgram()
 function shader(type,source){
   const s=gl.createShader(type)
   gl.shaderSource(s,source)
   gl.compileShader(s)
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
   gl.attachShader(program,s)
 }
 shader(gl.VERTEX_SHADER,`
 attribute vec2 pos;
 varying vec2 uv;
 void main(){uv=vec2(pos.x,1.-pos.y);gl_Position=vec4(pos*2.-1.,0.,1.);}`)
 shader(gl.FRAGMENT_SHADER,`
 precision highp float;
 varying vec2 uv;
 uniform sampler2D atlas;
 uniform vec3 digits;
 uniform vec2 lamp;
 uniform float offset;
 uniform vec3 ice,lilac,pearl;
 float glyph(vec2 p,float n){
   if(p.y<0.||p.y>1.||p.x<0.||p.x>1.) return 0.;
   return texture2D(atlas,(vec2(mod(n,5.),floor(n/5.))+p)/vec2(5.,2.)).a;
 }
 float maskAt(vec2 p){
   float v=p.y+digits.z;
   p.y=fract(v);
   p.x=.5+(p.x-.5)*(1.+.32*pow(abs(2.*p.y-1.),3.));
   return glyph(p,v<1.?digits.x:digits.y);
 }
 void main(){
   float a=maskAt(uv);
   vec2 d=vec2(.008,.005);
   float side=maskAt(uv-vec2(lamp.x*.014,.016));
   if(a+side<.001) discard;
   vec2 normal=vec2(maskAt(uv+d.xy*vec2(1.,0.))-maskAt(uv-d.xy*vec2(1.,0.)),
                    maskAt(uv+vec2(0.,d.y))-maskAt(uv-vec2(0.,d.y)));
   float x=offset+(uv.x-.5)*.14;
   float f=x-lamp.x+.34*(uv.y-.5)+.13*lamp.y;
   float sheen=exp(-10.*f*f);
   vec3 foil=mix(ice,lilac,.5+.5*sin(7.*f+lamp.y));
   foil=mix(foil,pearl,.5+.5*cos(12.*f));
   float soft=.58+.26*(1.-uv.y)+.06*cos(uv.y*10.+lamp.y);
   foil=clamp(foil+(foil-vec3(dot(foil,vec3(.333))))*.58,0.,1.);
   vec3 metal=mix(vec3(soft),foil,.06+.8*sheen);
   metal+=.14*exp(-72.*f*f)+.24*dot(normal,vec2(-lamp.x,1.));
   float alpha=max(a,side);
   gl_FragColor=vec4(mix(.33*foil,metal,a)*alpha,alpha);
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const loc=name=>gl.getUniformLocation(program,name)
 const digit=loc('digits'),lamp=loc('lamp'),offset=loc('offset')
 const colors=getComputedStyle(document.body).getPropertyValue('--qooe-holographic').match(/#[0-9a-f]{6}/gi)
 ;['ice','lilac','pearl'].forEach((key,i)=>gl.uniform3fv(loc(key),colors[i].slice(1).match(/../g).map(c=>parseInt(c,16)/255)))
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW)
 const p=gl.getAttribLocation(program,'pos')
 gl.enableVertexAttribArray(p)
 gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0)
 const atlas=document.createElement('canvas')
 atlas.width=5*192;atlas.height=2*320
 const pen=atlas.getContext('2d')
 pen.font='500 294px '+getComputedStyle(timer.querySelector('b')).fontFamily
 pen.textAlign='center'
 for(let i=0;i<10;i++)pen.fillText(String(i),192*(i%5+.5),320*Math.floor(i/5)+262)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas)
 canvas.setAttribute('aria-hidden','true')
 timer.append(canvas)
 canvas.addEventListener('webglcontextlost',()=>timer.classList.remove('gpu'))
 let boxes=[]
 function resize(){
   const scale=Math.min(2.5,Math.max(2,devicePixelRatio||1))
   canvas.width=Math.round(timer.clientWidth*scale)
   canvas.height=Math.round(timer.clientHeight*scale)
   boxes=Array.from(timer.querySelectorAll('b'),b=>{
     const h=parseFloat(getComputedStyle(b).fontSize)*scale
     return [(b.offsetLeft+b.offsetWidth/2)*scale,h]
   })
 }
 resize()
 new ResizeObserver(resize).observe(timer)
 return (before,after,elapsed,lightX,lightY,intro)=>{
   if(gl.isContextLost())return
   gl.clear(gl.COLOR_BUFFER_BIT)
   gl.uniform2f(lamp,lightX,lightY)
   boxes.forEach(([center,h],index)=>{
     const count=after[index].length
     for(let k=0;k<count;k++){
       const x=center+(k-(count-1)/2)*h*.55
       const n=Number(after[index][k]),old=Number(before[index][k]??n)
       const progress=intro?(elapsed-160-index*95-k*48)/850:elapsed/315
       const t=1-Math.pow(1-Math.min(1,Math.max(0,progress)),3)
       const roll=n-5*(1-t)
       if(intro && t<1)gl.uniform3f(digit,(Math.floor(roll)+10)%10,(Math.floor(roll)+11)%10,roll-Math.floor(roll))
       else gl.uniform3f(digit,old,n,old===n||intro?1:t)
       gl.uniform1f(offset,x/canvas.width*2-1)
       gl.viewport(Math.round(x-.325*h),canvas.height-Math.round(1.06*h),Math.round(.65*h),Math.round(1.09*h))
       gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
     }
   })
   timer.classList.add('gpu')
 }
}
function illuminate(timer){
 const still=matchMedia('(prefers-reduced-motion: reduce)')
 const sky=document.querySelector('.sky')
 let x=0,y=0,tx=0,ty=0,base,draw,frame,last=-100
 const start=performance.now()
 let values=[],previous=[],changed=start,initial=true
 const clamp=n=>Math.max(-1,Math.min(1,n))
 addEventListener('pointermove',e=>{
   tx=clamp(e.clientX/innerWidth*2-1)
   ty=clamp(e.clientY/innerHeight*2-1)
 },{passive:true})
 document.documentElement.addEventListener('pointerleave',()=>{tx=ty=0})
 function tilt({beta,gamma}){
   if(beta==null||gamma==null||still.matches)return
   base??=[gamma,beta]
   const angle=(screen.orientation?.angle||0)*Math.PI/180
   const a=(gamma-base[0])/24,b=(beta-base[1])/24
   tx=clamp(a*Math.cos(angle)+b*Math.sin(angle))
   ty=clamp(b*Math.cos(angle)-a*Math.sin(angle))
 }
 const sensor=window.DeviceOrientationEvent
 if(sensor&&matchMedia('(any-pointer: coarse)').matches){
   if(typeof sensor.requestPermission==='function'){
     const button=document.createElement('button')
     button.textContent='Enable tilt'
     button.className='tilt'
     button.hidden=still.matches
     document.body.append(button)
     still.addEventListener('change',()=>button.hidden=still.matches)
     button.onclick=async()=>{
       try{if(await sensor.requestPermission()==='granted')addEventListener('deviceorientation',tilt)}catch{}
       button.remove()
     }
   }else addEventListener('deviceorientation',tilt)
 }
 document.fonts.ready.then(()=>{
   try{draw=renderer(timer)}catch(error){console.warn('Using text countdown',error)}
   refresh()
 })
 function paint(now){
   if(timer.hidden){document.querySelector('.tilt')?.remove();return}
   if(!still.matches) frame=requestAnimationFrame(paint)
   const dt=now-last,age=now-start
   if(!still.matches&&dt<15)return
   last=now
   const smooth=1-Math.exp(-dt/112)
   x=still.matches?0:x+(tx-x)*smooth
   y=still.matches?0:y+(ty-y)*smooth
   const intro=initial&&!still.matches&&age<1480
   if(initial&&!intro){initial=false;changed=-1000}
   const phase=still.matches?0:age*.00034
   const angle=-.51+1.15*x+.3*y+.24*Math.sin(phase)-(intro?4.7*(1-age/1480)**3:0)
   sky.style.setProperty('--flare',angle+'rad')
   sky.style.setProperty('--dx',-x*.9+'rem')
   sky.style.setProperty('--dy',-y*.65+'rem')
   timer.style.setProperty('--rx',-y*9+'deg')
   timer.style.setProperty('--ry',x*8+'deg')
   const next=Array.from(timer.querySelectorAll('b'),b=>b.textContent)
   if(next.join()!==values.join()){
     previous=initial?next:values.length?values:next
     values=next
     changed=now
   }
   draw?.(previous,values,still.matches?1000:intro?age:now-changed,Math.sin(angle)*.87+.18*y,Math.cos(angle)+y,intro)
 }
 function refresh(){cancelAnimationFrame(frame);last=-100;frame=requestAnimationFrame(paint)}
 still.addEventListener('change',refresh)
 new ResizeObserver(refresh).observe(timer)
 new MutationObserver(()=>{if(still.matches||timer.hidden)refresh()}).observe(timer,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']})
 refresh()
}
if(!timer.hidden) illuminate(timer)

