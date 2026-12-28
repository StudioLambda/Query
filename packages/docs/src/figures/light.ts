/**
 * How many of each thing a shader has room for.
 */
export interface LightSizes {
  /**
   * In `uLow` and `uHigh`: two corners. `uCorners` says how round they are.
   */
  readonly boxes: number

  /**
   * In `uColumns`: x, y, radius and height.
   */
  readonly columns: number

  /**
   * Round solids that lie in any direction, in `uAxisFrom` and `uAxisTo`:
   * two ends, the radius, and 1 when the ends are round too.
   */
  readonly rounds: number

  /**
   * In `uLamps` and `uColors`: x, y, z and size, and the color.
   */
  readonly lamps: number

  /**
   * Things that glow, in `uFrom` and `uTo`: two ends, the radius and the
   * power. The last number of `uTint` tells a capsule from a spark.
   */
  readonly rods: number

  /**
   * In `uGlass`: x, y, radius and top. `uGlow` has the color and the bottom.
   */
  readonly glasses: number

  /**
   * In `uPanels`: the middle and the power.
   */
  readonly panels: number
}

/**
 * Lets lamps light a drawing. The solids of the drawing are traced again
 * as boxes and columns, so each face takes the light it would, and each
 * solid leaves a shadow. The canvas only adds light, over the lines.
 */
