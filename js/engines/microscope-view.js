// Что видно в окуляр: капля из пруда, луковая кожица, соль между поляроидами и крошечная табличка.
// Мир плоский, в тысячных долях миллиметра; у каждого жильца своя глубина, поэтому резким бывает то один, то другой.
// Всё рисуют программы для видеокарты: край тела остаётся гладким на любом увеличении, а размытие — это просто широкий край.
import * as T from '../../vendor/three.js';
import { texture } from '../materials.js';

const TAU = Math.PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, FACE = 'Georgia,"Times New Roman","Liberation Serif",serif', SANS = '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif';
// F — половина поля зрения, na — как быстро мылит мимо резкости, rng — сколько глубины на весь ход ползунка, best — где у этой линзы резко
export const LENS = [{ n: 4, F: 2250, na: .10, rng: 4000, best: 0 }, { n: 10, F: 900, na: .25, rng: 800, best: .13 }, { n: 40, F: 225, na: .65, rng: 170, best: -.11 }];
export const SLIDES = [{ name: 'Pond water', tag: ['Pond', 'water'], w: 2700, h: 2300 }, { name: 'Onion skin', tag: ['Onion', 'skin'], w: 2400, h: 1800 }, { name: 'Epsom salt', tag: ['Epsom', 'salt'], w: 2400, h: 1800 }, { name: 'Tiny plate', tag: ['Tiny', 'plate'], w: 1500, h: 1200 }];
export const THINGS = [
  { id: 'slipper', s: 0, name: 'Paramecium', fact: 'Paramecium. Thousands of hairs row it along', near: 'A little slipper is swimming about' },
  { id: 'algae', s: 0, name: 'Spirogyra', fact: 'Spirogyra. The green spiral feeds on light', near: 'Green threads hang at the top left' },
  { id: 'amoeba', s: 0, name: 'Amoeba', fact: 'Amoeba. It walks by pouring itself forward', near: 'Something shapeless creeps at the bottom left' },
  { id: 'rotifer', s: 0, name: 'Rotifer', fact: 'Rotifer. The wheels are only waving hairs', near: 'Someone spins two wheels at the bottom right' },
  { id: 'bear', s: 0, name: 'Water bear', fact: 'Water bear. Some have survived open space', near: 'Someone on eight legs walks at the top right' },
  { id: 'onion', s: 1, name: 'Onion cells', fact: 'One brick is one cell, the dot is its nucleus', near: 'Try 10× and make the walls sharp' },
  { id: 'salt', s: 2, name: 'Epsom salt', fact: 'Two crossed filters turn crystals to color', near: 'Drag along the edge to turn the slide' },
  { id: 'plate', s: 3, name: 'Tiny plate', fact: 'About as big as a grain of salt', near: 'Put the speck in the middle, then use 40×' }
];

/* ---------- общие слова всех программ ---------- */
const HEAD = `
varying vec2 p,q; uniform float F,soft,sg,time,con;
float ha(vec2 p){p=fract(p*vec2(.1031,.1130)+.37);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y*3.7);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);vec3 o=vec3(1.,0.,0.);vec4 h=vec4(ha(i),ha(i+o.xy),ha(i+o.yx),ha(i+o.xx));return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
float W;                                                                         // ширина края: точка экрана или размытие
float fl(float d){return 1.-smoothstep(-W,W,d);}                                 // внутри
float ln(float d,float t){return (1.-smoothstep(t*.4,t+W*1.3,abs(d)))*min(1.,t*1.25/(t*.5+W*.8));}  // линия толщиной 2t; мимо резкости бледнеет
float dot_(vec2 p,vec2 c,float r){return fl(length(p-c)-r)*min(1.,r*r/(r*r*.4+W*W*.35));}
float el(vec2 p,vec2 ab){float a=length(p/ab),b=length(p/(ab*ab));return b<1e-5?-min(ab.x,ab.y):a*(a-1.)/b;}
float sm(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float cap(vec2 p,vec2 a,vec2 b,float r0,float r1){vec2 e=b-a;float h=clamp(dot(p-a,e)/dot(e,e),0.,1.);return length(p-a-e*h)-mix(r0,r1,h);}
void ov(inout vec4 o,vec3 c,float a){a=clamp(a,0.,1.);float n=a+o.a*(1.-a);o=vec4(n>0.?(c*a+o.rgb*o.a*(1.-a))/n:c,n);}
// тело: прозрачная заливка, тёмный ободок с цветной каймой у края поля и светлая полоска, которая при наводке перебегает внутрь
void body(inout vec4 o,float d,vec3 c,float a,vec3 rc,float t){
  vec2 g=vec2(dFdx(d),dFdy(d));float e=dot(g,q)/max(1e-4,length(g))*dot(q,q)*F*.0045;
  ov(o,vec3(1.,1.,.97),ln(d-sg*(t+W*.9),t+W*.5)*.55*step(0.,abs(sg)-.01));
  ov(o,c,fl(d)*a);vec3 k=vec3(ln(d+t+e,t),ln(d+t,t),ln(d+t-e,t))*con;float m=max(k.r,max(k.g,k.b));ov(o,mix(vec3(1.),rc,k/max(m,1e-3)),m*.86);
}
`, VERT = `uniform vec2 pos,aim,ext;uniform float ang,rot,F,soft;varying vec2 p,q;vec2 rt(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}
void main(){p=position.xy*(ext+min(soft,260.)*1.7);q=rt(pos+rt(p,ang)-aim,rot)/F;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,position.z,1.);}`;

