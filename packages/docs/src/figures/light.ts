/**
 * Lets lamps light a drawing. The solids of the drawing are traced again
 * as boxes and columns, so each face takes the light it would, and each
 * solid leaves a shadow. The canvas only adds light, over the lines.
 *
 * @param boxes - How many boxes `uLow` and `uHigh` hold.
 * @param columns - How many columns `uColumns` holds: x, y, radius, height.
 * @param lamps - How many lamps `uLamps` holds: x, y, z, size.
 */
export function lightGlsl(boxes: number, columns: number, lamps: number) {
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

vec3 heatOf(float h){
  vec3 low=mix(vec3(.55,.07,.01),vec3(1.,.36,.08),smoothstep(0.,.45,h));
  return mix(low,vec3(1.,.74,.44),smoothstep(.4,1.,h));
}

vec4 finish(vec3 col,float exposure){
  col=1.-exp(-col*exposure);
  float m=max(col.r,max(col.g,col.b));
  float n=(hash12(gl_FragCoord.xy+fract(uTime*.61)*91.)+hash12(gl_FragCoord.yx*1.37+fract(uTime*.37)*57.)-1.)/255.;
  col=max(col+n*smoothstep(0.,1.5/255.,m),0.);
  return vec4(col,max(col.r,max(col.g,col.b)));
}
`
}
