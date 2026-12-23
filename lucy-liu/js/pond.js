/* The pond: a small fluid simulation that the koi, the words and the ink all sit in.

   Every frame:
     1. the water moves (velocity, swirl, pressure), pushed by the koi and the pointer
     2. loose ink and a "drift" map (how far has the water carried whatever was here?) travel with it
     3. the koi are drawn to their own layer, and a wet copy of that layer is dragged behind them
     4. paper, then shadows, then words and brushwork bent by the drift, then the koi, all as pigment on paper
   Positions are CSS pixels on screen, y down. Fluid speed is in screen heights per second. */
window.Pond = function (canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;

  /* ---------- shaders ---------- */
  const HEAD = `#version 300 es
  precision highp float; precision highp sampler2D;
  const vec3 INK = vec3(1.02,1.0,.95), RED = vec3(.16,1.36,1.42);
  float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(.80,.60,-.60,.80)*p*2.03+7.1; a*=.5; } return s; }     // each layer turned, so their grids never line up
  /* small drifts settle all the way back to nothing, so words are sharp when the water is calm */
  vec2 rest(vec2 d){ return d*smoothstep(.003,.026,length(d)); }
  vec2 tooth(vec2 p){ return vec2(vn(p*.46)+.5*vn(p*1.05+5.),vn(p*.46+43.)+.5*vn(p*1.05+71.))-.75; }
  vec2 tug(sampler2D flow,vec2 s,float em,float much){ vec2 v=texture(flow,s).xy; float l=length(v); v*=.30*much*smoothstep(.05,.34,l); return v*min(1.,em*1.5/max(length(v),1e-4)); }
  /* ink pulled along by water separates into hairs: vary how far it is carried across the direction of travel */
  float comb(vec2 at,vec2 d){ vec2 n=normalize(d+1e-6); float x=dot(at,vec2(-n.y,n.x)); return .40+.85*vn(vec2(x*46.,1.7))+.55*vn(vec2(x*150.,9.2)); }
  `;
  const FULL = `#version 300 es
  out vec2 uv; void main(){ uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(uv*2.-1.,0,1); }`;
  const SPLAT = `#version 300 es
  layout(location=0) in vec3 a; layout(location=1) in vec4 b; uniform float asp; out vec2 c; out vec4 v;
  void main(){ c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; v=b; vec2 p=a.xy+c*a.z*2.4/vec2(asp,1.); gl_Position=vec4(p*2.-1.,0,1); }`;
  const RECT = `#version 300 es
  uniform vec4 rect; uniform vec2 view; uniform float pad,rot,sx,sy,top; out vec2 q,s,pg;
  void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1); vec2 o=c*(rect.zw+2.*pad)-pad; q=o/rect.zw;
    vec2 m=o-rect.zw*.5; float C=cos(rot),S=sin(rot); vec2 p=rect.xy+rect.zw*.5+vec2(C*m.x-S*m.y,S*m.x+C*m.y);
    pg=vec2(p.x+sx,p.y+sy); s=vec2(p.x/view.x,1.-(p.y+top)/view.y); gl_Position=vec4(s*2.-1.,0,1); }`;
  const MESH = `#version 300 es
  layout(location=0) in vec4 a; uniform vec2 view; uniform float sy,top; out vec2 q,s,pg;
  void main(){ q=a.zw; vec2 p=vec2(a.x,a.y-sy); pg=vec2(a.x,a.y); s=vec2(p.x/view.x,1.-(p.y+top)/view.y); gl_Position=vec4(s*2.-1.,0,1); }`;
  const FISH = `#version 300 es
  layout(location=0) in vec4 a; layout(location=1) in vec4 b; uniform vec2 view; uniform float top; out vec4 t,k; out vec2 pg;
  void main(){ t=a; k=b; pg=a.xy; gl_Position=vec4(a.x/view.x*2.-1.,1.-(a.y+top)/view.y*2.,0,1); }`;
  const inSim = 'in vec2 uv; out vec4 o; uniform vec2 tx; uniform float asp,dt;';
  const inLay = 'in vec2 q,s,pg; out vec4 o; uniform sampler2D disp,fibre,flow,fish; uniform vec2 view; uniform vec4 rect;';
  const FS = {
    splat: `in vec2 c; in vec4 v; out vec4 o; uniform float mode; void main(){ float g=exp(-dot(c,c)*4.2)-.015; if(g<=0.) discard;
      o = mode<.5 ? vec4(v.xy,0.,clamp(v.w*g,0.,1.)) : v*g; }`,
    advect: `${inSim} uniform sampler2D vel,src; uniform vec2 shift; uniform vec4 keep; void main(){
      vec2 p=uv-dt*texture(vel,uv).xy/vec2(asp,1.)+shift; vec2 b=step(vec2(0),p)*step(p,vec2(1)); o=texture(src,p)*keep*b.x*b.y; }`,
    /* loose ink creeps outward along the paper's fibres as it travels */
    soak: `${inSim} uniform sampler2D vel,src,fibre; uniform vec2 shift,res,view; uniform vec4 keep; uniform float sx,sy,top; void main(){
      vec2 p=uv-dt*texture(vel,uv).xy/vec2(asp,1.)+shift; vec2 b=step(vec2(0),p)*step(p,vec2(1));
      vec2 g=vec2(uv.x*view.x+sx,(1.-uv.y)*view.y+sy-top); float f=texture(fibre,g/700.).r;
      vec2 e=(.55+2.0*f)/res; vec4 c=texture(src,p); vec4 n=.25*(texture(src,p+vec2(e.x,0))+texture(src,p-vec2(e.x,0))+texture(src,p+vec2(0,e.y))+texture(src,p-vec2(0,e.y)));
      o=mix(c,n,.14)*keep*b.x*b.y; }`,
    drift: `${inSim} uniform sampler2D vel,src; uniform vec2 shift; uniform float hold; void main(){
      vec2 v=texture(vel,uv).xy; vec2 p=uv-dt*v/vec2(asp,1.)+shift; vec2 b=step(vec2(0),p)*step(p,vec2(1)); vec4 d=texture(src,p)*b.x*b.y;
      float k=exp(-dt/hold); vec2 D=(d.xy+v*dt)*k; float l=length(D); D*=min(1.,.17/max(l,1e-4));
      o=vec4(D,min(1.,d.z*exp(-dt/(hold*1.25))+length(v)*dt*7.),1.); }`,
    /* the wet copy of the koi: whatever they just left, dragged by the water and drying */
    trail: `${inSim} uniform sampler2D vel,src,fish; uniform vec2 shift,res; uniform float keep; void main(){
      vec2 p=uv-dt*.55*texture(vel,uv).xy/vec2(asp,1.)+shift; vec2 b=step(vec2(0),p)*step(p,vec2(1)); vec2 e=1.3/res;
      vec4 c=texture(src,p), n=.25*(texture(src,p+vec2(e.x,0))+texture(src,p-vec2(e.x,0))+texture(src,p+vec2(0,e.y))+texture(src,p-vec2(0,e.y)));
      vec4 w=mix(c,n,.30)*keep*b.x*b.y; w=max(vec4(0),w-.0025); vec4 f=texture(fish,uv); o=max(w,vec4(f.rg*.92,f.b,f.a)); }`,
    curl: `${inSim} uniform sampler2D vel; void main(){ float l=texture(vel,uv-vec2(tx.x,0)).y,r=texture(vel,uv+vec2(tx.x,0)).y,b=texture(vel,uv-vec2(0,tx.y)).x,t=texture(vel,uv+vec2(0,tx.y)).x; o=vec4(.5*(r-l-t+b)); }`,
    force: `${inSim} uniform sampler2D vel,crl; uniform float swirl,amb,T; void main(){
      float l=abs(texture(crl,uv-vec2(tx.x,0)).x),r=abs(texture(crl,uv+vec2(tx.x,0)).x),b=abs(texture(crl,uv-vec2(0,tx.y)).x),t=abs(texture(crl,uv+vec2(0,tx.y)).x),c=texture(crl,uv).x;
      vec2 f=vec2(t-b,l-r); f=f/(length(f)+1e-4)*c*swirl;
      vec2 p=uv*vec2(asp,1.)*2.6; float e=.06; vec2 q=p+vec2(T*.05,-T*.035);
      vec2 a=vec2(vn(q+vec2(0,e))-vn(q-vec2(0,e)),-(vn(q+vec2(e,0))-vn(q-vec2(e,0))))/(2.*e);
      vec2 v=texture(vel,uv).xy+(f+a*amb)*dt; o=vec4(clamp(v,-3.,3.),0,1); }`,
    div: `${inSim} uniform sampler2D vel; void main(){ float l=texture(vel,uv-vec2(tx.x,0)).x,r=texture(vel,uv+vec2(tx.x,0)).x,b=texture(vel,uv-vec2(0,tx.y)).y,t=texture(vel,uv+vec2(0,tx.y)).y; o=vec4(.5*(r-l+t-b)); }`,
    press: `${inSim} uniform sampler2D prs,dvg; void main(){ o=vec4(.25*(texture(prs,uv-vec2(tx.x,0)).x+texture(prs,uv+vec2(tx.x,0)).x+texture(prs,uv-vec2(0,tx.y)).x+texture(prs,uv+vec2(0,tx.y)).x-texture(dvg,uv).x)); }`,
    grad: `${inSim} uniform sampler2D prs,vel; void main(){ o=vec4(texture(vel,uv).xy-.5*vec2(texture(prs,uv+vec2(tx.x,0)).x-texture(prs,uv-vec2(tx.x,0)).x,texture(prs,uv+vec2(0,tx.y)).x-texture(prs,uv-vec2(0,tx.y)).x),0,1); }`,
    blur: `in vec2 uv; out vec4 o; uniform sampler2D src; uniform vec2 d; void main(){ vec4 c=vec4(0); float w=0.; for(int i=-5;i<=5;i++){ float g=exp(-float(i*i)/11.); c+=g*texture(src,uv+d*float(i)); w+=g; } o=c/w; }`,
    copy: `in vec2 uv; out vec4 o; uniform sampler2D src; void main(){ o=vec4(texture(src,uv).rgb,1.); }`,
    cover: `in vec2 uv; out vec4 o; uniform sampler2D src; void main(){ vec4 f=texture(src,uv); o=vec4(clamp(max(f.b,(f.r+f.g)*.8),0.,1.)); }`,

    /* wet rice paper: pale washes that drift, fibres, the koi's shadows, and loose ink with a dark tide line */
    sheet: `in vec2 uv; out vec4 o; uniform sampler2D fibre,dye,mask,disp; uniform vec3 tint; uniform vec2 view,res; uniform float sx,sy,top,T,shade;
      vec4 soft(sampler2D t,vec2 p){ vec2 a=.62/res; return .25*(texture(t,p+a)+texture(t,p-a)+texture(t,p+vec2(a.x,-a.y))+texture(t,p+vec2(-a.x,a.y))); }
      void main(){ vec2 pg=vec2(uv.x*view.x+sx,(1.-uv.y)*view.y+sy-top); vec4 w=texture(disp,uv); vec2 pd=pg-w.xy*vec2(1,-1)*view.y*.5;
        vec2 c0=vec2(pd.x/980.,(pd.y-sy*.35)/430.); float a=fbm(c0+vec2(T*.012,T*.006)), b=fbm(c0*2.3+a*1.6-vec2(T*.010,0.));
        float wash=smoothstep(.26,.74,a*.62+b*.46); vec4 f=texture(fibre,pg/512.), f2=texture(fibre,pg.yx/1370.+.31);
        float grit=smoothstep(.52,.80,fbm(pd/260.+31.))*(f.b-.5);
        vec3 c=tint*mix(1.05,.80,wash); c*=1.+(f.r-.5)*.095+(f2.r-.5)*.06+grit*.18-(f.g-.35)*(.05+.10*wash);
        vec2 e=vec2(2.2/view.y); float gx=texture(disp,uv+vec2(e.x,0)).z-texture(disp,uv-vec2(e.x,0)).z, gy=texture(disp,uv+vec2(0,e.y)).z-texture(disp,uv-vec2(0,e.y)).z; c*=1.+clamp((gy-gx)*.42,-.022,.026);
        float sh=texture(mask,uv+vec2(-.030/(view.x/view.y),.046)).r; c*=1.-vec3(.36,.345,.33)*smoothstep(.0,.85,sh)*shade;
        vec4 d=soft(dye,uv); vec2 k=4./res; vec4 n=.25*(texture(dye,uv+vec2(k.x,0))+texture(dye,uv-vec2(k.x,0))+texture(dye,uv+vec2(0,k.y))+texture(dye,uv-vec2(0,k.y)));
        d=max(vec4(0),d+max(vec4(0),d-n)*2.4); d*=.50+.75*f.r+.35*f.g;
        c*=exp(-(d.r*INK+d.g*RED)); c+=(hash(uv*view+T)-.5)/255.; o=vec4(c,1.); }`,

    /* rings on the surface: rain, or a touch */
    ring: `${inLay} uniform float p,seed,amp; void main(){ vec2 m=q*2.-1.; float r=length(m); float a=atan(m.y,m.x); float g=texture(fibre,pg/300.).r;
      vec2 dir=m/max(r,1e-4); float n=vn(dir*1.5+seed)*.62+vn(dir*4.3+seed*2.+7.)*.38, l=0.; float R=.10+.82*(1.-pow(1.-p,2.2)), px=1./(rect.z*.5);
      for(int i=0;i<2;i++){ float f=float(i), R2=R*(1.-.36*f); float w=(.7+2.4*smoothstep(.35,.8,n)*clamp(rect.z/420.,.25,1.))*px; if(i==1&&rect.z<200.) break; float line=1.-smoothstep(w*.35,w+1.6*px,abs(r-R2-.045*(n-.5)-.02*(vn(dir*9.+seed)-.5))); l+=line*(.14+.80*smoothstep(.40,.74,n+.35*(g-.5)))*mix(1.,.5,f); }
      l+=.10*exp(-r*r*18.)*(1.-p); o=vec4(exp(-l*amp*pow(1.-p,1.3)*INK),1.); }`,

    /* her brushwork as part of the pond: ink only, soaking in, and pulled about by the koi */
    brush: `${inLay} uniform sampler2D tex; uniform float p,seed,rip,dens,flip; uniform vec2 from; uniform vec4 cell; void main(){
      vec2 w=rest(texture(disp,s).xy)*rip; float l=length(w), e=clamp(l*11.,0.,1.); vec2 D=w*vec2(1,-1)*view.y/rect.zw*mix(1.,comb(pg/view.y,w),e); float j=hash(pg), k=0.;
      vec2 g0=tooth(pg)*2.2/rect.zw; vec2 a=vec2(rect.z/rect.w,1.);
      for(int i=0;i<8;i++){ float f=mix(1.,.30+.75*(float(i)+j)/8.,e); vec2 u=q-D*f+g0; vec2 b=smoothstep(vec2(-.002),vec2(.004),u)*smoothstep(vec2(-.002),vec2(.004),1.-u); if(flip>.5) u.x=1.-u.x; k+=textureLod(tex,cell.xy+clamp(u,0.,1.)*cell.zw,e*2.4+(1.-p)*3.).r*b.x*b.y; if(e<=0.){ k*=8.; break; } } k/=8.;
      vec4 fb=texture(fibre,pg/512.); float n=fbm(q*a*3.2+seed)*.75+vn(q*a*16.+seed)*.25, r=length((q-from)*a)/length(max(from,1.-from)*a); float in1=smoothstep(.55*r+.36*n,.55*r+.36*n+.2,p*1.25);
      float mid=4.*k*(1.-min(k,1.)); k*=mix(1.,.50+.55*fb.r+.75*fb.g,.75*mid); k*=in1*(1.-.25*e); o=vec4(exp(-k*dens*INK),1.); }`,

    /* words in ink. The letters stay exactly where they are; hairs of ink stream off them only while something is swimming past.
       em = the size of the type in screen heights */
    words: `${inLay} uniform sampler2D tex; uniform float p,seed,em,rip,fade; void main(){
      vec2 w=tug(flow,s,em,rip); float l=length(w), e=clamp(l/(em*.45),0.,1.), fine=clamp(em*view.y/95.,.30,1.); vec2 u1=vec2(1,-1)*view.y/rect.zw, D=w*u1*mix(1.,comb(pg/view.y,w),e), g0=tooth(pg*.75)*1.3*fine/rect.zw; float j=hash(pg);
      float m=textureLod(tex,q+g0,.35+.4*fine).r;
      if(e>0.){ float t=0.; for(int i=0;i<12;i++){ float f=(float(i)+j)/12.; t+=textureLod(tex,q-D*f+g0*2.,.8+e*1.2).r*(1.25-.75*f); } m=max(m,t/12.*1.75*e*(.65+.6*vn(pg/60.+seed))); }
      vec4 fb=texture(fibre,pg/512.); float n=fbm(q*rect.zw/170.+seed); float k=smoothstep(q.x*.75+n*.45,q.x*.75+n*.45+.22,p*1.6);
      m=smoothstep(.08,.78,m); float mid=4.*m*(1.-m); m*=mix(1.,.42+.60*fb.r+.95*fb.g,.8*mid); o=vec4(exp(-m*k*fade*3.1*(.92+.16*fb.r)*INK),1.); }`,

    /* the same words again where a koi is over them, so they read as ink on the surface with the fish beneath.
       pass 0 lays a soft edge of bare paper around the letters, pass 1 the letters. light = the letters are paper, not ink */
    over: `${inLay} uniform sampler2D tex; uniform float p,em,pass,light; uniform vec4 text; void main(){
      vec4 f=texture(fish,s); float c=smoothstep(.10,.60,max(f.b,(f.r+f.g)*.9)); if(c<=0.||p<1.) discard; vec2 u=light>.5?(pg-text.xy)/text.zw:q; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) discard;
      float fine=clamp(em*view.y/95.,.30,1.); vec2 g0=tooth(pg*.75)*1.3*fine/(light>.5?text.zw:rect.zw); float m=smoothstep(.12,.72,textureLod(tex,u+g0,.35+.4*fine).r);
      if(light>.5){ o=vec4(vec3(.93,.935,.925),1.)*m*c*.94; return; }
      if(pass<.5){ float h=max(textureLod(tex,u,3.4).r*1.5,textureLod(tex,u,2.4).r*1.15); o=vec4(vec3(.955,.96,.945),1.)*clamp(h,0.,1.)*c*.80; return; }
      o=vec4(exp(-m*c*2.9*INK),1.); }`,

    /* her signature, appearing in the order her pen moved */
    sign: `${inLay} uniform sampler2D tex; uniform float p,seal,press,rip,em,fade; void main(){
      vec2 w=tug(flow,s,em,rip*1.15); float l=length(w), e=clamp(l/(em*.45),0.,1.); vec2 u1=vec2(1,-1)*view.y/rect.zw, D=w*u1*mix(1.,comb(pg/view.y,w),e), g0=tooth(pg*.75)*1.5/rect.zw; float j=hash(pg); vec4 fb=texture(fibre,pg/512.); vec2 c=vec2(.8965,.32);
      vec3 b0=textureLod(tex,q+g0,.7).rgb; float ink=b0.r*smoothstep(b0.g-.004,b0.g+.012,p*1.04), red=textureLod(tex,c+(q+g0-c)/press,.5).b;
      if(e>0.){ float t=0.,r=0.; for(int i=0;i<12;i++){ float f=(float(i)+j)/12.; vec2 v=q-D*f+g0*2.; vec3 a=textureLod(tex,v,.6+e*1.6).rgb; t+=a.r*smoothstep(a.g-.004,a.g+.012,p*1.04)*(1.15-.8*f); r+=textureLod(tex,c+(v-c)/press,.6+e*1.4).b*(1.15-.8*f); } ink=max(ink,t/12.*1.3*e); red=max(red,r/12.*1.15*e); }
      vec2 b=step(vec2(0),q-D)*step(q-D,vec2(1)); ink=clamp(ink,0.,1.); float mid=4.*ink*(1.-ink); ink*=mix(1.,.42+.60*fb.r+.95*fb.g,.7*mid);
      vec3 A=ink*3.0*INK+red*seal*smoothstep(.10,.55,fb.r+.22)*1.12*RED; o=vec4(exp(-A*b.x*b.y*fade),1.); }`,

    /* the seal: the pond itself is stamped red and the words are left as bare paper */
    flood: `${inLay} uniform sampler2D tex; uniform vec4 text; uniform float p,em; void main(){
      vec2 w=tug(flow,s,em,1.); float l=length(w), e=clamp(l/(em*.45),0.,1.); vec2 D=w*vec2(1,-1)*view.y; vec2 P=pg-D*.3; vec4 fb=texture(fibre,pg/512.); float g=fb.r,h=texture(fibre,pg.yx/1500.).r;
      vec2 L=q*rect.zw; float n=fbm(pg/210.)*.7+vn(pg/34.)*.3; float edge=min(min(L.x+60.,rect.z-L.x+60.),min(L.y,rect.w-L.y))-n*70.; float a=smoothstep(0.,7.,edge);
      vec2 c=vec2(.5*rect.z,min(rect.w*.5,.52*view.y)); float r=length((L-c)*vec2(.72,1.))/(view.y*.95); float k=smoothstep(r+n*.55-.28,r+n*.55-.10,p*2.6), rim=smoothstep(r+n*.55-.28,r+n*.55-.2,p*2.6)*(1.-smoothstep(r+n*.55-.12,r+n*.55+.25,p*2.6));
      vec2 tq=(pg-text.xy)/text.zw; float m=0.; if(tq.x>0.&&tq.x<1.&&tq.y>0.&&tq.y<1.){ vec2 dd=D/text.zw*mix(1.,comb(pg/view.y,w),e); float j=hash(pg); m=textureLod(tex,tq,.4).r; if(e>0.){ float t=0.; for(int i=0;i<10;i++){ float f=(float(i)+j)/10.; t+=textureLod(tex,tq-dd*f,e*1.6).r*(1.15-.85*f); } m=max(m,t/10.*.95*e); } }
      float d=(1.06+.42*(g-.5)+.50*(h-.5)+.30*rim)*a*k*(1.-m); d*=mix(1.,smoothstep(.10,.46,g),.35); o=vec4(exp(-d*RED*vec3(1.2,1.,1.)),1.); }`,

    /* one koi, into its own layer. R = black ink, G = red ink, B = white of the body, A = how much it hides what is under it */
    fish: `in vec4 t,k; in vec2 pg; out vec4 o; uniform sampler2D coat,fins; uniform float red,show,form,bank,seed,far;
      void main(){ vec2 q=t.zw; float gather=smoothstep(1.35-form*1.75,1.75-form*1.75,vn(pg/26.+seed)*.6+vn(pg/9.+seed)*.4); float K=0.,R=0.,W=0.,C=0.;
        if(k.z>.5&&k.z<1.5){
          float s=q.x,v=q.y; float cap=s<.075?sqrt(max(0.,1.-pow((.075-s)/.075,2.))):1.; float y=v/max(cap,.05); float a=abs(y);
          float n=vn(vec2(s*34.,v*3.+seed))-.5; float in1=1.-smoothstep(.93,1.10,a+n*.10); if(in1<=0.) discard;
          float r=clamp(y+bank*(1.-min(1.,y*y))*.42,-1.,1.);                                  /* it rolls as it turns, and shows one side */
          vec3 c=texture(coat,vec2(s,.5+r*.5/1.10)).rgb; float side=smoothstep(.45,1.,a), lit=clamp(-y*sign(bank)*abs(bank),0.,1.);
          K=c.r+side*.10+smoothstep(.84,.98,a)*(1.-smoothstep(1.,1.1,a))*(.20+.55*vn(vec2(s*19.,seed+y)))*.8; K+=.10*smoothstep(.72,1.,s); R=c.g*red*(1.-.18*side);
          W=c.b; C=in1; K*=1.-.12*lit;
          o=vec4(K,R,W,1.)*C; }
        else { float f=texture(fins,t.zw*vec2(1.)).r; vec2 l=k.xy; float ed=smoothstep(0.,.05,l.y)*smoothstep(0.,.05,1.-l.y), rt=smoothstep(0.,.05,l.x); if(k.z>1.5) rt=1.;
          float thin=mix(1.25,.70,smoothstep(.05,1.,l.x)); f=pow(f,1.25)*1.22; K=f*k.w*thin*ed*rt; float blush=red*(k.z>1.5?.15:.9)*(1.-smoothstep(.04,.42,l.x)); R=K*blush*1.35; K*=1.-blush*.96;
          o=vec4(K,R,K*.30+R*.3,clamp((K+R)*.50,0.,.75)); }
        o*=show*gather*mix(1.,.62,far); if(o.a<.002) discard; }`,

    /* the koi onto the paper. pass 0 lays down the white of the body, pass 1 the ink */
    wet: `in vec2 uv; out vec4 o; uniform sampler2D fish,trail,fibre,disp; uniform vec2 view; uniform float sx,sy,top,pass,rough;
      void main(){ vec2 px=uv*view, pg=vec2(px.x+sx,(1.-uv.y)*view.y+sy-top);
        vec4 b=texture(trail,uv); if(max(b.r,max(b.g,b.b))<.004) discard;
        vec4 fb=texture(fibre,pg/512.); vec2 g=tooth(pg*.8)*1.1;
        vec2 n=vec2(vn(pg/11.),vn(pg/11.+40.))-.5; vec2 d=rest(texture(disp,uv).xy);
        /* edges break up on the grain of the paper, more where the water is pulling */
        float pull=clamp(length(d)*9.,0.,1.); vec2 o1=(g*(2.6+4.5*pull)+n*(3.+7.*pull))*rough; vec2 so=vec2(1.25,.55)*rough/view; vec4 f=.25*(texture(fish,uv+o1/view+so)+texture(fish,uv+o1/view-so)+texture(fish,uv+o1/view+vec2(-so.y,so.x))+texture(fish,uv+o1/view+vec2(so.y,-so.x))), f0=texture(fish,uv+n*.8/view); float in0=smoothstep(.75,1.,f0.b)*smoothstep(.75,1.,f.b); f=mix(f,f0,in0*(1.-.55*pull)*.85);
        vec4 f2=texture(fish,uv+(g.yx*6.+n.yx*9.)*rough/view-d/vec2(view.x/view.y,1.)*.10);
        if(pass<.5){ float w=max(f.b*.96,b.b*.26*(.4+fb.r)); o=vec4(vec3(.985,.985,.97),1.)*clamp(w,0.,1.); return; }
        float K=mix(f.r,f2.r,.30*(1.-.8*in0)), R=mix(f.g,f2.g,.34*(1.-.7*in0));
        float wisp=smoothstep(.10,.85,b.r)*(.45+.55*fb.g+.30*fb.r), wR=b.g*(.35+.6*fb.r); K=max(K,wisp*.58*(1.-f.b)); R=max(R,wR*.75*(1.-f.b*.5));
        float mid=4.*K*(1.-min(K,1.)); K*=mix(1.,.55+.50*fb.r+.62*fb.g,.8*mid*(1.-.75*in0)); R*=.84+.32*fb.r;
        K=K*(.72+.48*K); o=vec4(exp(-(K*2.85*INK+R*1.55*RED)),1.); }`,

    /* a sheet of rice paper with a painting arriving on it. Every speck of ink has its moment (times), twice over: once as pale wash,
       once as the dark ink on top. Fresh ink is darker, softer at the edge, and dries as you go on. pass 0 is the sheet's shadow on the water */
    making: `${inLay} uniform sampler2D colour,times,wash,paper; uniform vec4 sheet; uniform float p,pass,show;
      float moment(ivec2 c,ivec2 n,int o){ vec2 v=texelFetch(times,clamp(c,ivec2(0),n-1)+ivec2(0,o),0).rg; return (v.r*65280.+v.g*255.)/65535.; }
      float when(vec2 u,int o){ ivec2 n=textureSize(times,0); n.y/=2; o*=n.y; vec2 x=u*vec2(n)-.5; ivec2 i=ivec2(floor(x)); vec2 f=x-vec2(i);
        float a=moment(i,n,o),b=moment(i+ivec2(1,0),n,o),c=moment(i+ivec2(0,1),n,o),d=moment(i+ivec2(1,1),n,o); if(max(max(a,b),max(c,d))-min(min(a,b),min(c,d))>.018) return f.x<.5?(f.y<.5?a:c):(f.y<.5?b:d); return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
      void main(){ vec2 px=q*rect.zw;
        if(pass<.5){ vec2 a=smoothstep(vec2(-46.),vec2(70.),px-vec2(0,34))*smoothstep(vec2(-46.),vec2(70.),rect.zw+vec2(0,34)-px); vec2 b=smoothstep(vec2(-9.),vec2(9.),px-vec2(0,6))*smoothstep(vec2(-9.),vec2(9.),rect.zw+vec2(0,6)-px); o=vec4(vec3(1.-(.30*a.x*a.y+.20*b.x*b.y)*show),1.); return; }
        vec2 e=clamp(px+.5,0.,1.)*clamp(rect.zw-px+.5,0.,1.); float inside=e.x*e.y; if(inside<=0.) discard;
        vec2 u=(rect.xy+px-sheet.xy)/sheet.zw, g=u*vec2(1.59,1.); vec4 fb=texture(fibre,g*2.1); float n=vn(g*130.)*.62+vn(g*370.)*.38; vec2 j=(vec2(vn(g*260.),vn(g*260.+17.))-.5)*.0011;
        float t1=when(u+j,0), t2=when(u+j,1), k=(n-.5)*.0026+(fb.r-.5)*.0011, dark=step(t1+.002,t2); float w1=smoothstep(t1-.001+k,t1+.0036+k,p), w2=smoothstep(t2-.001,t2+.0075,p), f1=w1*exp(-max(p-t1,0.)*30.), f2=w2*exp(-max(p-t2,0.)*34.);
        vec3 A=max(-log(max(textureLod(colour,u,1.6*max(f1*(1.-dark),f2)).rgb,vec3(.018)))-.014,0.), B=-log(max(texture(wash,u).rgb,vec3(.03))), pale=mix(A,min(A,B),dark);
        float rim=dark*smoothstep(.0,.35,w1)*(1.-smoothstep(.55,1.,w1)); vec3 I=pale*w1*(1.+.42*f1+.35*rim)*(.93+.14*fb.r)+(A-pale)*w2*(1.+.22*f2);
        o=vec4(texture(paper,u).rgb*(1.+(fb.r-.5)*.035-(fb.g-.35)*.012)*exp(-I),1.)*inside*show; }`,

    /* the river: one long brushstroke, wet where it was loaded and dry where it ran out */
    river: `${inLay} uniform float tip,len,fade; void main(){
      vec2 w=rest(texture(disp,s).xy); float y=q.y+dot(w,vec2(.9,.2))*2.6*comb(pg/view.y,w+1e-5); float u=q.x; vec4 fb=texture(fibre,pg/512.); float g=fb.r;
      float load=smoothstep(.25,.75,fbm(vec2(u*.0022,3.))); float hair=vn(vec2(u*.0035,y*17.))*.6+vn(vec2(u*.013,y*41.))*.4;
      float body=1.-smoothstep(.66+.26*fbm(vec2(u*.018,sign(y)*4.)),.99,abs(y)); float wet=smoothstep(-460.,0.,u-tip)*step(tip,len);
      float streak=vn(vec2(u*.0022,y*30.+9.))*.55+vn(vec2(u*.006,y*74.))*.45; float dry=smoothstep(.34,.60,hair*.50+streak*.34+load*.36+(g-.5)*.60+wet*.22+.06*(1.-abs(y)));
      float front=1.-smoothstep(-80.,26.,u-tip+100.*(vn(vec2(y*5.,u*.004))-.5)); float last=1.-smoothstep(-460.,-20.,u-len+260.*hair);
      float pool=smoothstep(.35,.86,abs(y))*.40; float a=body*dry*front*last*smoothstep(0.,150.,u+90.*(hair-.5));
      a*=(.30+.55*load+pool*load+.30*wet)*(.55+.75*streak); float mid=4.*min(a,1.)*(1.-min(a,1.)); a*=mix(1.,.45+.7*g+.8*fb.g,.7*mid); o=vec4(exp(-a*2.3*fade*INK),1.); }`,
  };

  const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const VS = { splat: SPLAT, brush: RECT, words: RECT, over: RECT, sign: RECT, making: RECT, flood: RECT, ring: RECT, river: MESH, fish: FISH };
  const P = {}, made = [];
  for (const k in FS) { const p = gl.createProgram(), v = compile(gl.VERTEX_SHADER, VS[k] || FULL), f = compile(gl.FRAGMENT_SHADER, HEAD + FS[k]); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p); made.push([k, p, v, f]); }
  for (const [k, p, v, f] of made) {                               // asked for together, checked together, so the browser can compile them side by side
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(k + ': ' + (gl.getShaderInfoLog(v) || '') + (gl.getShaderInfoLog(f) || '') + (gl.getProgramInfoLog(p) || ''));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = { l: gl.getUniformLocation(p, a.name), t: a.type }; }
    P[k] = { p, u };
  }
  /* set uniforms by name; textures take the next free unit */
  function use(name, vals) {
    const cur = P[name]; gl.useProgram(cur.p); let unit = 0;
    for (const k in vals) {
      const u = cur.u[k], v = vals[k]; if (!u) continue;
      if (u.t === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u.l, unit++); }
      else if (u.t === gl.FLOAT) gl.uniform1f(u.l, v); else if (u.t === gl.FLOAT_VEC2) gl.uniform2f(u.l, v[0], v[1]);
      else if (u.t === gl.FLOAT_VEC3) gl.uniform3f(u.l, v[0], v[1], v[2]); else gl.uniform4f(u.l, v[0], v[1], v[2], v[3]);
    }
  }

  /* ---------- textures and targets ---------- */
  const para = (f, wrap) => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f === 'mip' ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const w = wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); };
  function texture(src, o = {}) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    if (o.one) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D); para('mip', o.wrap); return t;
  }
  const blank = (() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); para(); return t; })();

  /* rice paper, made here so nothing has to be downloaded. R = fibres and tooth, G = long crossing fibres that show through thin washes, B = speckle */
  const fibre = (() => {
    const n = 1024, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }); let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    g.fillStyle = 'rgb(116,70,128)'; g.fillRect(0, 0, n, n); g.lineCap = 'round';
    const line = (x, y, a, l, b, col, w) => { g.strokeStyle = col; g.lineWidth = w; for (const ox of x > n / 2 ? [0, -n] : [0, n]) for (const oy of y > n / 2 ? [0, -n] : [0, n]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a) * l * .5 - Math.sin(a) * b, y + oy + Math.sin(a) * l * .5 + Math.cos(a) * b, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); } };
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 1500; i++) { const x = r() * n, y = r() * n, a = [.32, 1.38, 2.42][Math.floor(r() * 3)] + (r() - .5) * .34, l = 26 + r() * 62, m = 4 + Math.floor(r() * 5), s = 3.1 + r() * 2; for (let k = 0; k < m; k++) line((x - Math.sin(a) * s * k + n) % n, (y + Math.cos(a) * s * k + n) % n, a + (r() - .5) * .05, l * (.7 + .5 * r()), (r() - .5) * 5, `rgba(0,${60 + r() * 70 | 0},0,.8)`, .8 + r() * .7); }
    for (let i = 0; i < 2600; i++) line(r() * n, r() * n, r() * 6.283, 18 + r() * 60, (r() - .5) * 22, `rgba(${30 + r() * 46 | 0},0,0,.7)`, .6 + r() * .9);
    g.globalCompositeOperation = 'source-over'; const d = g.getImageData(0, 0, n, n), p = d.data;
    for (let i = 0; i < p.length; i += 4) { const e = r(); p[i] = Math.max(0, Math.min(255, p[i] + (e - .5) * 74)); p[i + 1] = Math.min(255, p[i + 1] + (r() - .5) * 26); p[i + 2] = r() * 255; p[i + 3] = 255; }
    return texture(d, { wrap: true });
  })();

  const FMT = { v: [gl.RG16F, gl.RG], s: [gl.R16F, gl.RED], c: [gl.RGBA16F, gl.RGBA] };
  function target(w, h, f, single) {
    const mk = () => { const t = gl.createTexture(), b = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t);
      if (f === 'm') gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); else gl.texImage2D(gl.TEXTURE_2D, 0, FMT[f][0], w, h, 0, FMT[f][1], gl.HALF_FLOAT, null);
      para(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return { t, b }; };
    let a = mk(), b = single ? a : mk(); return { w, h, get r() { return a.t; }, get wr() { return b.b; }, get rd() { return a.b; }, swap() { [a, b] = [b, a]; }, free() { for (const x of new Set([a, b])) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.b); } } };
  }
  const into = (fb, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); };

  /* ---------- geometry ---------- */
  const empty = gl.createVertexArray(), spVao = gl.createVertexArray(), spBuf = gl.createBuffer(), MAXS = 520;
  gl.bindVertexArray(spVao); gl.bindBuffer(gl.ARRAY_BUFFER, spBuf); gl.bufferData(gl.ARRAY_BUFFER, MAXS * 28, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribDivisor(0, 1); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12); gl.vertexAttribDivisor(1, 1); gl.bindVertexArray(null);
  function mesh(verts, idx, dynamic, stride = 4) {
    const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, verts, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    for (let i = 0; i < stride / 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, stride * 4, i * 16); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
    return { vao, n: idx.length, set(v) { gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, v); }, free() { gl.deleteVertexArray(vao); gl.deleteBuffer(vb); gl.deleteBuffer(ib); } };
  }

  /* ---------- the water itself ---------- */
  const S = { W: 1, H: 1, M: 0, dpr: 1, asp: 1, sx: 0, sy: 0, T: 0, level: 0, tint: [.90, .912, .905], swirl: 7, amb: .010, fade: 2.4, rough: .8 };
  let vel, prs, dvg, crl, dye, drf, msk, fsh, trl;
  const pushes = [], drops = [];
  let sized = '', out = { w: 1, h: 1, fb: null, t: null };
  /* The canvas itself is sized once and then left alone (on a computer, again when the window changes): resetting a canvas clears it, and
     one version of Safari's engine never shows it again. A device that can't keep up gets a smaller picture (`out`), enlarged at the end. */
  function size(W, H0, coarse, M = 0) {
    const key = [W, H0, coarse, M, S.level, devicePixelRatio].join(); if (key === sized) return; sized = key;
    const H = H0 + 2 * M; S.M = M; S.W = W; S.H = H; S.asp = W / H; const q = [1, .8, .64, .5][S.level], cap = coarse ? 1.7e6 : 4.6e6, full = Math.min(devicePixelRatio || 1, 2, Math.sqrt(cap / (W * H)));
    const cw = Math.round(W * full / 2) * 2, ch = Math.round(H * full / 2) * 2; if (!canvas.dataset.set || (!coarse && (canvas.width !== cw || canvas.height !== ch))) { canvas.width = cw; canvas.height = ch; canvas.dataset.set = 1; }
    S.dpr = full * q; if (out.t) { gl.deleteTexture(out.t); gl.deleteFramebuffer(out.fb); } out = { w: canvas.width, h: canvas.height, fb: null, t: null };
    if (q < 1) { const s = target(Math.round(canvas.width * q), Math.round(canvas.height * q), 'm', 1); out = { w: s.w, h: s.h, fb: s.rd, t: s.r }; }
    const fit = n => S.asp > 1 ? [Math.round(n * S.asp), Math.round(n)] : [Math.round(n), Math.round(n / S.asp)], a = fit(coarse ? 104 : 144), b = fit((coarse ? 380 : 540) * Math.max(q, .64)), c = fit(coarse ? 170 : 260), m = fit(coarse ? 110 : 150), f = Math.min(1, 1.35 / S.dpr), t = fit(coarse ? 360 : 520);
    if (vel) [vel, prs, dvg, crl, dye, drf, msk, fsh, trl].forEach(x => x.free());
    vel = target(...a, 'v'); prs = target(...a, 's'); dvg = target(...a, 's', 1); crl = target(...a, 's', 1); dye = target(...b, 'c'); drf = target(...c, 'c'); msk = target(...m, 'm'); trl = target(...t, 'c'); fsh = target(Math.round(out.w * f), Math.round(out.h * f), 'm', 1);
  }
  /* push(x,y,radius,vx,vy,strength): move the water.  drop(x,y,radius,{ink,red}): put pigment in it. CSS pixels. */
  const push = (x, y, r, vx, vy, k = 1) => { if (pushes.length < MAXS * 7) pushes.push(x / S.W, 1 - (y + S.M) / S.H, r / S.H, vx / S.H, -vy / S.H, 0, Math.min(1, k)); };
  const drop = (x, y, r, c) => { if (drops.length < MAXS * 7) drops.push(x / S.W, 1 - (y + S.M) / S.H, r / S.H, c.ink || 0, c.red || 0, 0, 0); };
  const tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  function splats(list, t, mode) {
    if (!list.length) return; into(t.rd, t.w, t.h); gl.enable(gl.BLEND); if (mode) gl.blendFunc(gl.ONE, gl.ONE); else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    use('splat', { asp: S.asp, mode }); gl.bindVertexArray(spVao); gl.bindBuffer(gl.ARRAY_BUFFER, spBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(list)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length / 7); gl.disable(gl.BLEND); gl.bindVertexArray(empty); list.length = 0;
  }
  let shift = [0, 0];
  /* dx, dy: how far the view has moved since the last frame */
  function step(dt, dx, dy, hold) {
    dt = Math.min(dt, 1 / 30); S.T += dt; const asp = S.asp, tx = [1 / vel.w, 1 / vel.h], still = [0, 0]; shift = [dx / S.W, -dy / S.H]; gl.disable(gl.BLEND); gl.bindVertexArray(empty);
    if (dx || dy) for (const t of [vel, prs]) { into(t.wr, t.w, t.h); use('advect', { vel: blank, src: t.r, shift, keep: [1, 1, 1, 1], asp, dt: 0 }); tri(); t.swap(); }
    splats(pushes, vel, 0); splats(drops, dye, 1);
    into(crl.wr, crl.w, crl.h); use('curl', { vel: vel.r, tx }); tri();
    into(vel.wr, vel.w, vel.h); use('force', { vel: vel.r, crl: crl.r, tx, asp, dt, swirl: S.swirl, amb: S.amb, T: S.T }); tri(); vel.swap();
    into(dvg.wr, dvg.w, dvg.h); use('div', { vel: vel.r, tx }); tri();
    for (let i = 0; i < 16; i++) { into(prs.wr, prs.w, prs.h); use('press', { prs: prs.r, dvg: dvg.r, tx }); tri(); prs.swap(); }
    into(vel.wr, vel.w, vel.h); use('grad', { prs: prs.r, vel: vel.r, tx }); tri(); vel.swap();
    const k = Math.exp(-dt * 1.15); into(vel.wr, vel.w, vel.h); use('advect', { vel: vel.r, src: vel.r, shift: still, keep: [k, k, 1, 1], asp, dt }); tri(); vel.swap();
    const f = Math.exp(-dt / S.fade); into(dye.wr, dye.w, dye.h); use('soak', { vel: vel.r, src: dye.r, fibre, shift, keep: [f, f, f, f], asp, dt, res: [dye.w, dye.h], view: [S.W, S.H], sx: S.sx, sy: S.sy, top: S.M }); tri(); dye.swap();
    into(drf.wr, drf.w, drf.h); use('drift', { vel: vel.r, src: drf.r, shift, asp, dt, hold }); tri(); drf.swap();
  }

  /* draw the koi into their layer, then refresh the wet copy and their shadows. list = [{coat, fins, red, show, form, bank, seed, far, from}] */
  function school(m, list, count, dt) {
    into(fsh.rd, fsh.w, fsh.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(m.vao);
    for (const k of list) { use('fish', { ...k, view: [S.W, S.H], top: S.M }); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, k.from * 2); }
    gl.disable(gl.BLEND); gl.bindVertexArray(empty);
    into(trl.wr, trl.w, trl.h); use('trail', { vel: vel.r, src: trl.r, fish: fsh.r, shift, res: [trl.w, trl.h], asp: S.asp, dt, keep: Math.exp(-dt / .42) }); tri(); trl.swap();
    into(msk.wr, msk.w, msk.h); use('cover', { src: fsh.r }); tri(); msk.swap();
    for (const d of [[1.5 / msk.w, 0], [0, 1.5 / msk.h]]) { into(msk.wr, msk.w, msk.h); use('blur', { src: msk.r, d }); tri(); msk.swap(); }
  }
  const base = () => ({ disp: drf.r, flow: vel.r, fish: fsh.r, fibre, view: [S.W, S.H], sx: S.sx, sy: S.sy, top: S.M });
  function begin(shade = 1) {
    into(out.fb, out.w, out.h); gl.disable(gl.BLEND); gl.bindVertexArray(empty); use('sheet', { ...base(), dye: dye.r, mask: msk.r, tint: S.tint, res: [dye.w, dye.h], T: S.T, shade }); tri();
    gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO);                             // from here on, everything multiplies like pigment
  }
  function koi() {
    const v = { ...base(), fish: fsh.r, trail: trl.r, rough: S.rough }; gl.bindVertexArray(empty); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); use('wet', { ...v, pass: 0 }); tri(); gl.blendFunc(gl.DST_COLOR, gl.ZERO); use('wet', { ...v, pass: 1 }); tri();
  }
  /* words that a koi is covering, brought back up through it */
  function over(rect, vals) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); quad('over', rect, { text: [0, 0, 1, 1], light: 0, ...vals, pass: 0 }); if (vals.light) return; gl.blendFunc(gl.DST_COLOR, gl.ZERO); quad('over', rect, { text: [0, 0, 1, 1], light: 0, ...vals, pass: 1 }); }
  /* a sheet lying on top of the koi */
  function paper(rect, vals) { gl.blendFunc(gl.DST_COLOR, gl.ZERO); quad('making', rect, { ...vals, pass: 0, pad: 120 }); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); quad('making', rect, { ...vals, pass: 1, pad: 2 }); gl.blendFunc(gl.DST_COLOR, gl.ZERO); }
  /* put the finished picture on the screen */
  function end() { gl.disable(gl.BLEND); if (!out.fb) return; into(null, canvas.width, canvas.height); gl.bindVertexArray(empty); use('copy', { src: out.t }); tri(); }
  /* rect = [x, y, w, h] on screen */
  function quad(name, rect, vals) { gl.bindVertexArray(empty); use(name, Object.assign(base(), { rect, pad: vals.pad || 0, rot: vals.rot || 0 }, vals)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  function strip(name, m, vals) { gl.bindVertexArray(m.vao); use(name, Object.assign(base(), vals)); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(empty); }

  return { gl, S, size, step, push, drop, school, begin, koi, over, paper, end, quad, strip, mesh, texture, blank, free: t => t && gl.deleteTexture(t) };
};