/* ---------- фон: вода, лук, соль, чистое стекло ---------- */
const BASE = `uniform float mode,light;uniform vec2 aim;uniform float rot;varying vec2 v;
vec3 water(vec2 w){
  vec3 c=vec3(.980,.990,.950)+.03*(nz(w*.0016+3.)-.5)-.02*nz(w*.006);
  for(int k=0;k<2;k++){float s=k==0?95.:210.;vec2 g=floor(w/s);float h=ha(g+float(k)*17.);vec2 o=(vec2(ha(g+3.1),ha(g+7.7))-.5)*.6+.13*vec2(sin(time*(.7+h)+h*40.),cos(time*(.9-h*.4)+h*23.));vec2 d=w-(g+.5+o)*s;float r=k==0?1.6+2.2*h:3.+5.*h*h;if(h>.35)c=mix(c,k==0?vec3(.42,.46,.34):vec3(.50,.44,.30),dot_(d,vec2(0.),r)*(k==0?.55:.5));}
  vec2 y=vec2(w.x*.8-w.y*.6,w.x*.6+w.y*.8);y+=26.*vec2(nz(w*.013),nz(w*.013+7.));float f=(nz(y*.017+9.)+.55*nz(vec2(y.x*.6+y.y*.8,y.y*.6-y.x*.8)*.041)+.3*nz(y.yx*.10))/1.85*nz(w*.0045+2.);c=mix(c,vec3(.60,.58,.42),smoothstep(.46,.60+W*.02,f)*.42/(1.+W*.05));return c;
}
vec3 onion(vec2 w){
  w=vec2(w.x*.985-w.y*.17,w.x*.17+w.y*.985);w.y+=9.*sin(w.x*.0049)+5.*sin(w.x*.013+1.);const float H=128.,L=430.;float j=floor(w.y/H),o=ha(vec2(j,4.))*L;w.x+=16.*sin((w.y-(j+.5)*H)*.035+j*2.);vec2 g=vec2(floor((w.x+o)/L),j),f=vec2(w.x+o-(g.x+.5)*L,w.y-(j+.5)*H);float h=ha(g);
  float dy=H*.5-abs(f.y),dx=(L*.5-abs(f.x))*.95,d=sm(dy,dx,22.);
  vec3 c=mix(vec3(.972,.935,.80),vec3(.955,.90,.70),h);c+=.03*(nz(w*.03)-.5);
  float s=abs(f.y)>H*.5*abs(f.x)/(L*.5)?f.x*sign(f.y):f.y*-sign(f.x)+1000.,sp=.8+h,u=s*sign(h-.5)-time*7.*sp;                      // зёрнышки текут вдоль стенок
  for(int k=0;k<2;k++){float st=k==0?11.:19.,i=floor(u/st),a=ha(vec2(i,h*91.+float(k)));float r=k==0?1.1:1.7;c=mix(c,vec3(.50,.33,.13),dot_(vec2(u-(i+.5)*st,d-7.5-a*7.-float(k)*3.),vec2(0.),r*(.7+.6*a))*.75*step(.25,a));}
  vec2 n=vec2((ha(g+5.)-.5)*L*.55,(ha(g+9.)-.5)*H*.36);vec2 e=f-n;float ns=length(e*vec2(.86,1.))-10.5;
  for(int k=0;k<4;k++){float a=1.57*float(k)+h*3.+.25*sin(time*.2+h*9.);vec2 b=vec2(cos(a),sin(a));float t=dot(e,b),z=dot(e,vec2(-b.y,b.x))+5.*sin(t*.09+h*9.);if(t>0.)c=mix(c,vec3(.74,.60,.34),ln(z,.8)*.5*smoothstep(2.,16.,d));}
  c=mix(c,vec3(.80,.55,.24),fl(ns)*.82);c=mix(c,vec3(.50,.27,.08),ln(ns+.7,.8)*.8*con);c=mix(c,vec3(.45,.22,.06),dot_(e,vec2(3.,2.),2.6)*.85+dot_(e,vec2(-4.,-2.),1.9)*.7);
  c=mix(c,vec3(.56,.36,.14),ln(d-1.7,1.5)*.85*con);c=mix(c,vec3(.93,.80,.50),ln(d,.8)*.8);return c;
}
vec3 salt(vec2 w){
  vec3 c=vec3(.012,.012,.02);
  for(int k=0;k<2;k++){
    float s=k==0?520.:240.;vec2 u=w/s+float(k)*vec2(7.3,2.1),g=floor(u);float best=-1e9,th=0.,id=0.;vec2 bl=vec2(0.);
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 n=g+vec2(float(x),float(y));float h=ha(n+1.7),a=h*3.1416+nz(n*.35)*3.;vec2 e=u-n-.5-(vec2(ha(n+4.4),ha(n+8.8))-.5)*.7;e=vec2(e.x*cos(a)+e.y*sin(a),-e.x*sin(a)+e.y*cos(a));vec2 l=vec2(.78+.3*h,.19+.17*ha(n+2.2));float d=min(l.y-abs(e.y),(l.x-abs(e.x)-abs(e.y)*.75)*.8);if(ha(n+6.1)>(k==0?.12:.5)&&d>best){best=d;th=a;id=h;bl=e;}}
    float d=best*s,cv=fl(-d);if(cv<=0.)continue;float z=clamp(d,0.,s*.22),G=(z*(k==0?5.:8.5)*(1.+.25*sin(bl.x*9.+id*30.))+190.*nz(bl*vec2(3.,9.)+id*50.))*(.75+.6*id)+60.;G=mix(G,floor(G/140.)*140.,.32);
    float I=pow(sin(2.*(th+rot)),2.);vec3 r=pow(sin(3.14159*G/vec3(640.,540.,445.)),vec3(2.));float fd=exp(-G*.00022);r=mix(vec3(.62),r,fd)*(.06+1.18*I);r*=.86+.14*nz(bl*vec2(12.,60.)+id*9.);r=mix(r,vec3(1.),.35*I*ln(d-3.,1.4));c=mix(c,r,cv);
  }
  return c;
}
vec3 clean(vec2 w){vec3 c=vec3(.985,.985,.965)-.02*nz(w*.004);vec2 g=floor(w/330.);float h=ha(g+2.);c=mix(c,vec3(.45),dot_(w-(g+.5+(vec2(ha(g),ha(g+5.))-.5)*.7)*330.,vec2(0.),2.+4.*h)*.5*step(.45,h));return c;}
void main(){W=sqrt(pow(F*length(fwidth(v))*.6,2.)+soft*soft);float c_=cos(rot),s_=sin(rot);vec2 e=v*dot(v,v)*F*.0032,w=aim+vec2(c_*v.x+s_*v.y,-s_*v.x+c_*v.y)*F;vec3 c;
  if(mode<.5)c=water(w);else if(mode<1.5)c=onion(w);else if(mode<2.5)c=salt(w);else c=clean(w);
  if(mode<1.9||mode>2.1){c*=vec3(1.,.992,.965)*(1.-.07*dot(v-vec2(.12,.2),v-vec2(.12,.2)));}
  gl_FragColor=vec4(clamp(c*light,0.,1.),1.);}`;