export function lightGlsl({ boxes, columns, rounds, lamps, rods, glasses, panels }: LightSizes) {
  return `
uniform vec3 uLow[${boxes}];
uniform vec3 uHigh[${boxes}];
uniform float uCorners[${boxes}];
uniform vec4 uColumns[${columns}];
uniform vec4 uLamps[${lamps}];
uniform vec3 uColors[${lamps}];
uniform vec4 uAxisFrom[${rounds}];
uniform vec4 uAxisTo[${rounds}];
struct Hit{float t;vec3 n;};

Hit trace(vec3 o,vec3 V){
  Hit hit=Hit(-1e5,vec3(0.));
  for(int i=0;i<${boxes};i++){
    vec3 far=(uHigh[i]-o)/V;
    vec3 near=(uLow[i]-o)/V;
    float t=min(far.x,min(far.y,far.z));
    if(t<=max(near.x,max(near.y,near.z))||t<=hit.t)continue;
    vec3 n=t==far.z?vec3(0.,0.,1.):t==far.x?vec3(1.,0.,0.):vec3(0.,1.,0.);
    // The corners are round, as in the drawing.
    float r=uCorners[i];
    vec2 inner=(uHigh[i].xy-uLow[i].xy)*.5-r;
    vec2 side=o.xy+V.xy*t-(uHigh[i].xy+uLow[i].xy)*.5;
    vec2 over=abs(side)-inner;
    if(min(over.x,over.y)>0.&&dot(over,over)>r*r){
      vec2 e=o.xy-(uHigh[i].xy+uLow[i].xy)*.5-sign(side)*inner;
      float a=dot(V.xy,V.xy);
      float b=dot(e,V.xy);
      float d=b*b-a*(dot(e,e)-r*r);
      if(d<=0.)continue;
      t=(sqrt(d)-b)/a;
      float z=o.z+V.z*t;
      if(z<uLow[i].z||z>uHigh[i].z||t<=hit.t)continue;
      n=vec3((e+V.xy*t)/r,0.);
    }
    hit=Hit(t,n);
  }
  for(int i=0;i<${columns};i++){
    vec4 c=uColumns[i];
    float top=(c.w-o.z)/V.z;
    vec2 q=o.xy+V.xy*top-c.xy;
    if(dot(q,q)<c.z*c.z&&top>hit.t){hit.t=top;hit.n=vec3(0.,0.,1.);}
    vec2 e=o.xy-c.xy;
    float a=dot(V.xy,V.xy);
    float b=dot(e,V.xy);
    float d=b*b-a*(dot(e,e)-c.z*c.z);
    if(d>0.){
      float t=(-b+sqrt(d))/a;
      float z=o.z+V.z*t;
      if(z>0.&&z<c.w&&t>hit.t){hit.t=t;hit.n=vec3((e+V.xy*t)/c.z,0.);}
    }
  }
  for(int i=0;i<${rounds};i++){
    vec3 axis=uAxisTo[i].xyz-uAxisFrom[i].xyz;
    vec3 e=o-uAxisFrom[i].xyz;
    float r=uAxisFrom[i].w;
    float l=dot(axis,axis);
    float av=dot(axis,V);
    float ae=dot(axis,e);
    float a=l-av*av;
    float b=l*dot(e,V)-ae*av;
    float d=b*b-a*(l*dot(e,e)-ae*ae-r*r*l);
    if(d<0.)continue;
    d=sqrt(d);
    float t=(d-b)/a;
    float along=ae+t*av;
    vec3 n=(e+t*V-axis*along/l)/r;
    if(along<0.||along>l){
      float end=along<0.?0.:1.;
      if(uAxisTo[i].w>.5){
        vec3 c=e-axis*end;
        float k=dot(c,V);
        float h=k*k-dot(c,c)+r*r;
        if(h<0.)continue;
        t=sqrt(h)-k;
        n=(c+t*V)/r;
      }else{
        t=(end*l-ae)/av;
        if(abs(b+a*t)>=d)continue;
        n=axis/sqrt(l)*(end*2.-1.);
      }
    }
    if(t>hit.t)hit=Hit(t,n);
  }
  return hit;
}

// How much of a round lamp a box hides. It measures how far the ray to the
// lamp passes from the outline of the box, so shadows get soft away from what
// casts them, with no noise.
float cover(vec3 low,vec3 high,vec3 p,vec3 d,float size){
  vec3 a=(low-p)/d;
  vec3 b=(high-p)/d;
  vec3 lo=min(a,b);
  vec3 hi=max(a,b);
  float near=max(lo.x,max(lo.y,lo.z));
  if(near>=1.||min(hi.x,min(hi.y,hi.z))<=0.)return 0.;
  vec3 k=1./abs(d);
  vec3 one=(hi.yzx-lo)/(k+k.yzx);
  vec3 two=(hi.zxy-lo)/(k+k.zxy);
  float inside=min(min(one.x,min(one.y,one.z)),min(two.x,min(two.y,two.z)));
  float soft=size*max(near,0.)+.15;
  return smoothstep(-soft,soft,inside)*(1.-smoothstep(.9,1.,near));
}

float open(vec3 p,vec3 l,float size){
  vec3 d=l-p;
  d+=vec3(equal(d,vec3(0.)))*1e-4;
  float hidden=0.;
  for(int i=0;i<${boxes};i++)hidden+=cover(uLow[i],uHigh[i],p,d,size);
  return max(1.-hidden,0.);
}

vec3 lit(vec3 p,vec3 n){
  vec3 sum=vec3(0.);
  vec3 from=p+n*.05;
  for(int i=0;i<${lamps};i++){
    if(max(uColors[i].r,max(uColors[i].g,uColors[i].b))<.002)continue;
    vec3 d=uLamps[i].xyz-p;
    float far=length(d);
    float face=dot(n,d/far);
    if(face<=0.)continue;
    sum+=uColors[i]*face*open(from,uLamps[i].xyz,uLamps[i].w)/(1.+far*far/2400.);
  }
  return sum;
}

vec2 along(vec2 vb,vec3 a,vec3 b){
  vec2 q=project(a);
  vec2 d=project(b)-q;
  float h=clamp(dot(vb-q,d)/max(dot(d,d),1e-4),0.,1.);
  return vec2(length(vb-q-d*h)/uK,h);
}

float halo(float d,float r,float reach){
  float e=max(d-r,0.);
  return r*r/(r*r+e*e*3.)*smoothstep(reach,0.,e);
}

float before(vec3 at,vec3 o,vec3 V,vec4 depth,float soft){
  return dot(smoothstep(vec4(-soft),vec4(soft),dot(at-o,V)-depth),vec4(.25));
}

vec4 finish(vec3 col,float exposure){
  col=1.-exp(-col*exposure);
  float m=max(col.r,max(col.g,col.b));
  float n=(hash12(gl_FragCoord.xy+fract(uTime*.61)*91.)+hash12(gl_FragCoord.yx*1.37+fract(uTime*.37)*57.)-1.)/255.;
  col=max(col+n*smoothstep(0.,1.5/255.,m),0.);
  return vec4(col,max(col.r,max(col.g,col.b)));
}

uniform vec4 uFrom[${rods}];
uniform vec4 uTo[${rods}];
uniform vec4 uTint[${rods}];
uniform vec4 uGlass[${glasses}];
uniform vec4 uGlow[${glasses}];
uniform vec4 uPanels[${panels}];
uniform vec2 uPanelSize;

// The last number is how much it hides what is behind.
vec4 rodLight(vec4 a,vec4 b,vec4 style,vec2 vb,vec3 o,vec3 V,vec4 depth){
  vec3 tint=style.rgb;
  float r=a.w;
  vec2 s=along(vb,a.xyz,b.xyz);
  float seen=before(mix(a.xyz,b.xyz,.5),o,V,depth,r*1.4);
  float reach=r*9.8;
  if(s.x>reach||seen<.002)return vec4(0.);
  if(style.w<.5)return vec4(tint*halo(s.x,r,reach)*1.4*mix(.15,1.,s.y*s.y)*b.w*seen,0.);
  float px=pixelOf();
  float body=1.-smoothstep(r-px*1.5,r+px*.5,s.x);
  float bulge=sqrt(max(1.-s.x*s.x/(r*r),0.));
  float band=smoothstep(0.,.5,s.y)*smoothstep(1.,.5,s.y);
  float stir=body>0.?.72+.55*fbm3(vec3(s.x*.22,s.y*4.-uTime*.4,uTime*.25)):0.;
  vec3 inside=(tint*(.5+.9*bulge)*stir+vec3(1.,.9,.8)*pow(bulge,3.)*.55*min(b.w,1.))*mix(.7,1.,band);
  return vec4((inside*body*1.5+tint*halo(s.x,r,reach)*.42*(1.-body))*b.w,body*min(b.w,1.))*seen;
}

// The light on what a ray meets: the lamps, what the floor mirrors, and the
// windows on the faces that look to the left.
vec3 surface(vec3 p,vec3 n,vec2 vb){
  vec3 col=lit(p,n)*.62;
  if(n.z>.5){
    for(int i=0;i<${rods};i++){
      float power=uTo[i].w;
      if(power<.003)continue;
      vec3 m=vec3(1.,1.,-1.);
      vec3 lift=vec3(0.,0.,2.*p.z);
      float r=uFrom[i].w;
      vec2 s=along(vb,uFrom[i].xyz*m+lift,uTo[i].xyz*m+lift);
      col+=uTint[i].rgb*halo(s.x,r*.9,r*9.)*power*.18*smoothstep(-1.,1.,uFrom[i].z-p.z)*smoothstep(64.,12.,uFrom[i].z-p.z);
    }
  }
  if(n.y>.5){
    for(int i=0;i<${panels};i++){
      vec4 w=uPanels[i];
      if(w.w<.003||abs(p.y-w.y)>=1.)continue;
      vec2 q=abs(p.xz-w.xz)-uPanelSize;
      float d=max(q.x,q.y);
      col+=vec3(1.,.66,.36)*w.w*(1.-smoothstep(-2.,.6,d))*.34;
      col+=vec3(1.,.6,.3)*w.w*smoothstep(12.,0.,d)*smoothstep(-.6,.6,d)*.12;
    }
  }
  return col;
}

void main(){
  vec2 vb=viewOf(gl_FragCoord.xy);
  vec3 o=rayOf(vb);
  vec3 V=towardViewer();
  vec3 col=vec3(0.);

  // Four rays for each pixel, so that no edge is a staircase. Most of them
  // meet the same face, and that one takes its light once.
  vec4 depth;
  vec3 light=vec3(0.);
  vec3 at=vec3(0.);
  vec3 n=vec3(0.);
  for(int i=0;i<4;i++){
    vec2 shift=i==0?vec2(-.17,-.5):i==1?vec2(.5,-.17):i==2?vec2(.17,.5):vec2(-.5,.17);
    vec2 view=vb+shift*uView.x/uCanvas.x;
    vec3 from=rayOf(view);
    Hit hit=trace(from,V);
    vec3 p=from+V*hit.t;
    depth[i]=hit.t;
    if(hit.t<-1e4){
      light=vec3(0.);
      n=vec3(0.);
    }else if(dot(hit.n,n)<.98||abs(dot(p-at,n))>.15){
      light=surface(p,hit.n,view);
      n=hit.n;
      at=p;
    }
    col+=light*.25;
  }

  for(int i=0;i<${rods};i++){
    if(uTo[i].w<.003)continue;
    vec4 rod=rodLight(uFrom[i],uTo[i],uTint[i],vb,o,V,depth);
    col=col*(1.-rod.a)+rod.rgb;
  }

  // Glass takes the light on its edges.
  vec2 across=normalize(vec2(-V.y,V.x));
  for(int i=0;i<${glasses};i++){
    vec4 g=uGlass[i];
    if(uGlow[i].w<=0.)continue;
    float side=abs(dot(o.xy-g.xy,across));
    float t=dot(g.xy-o.xy,V.xy)/dot(V.xy,V.xy);
    float z=o.z+V.z*t;
    float rim=smoothstep(g.z*.65,g.z*.98,side)*(1.-smoothstep(g.z*.98,g.z*1.02,side));
    float tall=smoothstep(uGlow[i].w-2.,uGlow[i].w+6.,z)*(1.-smoothstep(g.w-28.,g.w-8.,z));
    col+=uGlow[i].rgb*rim*tall*.34*dot(step(depth,vec4(t+g.z*.6)),vec4(.25));
  }

  gl_FragColor=finish(col,1.25);
}
`
}
