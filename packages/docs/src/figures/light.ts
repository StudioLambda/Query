/**
 * How many of each thing a shader has room for.
 */
export interface LightSizes {
  /**
   * In `uLow` and `uHigh`: two corners.
   */
  readonly boxes: number

  /**
   * In `uColumns`: x, y, radius and height.
   */
  readonly columns: number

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
export function lightGlsl({ boxes, columns, lamps, rods, glasses, panels }: LightSizes) {
  return `
uniform vec3 uLow[${boxes}];
uniform vec3 uHigh[${boxes}];
uniform vec4 uColumns[${columns}];
uniform vec4 uLamps[${lamps}];
uniform vec3 uColors[${lamps}];
struct Hit{float t;vec3 n;};

Hit trace(vec3 o,vec3 V){
  Hit hit=Hit(-1e5,vec3(0.));
  for(int i=0;i<${boxes};i++){
    vec3 far=(uHigh[i]-o)/V;
    vec3 near=(uLow[i]-o)/V;
    float t=min(far.x,min(far.y,far.z));
    if(t>max(near.x,max(near.y,near.z))&&t>hit.t){
      hit.t=t;
      hit.n=t==far.z?vec3(0.,0.,1.):t==far.x?vec3(1.,0.,0.):vec3(0.,1.,0.);
    }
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
  return hit;
}

float open(vec3 p,vec3 l){
  vec3 d=l-p;
  d+=vec3(equal(d,vec3(0.)))*1e-4;
  for(int i=0;i<${boxes};i++){
    vec3 a=(uLow[i]-p)/d;
    vec3 b=(uHigh[i]-p)/d;
    vec3 lo=min(a,b);
    vec3 hi=max(a,b);
    float near=max(max(lo.x,lo.y),max(lo.z,0.));
    if(near<min(min(hi.x,hi.y),min(hi.z,1.)))return 0.;
  }
  return 1.;
}

vec3 lit(vec3 p,vec3 n,vec2 seed){
  vec3 sum=vec3(0.);
  vec3 from=p+n*.05;
  for(int i=0;i<${lamps};i++){
    if(max(uColors[i].r,max(uColors[i].g,uColors[i].b))<.002)continue;
    vec3 l=uLamps[i].xyz;
    float size=uLamps[i].w;
    vec3 d=l-p;
    float far=length(d);
    float face=max(dot(n,d/far),0.);
    if(face<=0.)continue;
    float free=0.;
    float turn=6.2832*fract(52.9829*fract(dot(seed,vec2(.06711056,.00583715))));
    for(int s=0;s<6;s++){
      float k=float(s);
      float angle=turn+k*2.39996;
      float wide=sqrt((k+.5)/6.);
      vec3 shift=vec3(cos(angle)*wide,sin(angle)*wide,(k-2.5)/3.);
      free+=open(from,l+shift*size);
    }
    sum+=uColors[i]*face*free/6./(1.+far*far/2400.);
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

float before(vec3 at,vec3 o,vec3 V,float t,float soft){
  return smoothstep(-soft,soft,dot(at-o,V)-t);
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

vec3 rodLight(vec4 a,vec4 b,vec4 style,vec2 vb,vec3 o,vec3 V,float t){
  vec3 tint=style.rgb;
  float r=a.w;
  vec2 s=along(vb,a.xyz,b.xyz);
  float seen=before(mix(a.xyz,b.xyz,.5),o,V,t,r*1.4);
  float reach=r*9.8;
  if(s.x>reach||seen<.002)return vec3(0.);
  if(style.w<.5)return tint*halo(s.x,r,reach)*1.4*mix(.15,1.,s.y*s.y)*b.w*seen;
  float px=pixelOf();
  float body=1.-smoothstep(r-px,r+px,s.x);
  float bulge=sqrt(max(1.-s.x*s.x/(r*r),0.));
  float band=smoothstep(0.,.14,s.y)*smoothstep(1.,.86,s.y);
  float stir=body>0.?.72+.55*fbm3(vec3(s.x*.22,s.y*4.-uTime*.4,uTime*.25)):0.;
  vec3 inside=(tint*(.5+.9*bulge)*stir+vec3(1.,.9,.8)*pow(bulge,3.)*.55*min(b.w,1.))*mix(.35,1.,band);
  return (inside*body*1.5+tint*halo(s.x,r,reach)*.42*(1.-body))*b.w*seen;
}

void main(){
  vec2 vb=viewOf(gl_FragCoord.xy);
  vec3 o=rayOf(vb);
  vec3 V=towardViewer();
  Hit hit=trace(o,V);
  vec3 p=o+V*hit.t;
  bool solid=hit.t>-1e4;
  vec3 col=solid?lit(p,hit.n,gl_FragCoord.xy)*.62:vec3(0.);

  for(int i=0;i<${rods};i++){
    float power=uTo[i].w;
    if(power<.003)continue;
    col+=rodLight(uFrom[i],uTo[i],uTint[i],vb,o,V,hit.t);
    if(solid&&hit.n.z>.5){
      vec3 m=vec3(1.,1.,-1.);
      vec3 lift=vec3(0.,0.,2.*p.z);
      float r=uFrom[i].w;
      vec2 s=along(vb,uFrom[i].xyz*m+lift,uTo[i].xyz*m+lift);
      col+=uTint[i].rgb*halo(s.x,r*.9,r*9.)*power*.18*step(p.z,uFrom[i].z);
    }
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
    col+=uGlow[i].rgb*rim*tall*.34*step(hit.t,t+g.z*.6);
  }

  // Windows on the faces that look to the left.
  for(int i=0;i<${panels};i++){
    vec4 w=uPanels[i];
    if(w.w<.003)continue;
    if(hit.n.y>.5&&abs(p.y-w.y)<1.){
      vec2 q=abs(p.xz-w.xz)-uPanelSize;
      float d=max(q.x,q.y);
      col+=vec3(1.,.66,.36)*w.w*(1.-smoothstep(-2.,.6,d))*.34;
      col+=vec3(1.,.6,.3)*w.w*smoothstep(12.,0.,d)*smoothstep(-.6,.6,d)*.12;
    }
  }

  gl_FragColor=finish(col,1.25);
}
`
}