const BASEV = 'varying vec2 v,p,q;void main(){v=p=q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';

/* ---------- жильцы ---------- */
const WRAP = f => HEAD + f + '\nuniform float light;uniform vec2 ext;void main(){if(dot(q,q)>.975)discard;float sf=min(soft,260.);W=sqrt(pow(length(fwidth(p))*.6,2.)+sf*sf);vec4 o=vec4(1.,1.,1.,0.);draw(o);vec2 b=abs(p)/(ext+sf*1.7);o.a*=(1.-smoothstep(.93,.975,dot(q,q)))*(1.-smoothstep(.8,1.,max(b.x,b.y)));gl_FragColor=vec4(o.rgb*light,o.a);}';
const SLIPPER = WRAP(`uniform float roll,pump;
void draw(inout vec4 o){
  vec2 z=p;float x=z.x/122.;z.y-=8.*sin(x*2.3+.5);float h=37.-7.*x-5.*x*x;float d=el(z,vec2(122.,h)),s=atan(z.y/h,z.x/122.),cr=cos(roll),sr=sin(roll);
  if(d<16.&&d>-3.){float n=104.,fine=smoothstep(4.5,1.6,W),a=.5+.5*cos(s*n+d*.32*sin(s*7.-time*12.)+roll*3.),l=11.+2.5*sin(s*9.-time*12.);ov(o,vec3(.30,.33,.30),mix(.34,pow(a,3.)*1.1,fine)*smoothstep(l,l*.35,d)*step(-1.,d)*.62*con*min(1.,6./W));}
  body(o,d,vec3(.80,.84,.72),.50,vec3(.20,.25,.20),1.5);if(d>-1.)return;float in_=smoothstep(-1.,-5.,d);
  float gr=nz(z*.42+vec2(roll*2.,0.));ov(o,vec3(.48,.52,.38),in_*.42*smoothstep(.45,.8,gr)/(1.+W*.35));ov(o,vec3(.98,.99,.9),in_*.25*smoothstep(.35,.1,gr)/(1.+W*.35));
  {float l=sin(z.x*.95)*sin((z.y*(1.+.4*z.y*z.y/900.))*.95+roll*9.);ov(o,vec3(.35,.4,.3),in_*.16*smoothstep(.2,.9,l)*smoothstep(2.2,1.,W));}
  vec2 mn=vec2(-8.,9.*sr);ov(o,vec3(.60,.62,.52),fl(el(z-mn,vec2(27.,15.)))*(.42+.12*cr)*in_);ov(o,vec3(.33,.36,.28),ln(el(z-mn,vec2(27.,15.)),.8)*.35*in_);
  for(int i=0;i<7;i++){float f=float(i),a=f*.898+time*.045,r=4.6+2.6*fract(f*.618);vec2 c=vec2(74.*cos(a)-6.,(h-12.)*.72*sin(a));vec3 k=fract(f*.5)>.2?vec3(.52,.40,.18):vec3(.36,.46,.17);float e=length(z-c)-r;ov(o,k,fl(e)*.62*in_);ov(o,k*.5,ln(e+.7,.7)*.6*in_);}
  for(int i=0;i<2;i++){float f=float(i),t=fract(pump+f*.5),r=10.5*pow(t,.6)*(1.-smoothstep(.93,1.,t));vec2 c=vec2(f<.5?60.:-66.,(f<.5?-1.:1.)*8.*cr),e=z-c;float l=length(e),a=atan(e.y,e.x);float st=smoothstep(.55,.0,t)+smoothstep(.93,1.,t);ov(o,vec3(.97,.99,.93),in_*st*ln(sin(a*3.5)*l*.29,1.2+.6*st)*smoothstep(24.,9.,l)*step(2.,l)*.8);ov(o,vec3(.985,.995,.95),fl(l-r)*.85*in_);ov(o,vec3(.33,.38,.30),ln(l-r,.9)*.75*in_*step(1.5,r));}
  {float g=z.y-(6.*cr+.10*(z.x-20.)*cr),m=smoothstep(-8.,14.,z.x)*smoothstep(108.,84.,z.x);ov(o,vec3(.40,.44,.34),ln(g-2.,3.2)*m*(.30+.22*sr)*in_);ov(o,vec3(.97,.98,.9),ln(g+3.,1.6)*m*.4*in_);}
}`);
const AMOEBA = WRAP(`uniform vec3 blob[9];uniform vec2 flow,nuc;uniform float pump;
void draw(inout vec4 o){
  float d=1e9;for(int i=0;i<9;i++)d=sm(d,i<3?length(p-blob[i].xy)-blob[i].z:cap(p,blob[i].xy*.2,blob[i].xy,min(34.,blob[i].z+9.),blob[i].z),30.);d+=2.6*(nz(p*.035+flow*.02)-.5)*2.;
  body(o,d,vec3(.86,.87,.80),.42,vec3(.27,.27,.22),1.5);if(d>0.)return;float en=smoothstep(-7.,-22.,d);
  vec2 w=p-flow;float g=nz(w*.16),g2=nz(w*.45+9.);ov(o,vec3(.60,.58,.44),en*(.22+.30*g));ov(o,vec3(.36,.33,.20),en*.75*smoothstep(.66,.80,g2)*smoothstep(7.,1.5,W));ov(o,vec3(.98,.98,.92),en*.5*smoothstep(.26,.14,g2)*smoothstep(7.,1.5,W));
  for(int i=0;i<6;i++){float f=float(i),a=f*1.047+f*f*.3+time*.03;vec2 c=nuc+vec2(cos(a),sin(a))*(34.+9.*sin(f*2.+time*.11));float r=6.+4.*fract(f*.618),e=length(p-c)-r;vec3 k=mod(f,3.)<.5?vec3(.37,.48,.18):vec3(.56,.42,.20);ov(o,k,fl(e)*.66*en);ov(o,k*.5,ln(e+.8,.8)*.6*en);}
  {float t=fract(pump),r=15.*pow(t,.5)*(1.-smoothstep(.94,1.,t)),e=length(p-nuc-vec2(-52.,20.))-r;ov(o,vec3(.98,.99,.95),fl(e)*.85*en);ov(o,vec3(.36,.36,.30),ln(e,.9)*.7*en*step(2.,r));}
  {float e=el(p-nuc,vec2(19.,16.));ov(o,vec3(.74,.73,.62),fl(e)*.8*en);ov(o,vec3(.30,.28,.20),ln(e+.8,.9)*.75*en);ov(o,vec3(.42,.38,.26),en*fl(e+3.)*smoothstep(.45,.7,nz(p*.35))*.5);}
}`);
const ROTIFER = WRAP(`uniform float shut,sway;
void draw(inout vec4 o){
  float k=1.-.52*shut,op=1.-shut;vec2 z=p;z.x+=135.;z.y-=sway*18.*pow(max(z.x,0.)/240.,2.);z.x/=k;z.x-=135.;z.y*=mix(1.,.72,shut);
  vec2 c0=vec2(112.,31.),c1=vec2(112.,-31.);
  if(op>.5)for(int j=0;j<2;j++){float s=j==0?1.:-1.;vec2 e=z-vec2(118.,31.*s);float l=length(e),a=atan(e.y*s,e.x);for(int m=0;m<3;m++){float R=44.+17.*float(m),n=6.+3.*float(m),u=a*n/6.2832+time*(.62-.12*float(m)),i=floor(u);float h=ha(vec2(i-floor(time*.0),float(m)+7.*s));vec2 t=vec2((fract(u)-.5)*6.2832*R/n,l-R-7.*sin(a*2.+float(m)));ov(o,vec3(.36,.38,.28),dot_(t,vec2(0.),1.7+1.1*fract(h*7.))*.6*smoothstep(-.35,.25,cos(a))*(op*2.-1.));}}   // соринки, которые крутит водоворот
  float ft=min(cap(z,vec2(-104.,0.),vec2(-134.,7.),4.4,1.6),cap(z,vec2(-104.,0.),vec2(-134.,-7.),4.4,1.6));ft=sm(ft,cap(z,vec2(-50.,0.),vec2(-108.,0.),13.,5.5),6.);body(o,ft,vec3(.86,.85,.74),.5,vec3(.30,.28,.18),1.1);
  float b=el(z-vec2(-2.,0.),vec2(68.,37.));b=sm(b,cap(z,vec2(40.,0.),vec2(92.,0.),27.,23.),18.);
  for(int j=0;j<2;j++){float s=j==0?1.:-1.;vec2 e=z-vec2(112.,31.*s);float r=26.*op+3.;b=sm(b,cap(z,vec2(84.,12.*s),vec2(107.,28.*s),12.,10.),10.);
    float d=el(e,vec2(r*.62,r));if(op>.15){float a=atan(e.y*s/r,e.x/(r*.62)),wv=a*3.-time*9.,n=22.,hair=pow(.5+.5*cos(a*n+sin(wv)*1.2),2.),l=9.+7.*pow(.5+.5*cos(a*5.-time*10.),2.);ov(o,vec3(.25,.26,.18),smoothstep(l,l*.2,d)*step(-1.5,d)*mix(.42,hair,smoothstep(4.,1.6,W))*.85*con);ov(o,vec3(.86,.87,.74),fl(d)*.5);float sp=pow(.5+.5*cos(a*7.-time*8.),6.);ov(o,vec3(.30,.31,.2),sp*smoothstep(-r*.55,-1.,d)*fl(d)*.6);ov(o,vec3(.24,.24,.15),ln(d+1.2,1.4)*.85*con);}}
  body(o,b,vec3(.88,.87,.76),.52,vec3(.28,.26,.16),1.4);if(b>-1.)return;float in_=smoothstep(-1.,-6.,b);
  for(int i=0;i<4;i++){float x=-46.+30.*float(i);ov(o,vec3(.40,.38,.26),ln(z.x-x+z.y*z.y*.004,.8)*.35*in_);}
  {float e=el(z-vec2(-14.,3.),vec2(40.,19.));ov(o,vec3(.62,.44,.16),fl(e)*.62*in_*(.75+.5*nz(z*.17)));ov(o,vec3(.40,.26,.08),ln(e+1.,1.)*.5*in_);}
  ov(o,vec3(.55,.50,.34),ln(z.y,2.4)*smoothstep(30.,40.,z.x)*smoothstep(100.,86.,z.x)*.6*in_);
  {float w=2.2+2.4*pow(.5+.5*sin(time*7.),2.);vec2 e=z-vec2(38.,0.);ov(o,vec3(.80,.79,.66),fl(length(e)-15.)*.75*in_);ov(o,vec3(.30,.27,.16),ln(length(e)-15.,1.)*.7*in_);for(int j=0;j<2;j++){float s=j==0?1.:-1.;ov(o,vec3(.16,.13,.07),fl(el(e-vec2(0.,s*(3.6+w)),vec2(8.5,3.2)))*.9*in_);}}      // жуёт без остановки
  for(int j=0;j<2;j++){float s=j==0?1.:-1.;ov(o,vec3(.78,.10,.06),dot_(z,vec2(88.,8.5*s),3.4)*.95*in_);}
}`);
const ALGAE = WRAP(`uniform float seed,len;
void draw(inout vec4 o){
  vec2 z=p;z.y-=30.*sin(z.x*.0017+seed)+9.*sin(z.x*.0052+seed*2.)+4.*sin(time*.35+z.x*.003+seed);const float R=23.,C=132.;float d=max(abs(z.y)-R,abs(z.x)-len);if(d>12.+W*2.)return;
  float cx=z.x+seed*40.,i=floor(cx/C),f=cx-(i+.5)*C,e=C*.5-abs(f),in_=fl(d+2.5)*smoothstep(1.,5.,e);body(o,d,vec3(.90,.95,.80),.46,vec3(.22,.32,.14),1.3);if(d>0.)return;
  float ph=z.x*.082+ha(vec2(i,seed))*6.,A=16.4;
  for(int b=0;b<2;b++)for(int t=0;t<2;t++){float a=ph+3.1416*float(t),s=sin(a),c=cos(a),fr=b==0?-1.:1.;if(c*fr<-.12)continue;float y=(z.y-A*s)/sqrt(1.+pow(A*.082*c,2.)),w=4.3+1.3*sin(z.x*.9+3.*nz(vec2(z.x*.3,seed)));float k=fl(abs(y)-w)*in_*smoothstep(-.12,.2,c*fr);ov(o,b==0?vec3(.47,.68,.32):vec3(.20,.50,.13),k*(b==0?.5:.88));ov(o,vec3(.10,.30,.06),ln(abs(y)-w+.6,.7)*in_*(b==0?.2:.65)*smoothstep(-.12,.2,c*fr));
    if(b==1){float n=floor(a/.9),x=(a-(n+.5)*.9)/.082;ov(o,vec3(.80,.92,.55),dot_(vec2(x,y),vec2(0.),2.5)*in_*.9);ov(o,vec3(.12,.30,.07),ln(length(vec2(x,y))-2.7,.5)*in_*.6);}}
  {float n=el(vec2(f,z.y),vec2(8.,6.));ov(o,vec3(.82,.84,.66),fl(n)*.7*in_);ov(o,vec3(.36,.40,.22),ln(n,.8)*.6*in_);ov(o,vec3(.40,.38,.2),dot_(vec2(f,z.y),vec2(0.),2.)*.8*in_);}
  ov(o,vec3(.25,.36,.17),ln(e,1.5)*fl(d)*.85*con);ov(o,vec3(.96,.98,.86),ln(e-3.,1.)*fl(d+2.)*.5);
}`);
const BEAR = WRAP(`uniform float gait,wave,turn;
float leg(vec2 z,int i,float s,out vec2 tip){float f=float(i),x=94.-68.*f,sw=sin(gait+f*2.1+(s>0.?0.:3.1416));vec2 a=vec2(x-4.,s*40.);tip=vec2(x+9.+19.*sw,s*(99.+5.*cos(gait+f*2.1+(s>0.?0.:3.1416))));if(i==0&&s>0.)tip=mix(tip,vec2(x+44.+13.*sin(time*13.),s*106.),wave);return cap(z,a,tip,23.,13.);}
void claws(inout vec4 o,vec2 z,vec2 t,vec2 dir){for(int c=0;c<4;c++){float a=(float(c)-1.5)*.36;vec2 e=vec2(dir.x*cos(a)-dir.y*sin(a),dir.x*sin(a)+dir.y*cos(a)),b=t+e*23.+vec2(4.,0.);ov(o,vec3(.26,.15,.06),fl(cap(z,t+e*9.,b,1.9,.7))*.9*min(1.,3./W));}}
void draw(inout vec4 o){
  vec2 z=p;z.y-=6.*sin(z.x*.013-gait*1.)+turn*z.x*z.x*.0009;vec3 skin=vec3(.93,.81,.60),rc=vec3(.40,.24,.11);vec2 t;
  for(int s=0;s<2;s++){float g=s==0?1.:-1.,sw=9.*sin(gait+4.2+(g>0.?0.:3.1416));vec2 a=vec2(-128.,g*18.),b=vec2(-187.+sw,g*38.);claws(o,z,b,normalize(b-a));body(o,cap(z,a,b,19.,12.5),skin*.97,.80,rc,1.7);}
  for(int s=0;s<2;s++)for(int i=0;i<3;i++){float g=s==0?1.:-1.,d=leg(z,i,g,t);claws(o,z,t,normalize(vec2(.12,g)));body(o,d,skin*.97,.80,rc,1.7);}
  float hd=sm(el(z-vec2(158.,0.),vec2(39.,41.)),el(z-vec2(192.,0.),vec2(15.,14.)),12.);
  float b=el(z-vec2(-108.,0.),vec2(57.,50.));b=sm(b,el(z-vec2(-44.,0.),vec2(62.,65.)),17.);b=sm(b,el(z-vec2(30.,0.),vec2(62.,67.)),17.);b=sm(b,el(z-vec2(97.,0.),vec2(52.,57.)),17.);b=sm(b,hd,14.);
  body(o,b,skin,.84,rc,2.);if(b>-1.)return;float in_=smoothstep(-1.,-8.,b);
  ov(o,vec3(1.,.95,.80),in_*.55*smoothstep(-34.,-8.,b)*smoothstep(.2,.8,nz(z*.03)));
  {float e=el(z-vec2(-34.,2.*sin(gait)),vec2(82.,27.)),n=nz(z*.085+3.);ov(o,mix(vec3(.45,.40,.13),vec3(.36,.22,.08),n),fl(e+5.*(n-.5)*2.)*.72*in_);}
  for(int i=0;i<16;i++){float f=float(i),a=f*2.4,r=sqrt((f+.7)/16.);vec2 c=vec2(-10.+122.*r*cos(a),44.*r*sin(a)+3.*sin(gait+f));float R=5.+3.*fract(f*.618),e=length(z-c)-R;ov(o,vec3(.99,.93,.76),fl(e)*.62*in_);ov(o,vec3(.55,.36,.16),ln(e+.8,.8)*.55*in_);}      // запасные клеточки плавают внутри
  for(int i=0;i<4;i++){float x=i==0?-78.:i==1?-6.:i==2?65.:128.;ov(o,vec3(.52,.33,.16),ln(z.x-x+z.y*z.y*(.0045-.001*float(i)),1.2)*.55*in_);ov(o,vec3(1.,.95,.82),ln(z.x-x-4.+z.y*z.y*(.0045-.001*float(i)),1.6)*.4*in_);}
  ov(o,vec3(.62,.42,.22),ln(z.y,1.7)*smoothstep(112.,118.,z.x)*smoothstep(204.,198.,z.x)*.8*in_);{float e=el(z-vec2(106.,0.),vec2(18.,14.));ov(o,vec3(.80,.60,.36),fl(e)*.75*in_);ov(o,vec3(.42,.25,.11),ln(e+1.,1.)*.75*in_);}
  for(int s=0;s<2;s++){float g=s==0?1.:-1.;ov(o,vec3(.42,.26,.12),fl(cap(z,vec2(126.,g*9.),vec2(186.,g*2.6),1.7,.8))*.7*in_);ov(o,vec3(.07,.05,.05),dot_(z,vec2(168.,g*18.),5.6)*.97);ov(o,vec3(1.),dot_(z,vec2(169.8,g*18.+1.8),1.7)*.95);}
}`);
const PLATE = HEAD + `uniform float light;uniform sampler2D map;uniform vec2 ext;void main(){if(dot(q,q)>.975)discard;vec2 u=p/ext*.5+.5;float b=log2(1.+soft/ext.x*420.),k=0.,a=0.;for(int i=0;i<12;i++){a+=2.399963;float r=sqrt((float(i)+.5)/12.);k+=texture2D(map,u+vec2(cos(a),sin(a))*r*soft/(2.*ext),b).a;}k/=12.;k*=1.-smoothstep(.93,.975,dot(q,q));gl_FragColor=vec4(vec3(.16,.12,.07)*light,k*.95);}`;

/* ---------- поверх картинки: тень по краю, кольцо находки, стрелка ---------- */
const OVER = `varying vec2 v;uniform vec3 hit;uniform vec2 go;uniform float time,dark;
void main(){float r=length(v),px=fwidth(v.x);float vg=1.-(1.-.34*pow(r,5.))*(1.-smoothstep(.972,.992,r));vec4 o=vec4(0.,0.,0.,vg);
  if(hit.z<1.){float R=mix(.10,.52,1.-pow(1.-hit.z,3.)),k=(1.-smoothstep(.008,.008+px*1.5,abs(length(v-hit.xy)-R)))*(1.-smoothstep(.45,1.,hit.z));o=mix(o,vec4(1.,.55,.08,1.),k);}
  float g=length(go);if(g>.01){vec2 d=go/g,n=vec2(-d.y,d.x);float a=dot(v,d)-.80-.02*sin(time*4.),b=abs(dot(v,n)),t=max(-(a+.045),a+b*1.55-.05),k=(1.-smoothstep(-px,px,t))*min(1.,g),e=(1.-smoothstep(.012,.012+px*2.,abs(t)))*min(1.,g);o=mix(o,vec4(1.,1.,1.,1.),e);o=mix(o,vec4(1.,.55,.08,1.),k);}
  gl_FragColor=o;}`;

/* ---------- сборка картинки ---------- */
const plateMap = () => { const t = texture(1024, 640, g => { g.strokeStyle = g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeRect(26, 26, 972, 588); g.lineWidth = 4; g.strokeRect(50, 50, 924, 540); for (const [x, y] of [[84, 84], [940, 84], [84, 556], [940, 556]]) { g.lineWidth = 4; g.beginPath(); g.arc(x, y, 17, 0, TAU); g.stroke(); g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); } g.font = `700 104px ${FACE}`; g.fillText('If you can', 512, 142); g.fillText('read this,', 512, 256); g.fillText('you built', 512, 370); g.fillText('it well', 512, 484); g.lineWidth = 5; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(512 + k * 210, 488); g.bezierCurveTo(512 + k * 260, 450, 512 + k * 300, 526, 512 + k * 350, 488); g.stroke(); } }, { srgb: false, repeat: false }); return t; };
const nameCanvas = () => texture(768, 128, () => {}, { repeat: false });

export function makeView(M, bezel) {
  const root = new T.Group(), sh = { F: { value: 2250 }, aim: { value: new T.Vector2() }, rot: { value: 0 }, time: { value: 0 }, light: { value: 1 }, con: { value: 1 } }, quad = new T.PlaneGeometry(2, 2), flags = { noGhost: true, noBox: true };
  const bu = { ...sh, mode: { value: 0 }, soft: { value: 0 }, sg: { value: 0 } }, base = new T.Mesh(new T.CircleGeometry(1, 96), new T.ShaderMaterial({ uniforms: bu, vertexShader: BASEV, fragmentShader: HEAD.replace('varying vec2 p,q;', 'varying vec2 p,q;') + BASE, toneMapped: false })); base.renderOrder = 4; root.add(base);
  const add = (frag, ext, u = {}, z = 0) => { const un = { ...sh, pos: { value: new T.Vector2() }, ang: { value: 0 }, ext: { value: new T.Vector2(...ext) }, soft: { value: 0 }, sg: { value: 0 }, ...u }, m = new T.Mesh(quad, new T.ShaderMaterial({ uniforms: un, vertexShader: VERT, fragmentShader: frag, transparent: true, depthWrite: false, toneMapped: false })); m.frustumCulled = false; m.renderOrder = 5; m.position.z = .004; m.userData.z = z; root.add(m); return { m, u: un, z, R: Math.hypot(...ext) }; };
  const algae = [[-1000, 1420, -.30, .4, 1250], [-1250, 1180, -.16, 2.1, 1020], [-700, 1660, -.42, 4.4, 900]].map(([x, y, a, seed, len], i) => { const o = add(ALGAE, [len + 30, 90], { seed: { value: seed }, len: { value: len } }, [-14, 22, -30][i]); o.u.pos.value.set(x, y); o.u.ang.value = a; return o; });
  const amoeba = add(AMOEBA, [330, 330], { blob: { value: Array.from({ length: 9 }, () => new T.Vector3()) }, flow: { value: new T.Vector2() }, nuc: { value: new T.Vector2() }, pump: { value: 0 } }, -24), rotifer = add(ROTIFER, [260, 170], { shut: { value: 0 }, sway: { value: 0 } }, 10), bear = add(BEAR, [270, 175], { gait: { value: 0 }, wave: { value: 0 }, turn: { value: 0 } }, -8);
  const swim = [[122, 1], [104, .8]].map((q, i) => add(SLIPPER, [150, 75], { roll: { value: i * 2 }, pump: { value: i * .3 } }, i ? -20 : 26)), plate = add(PLATE, [150, 94], { map: { value: plateMap() } }, 0);
  const ou = { hit: { value: new T.Vector3(0, 0, 9) }, go: { value: new T.Vector2() }, time: sh.time, dark: { value: 0 } }, over = new T.Mesh(new T.CircleGeometry(1.004, 96), new T.ShaderMaterial({ uniforms: ou, vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: OVER, transparent: true, depthWrite: false, toneMapped: false })); over.position.z = .008; over.renderOrder = 6; root.add(over);
  const tex = nameCanvas(), name = new T.Mesh(new T.PlaneGeometry(1.32, .22), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 })); name.position.set(0, -.62, .012); name.renderOrder = 7; root.add(name);
  if (bezel) root.add(bezel); root.traverse(o => { Object.assign(o.userData, flags); o.castShadow = o.receiveShadow = false; });

  const V2 = (x, y) => new T.Vector2(x, y), st = { swim: [{ x: -420, y: 260, a: .5, v: 1, w: 0, t: 0, back: 0, roll: 0 }, { x: 700, y: 700, a: 2.6, v: .8, w: 0, t: 0, back: 0, roll: 2 }], am: { x: -1350, y: -900, a: .4, arms: Array.from({ length: 6 }, (_, i) => ({ a: i * 1.05, l: 40, to: 60, t: i * .7 })), fx: 0, fy: 0 }, ro: { x: 1180, y: -1080, a: 2.35, shut: 0, to: 0, t: 5 }, be: { x: 1980, y: 1560, a: 2.5, g: 0, t: 0, stop: 0, wave: 0, turn: 0 } };
  const things = { slipper: st.swim[0], amoeba: st.am, rotifer: st.ro, bear: st.be }, F0 = LENS[0].F;
  let label = '';
  const me = {
    root, sh, over: ou, name, st,
    // где сейчас жилец; у нитей — ближняя к взгляду точка, лук и соль всюду
    where(id, aim) {
      if (id === 'algae') { let best, bd = 1e9, bz = 0; for (const o of algae) { const c = o.u.pos.value, a = o.u.ang.value, L = o.u.len.value - 150, dx = aim.x - c.x, dy = aim.y - c.y, t = clamp(dx * Math.cos(a) + dy * Math.sin(a), -L, L), s = o.u.seed.value, y = 30 * Math.sin(t * .0017 + s) + 9 * Math.sin(t * .0052 + s * 2), q = V2(c.x + t * Math.cos(a) - y * Math.sin(a), c.y + t * Math.sin(a) + y * Math.cos(a)), d = q.distanceTo(aim); if (d < bd) { bd = d; best = q; bz = o.z; } } return { x: best.x, y: best.y, z: bz }; }
      if (id === 'slipper') return [...st.swim].map((o, i) => ({ x: o.x, y: o.y, z: swim[i].z })).sort((a, b) => Math.hypot(a.x - aim.x, a.y - aim.y) - Math.hypot(b.x - aim.x, b.y - aim.y))[0];
      if (id === 'onion' || id === 'salt') return { x: aim.x, y: aim.y, z: 0 }; if (id === 'plate') return { x: 0, y: 0, z: 0 }; const o = things[id]; return { x: o.x, y: o.y, z: { amoeba, rotifer, bear }[id].z };
    },
    write(text, light) { if (text === label) return; label = text; const c = tex.image, g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); if (text) { g.font = `600 74px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 18; g.strokeStyle = light ? 'rgba(0,0,0,.65)' : 'rgba(255,255,255,.82)'; g.strokeText(text, 384, 66); g.fillStyle = light ? '#fff' : '#22201c'; g.fillText(text, 384, 66); } tex.needsUpdate = true; },
    // жизнь в капле: скорость меряем полем зрения, чтобы и в сильную линзу успеть рассмотреть
    live(dt, F, aim) {
      const pace = clamp(F / 900, .2, 1.9), rnd = Math.random;
      st.swim.forEach((o, i) => {
        const v = 95 * pace * o.v; o.roll += dt * (o.back > 0 ? -1.5 : 1.6) * clamp(pace, .35, 1); o.t -= dt; if (o.back > 0) { o.back -= dt; o.x -= Math.cos(o.a) * v * .8 * dt; o.y -= Math.sin(o.a) * v * .8 * dt; if (o.back <= 0) o.turn = (rnd() < .5 ? -1 : 1) * (.9 + rnd() * .9); }
        else if (Math.abs(o.turn || 0) > .02) { const k = Math.sign(o.turn) * Math.min(Math.abs(o.turn), dt * 1.5); o.a += k; o.turn -= k; } else { o.a += Math.sin(o.roll) * .10 * dt; o.x += Math.cos(o.a) * v * dt; o.y += Math.sin(o.a) * v * dt; }
        if (o.back <= 0 && Math.abs(o.turn || 0) <= .02) { const far = Math.hypot(o.x - (i ? 500 : -150), o.y - 100) > (i ? 900 : 700), out = far && Math.cos(o.a - Math.atan2(100 - o.y, (i ? 500 : -150) - o.x)) < .3; if (out || o.t < 0) { o.back = out ? .7 : .45; o.t = 9 + rnd() * 9; } }
        const u = swim[i].u, q = Math.sin(o.roll) * 9; u.pos.value.set(o.x - Math.sin(o.a) * q, o.y + Math.cos(o.a) * q); u.ang.value = o.a + Math.cos(o.roll) * .07; u.roll.value = o.roll; u.pump.value += dt * .11; if (i) u.ext.value.set(150, 75);
      });
      { const o = st.am, u = amoeba.u, k = dt * clamp(pace, .4, 1.2); o.a += Math.sin(u.time.value * .05) * .02 * k; o.x += Math.cos(o.a) * 5 * k; o.y += Math.sin(o.a) * 5 * k; if (Math.hypot(o.x + 1350, o.y + 900) > 220) o.a = Math.atan2(-900 - o.y, -1350 - o.x); o.fx -= Math.cos(o.a) * 5 * k; o.fy -= Math.sin(o.a) * 5 * k; const b = u.blob.value; b[0].set(0, 0, 62); b[1].set(-46, 14, 44); b[2].set(34, -22, 40);
        o.arms.forEach((m, i) => { m.t -= k; if (m.t < 0) { m.t = 5 + rnd() * 6; const f = Math.cos(m.a - o.a); m.to = rnd() < .5 + .3 * f ? 95 + rnd() * 75 : 24; if (m.to < 40 && m.l < 45) m.a = o.a + (rnd() - .5) * 4.2; } m.l += (m.to - m.l) * (1 - Math.exp(-k * .33)); b[3 + i].set(Math.cos(m.a) * (30 + m.l), Math.sin(m.a) * (30 + m.l), 17 + 13 * clamp(1 - m.l / 190, 0, 1)); }); u.pos.value.set(o.x, o.y); u.flow.value.set(o.fx + 6 * Math.sin(u.time.value * .3), o.fy); u.nuc.value.set(8 + 5 * Math.sin(u.time.value * .17), 6); u.pump.value += k * .07; }
      { const o = st.ro, u = rotifer.u; o.t -= dt; if (o.t < 0) { o.to = o.to ? 0 : 1; o.t = o.to ? .7 : 6 + rnd() * 6; } o.shut += (o.to - o.shut) * (1 - Math.exp(-dt * (o.to ? 14 : 2.2))); u.shut.value = o.shut; u.sway.value = Math.sin(u.time.value * .5); u.pos.value.set(o.x, o.y); u.ang.value = o.a; }
      { const o = st.be, u = bear.u, k = clamp(pace, .35, 1); o.stop = Math.max(0, o.stop - dt); const go = o.stop > 0 ? 0 : 1; o.go = (o.go ?? 1) + (go - (o.go ?? 1)) * (1 - Math.exp(-dt * 5)); o.g += dt * 3.4 * o.go * lerp(.6, 1, k); o.x += Math.cos(o.a) * 24 * k * dt * o.go; o.y += Math.sin(o.a) * 24 * k * dt * o.go; const back = Math.atan2(1560 - o.y, 1980 - o.x), far = Math.hypot(o.x - 1980, o.y - 1560) > 190, s = far ? Math.atan2(Math.sin(back - o.a), Math.cos(back - o.a)) : .35 * Math.sin(u.time.value * .23); o.turn += (clamp(s, -1, 1) - o.turn) * (1 - Math.exp(-dt * 1.5)); o.a += o.turn * .32 * dt * o.go; o.wave += ((o.stop > .5 ? 1 : 0) - o.wave) * (1 - Math.exp(-dt * 7)); u.gait.value = o.g; u.wave.value = o.wave; u.turn.value = o.turn; u.pos.value.set(o.x, o.y); u.ang.value = o.a; }
    },
    // разложить картинку: препарат, где стоим, насколько мимо резкости (в тысячных, со знаком)
    set({ slide, aim, F, rot, dz, na, light, con, dt }) {
      sh.F.value = F; sh.aim.value.set(aim.x, aim.y); sh.rot.value = rot; sh.light.value = light; sh.con.value = con; sh.time.value = (sh.time.value + dt) % 1000; bu.mode.value = slide; const f = z => { const d = dz - z; return [Math.max(0, Math.abs(d) - 2) * na, clamp(d * na / F * 90, -1, 1)]; }; [bu.soft.value, bu.sg.value] = f(0); if (!slide) this.live(dt, F, aim);
      for (const o of [...algae, amoeba, rotifer, bear, ...swim]) { const c = o.u.pos.value; o.m.visible = slide === 0 && Math.hypot(c.x - aim.x, c.y - aim.y) < F + o.R; if (o.m.visible) [o.u.soft.value, o.u.sg.value] = f(o.z); } plate.m.visible = slide === 3; if (slide === 3) [plate.u.soft.value] = f(0);
    }
  };
  return me;
}
