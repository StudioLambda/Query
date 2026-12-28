import { lightGlsl } from 'docs:figures/light'

/**
 * The light of the figure: the answer under the glass, the capsule in
 * the line, the pulses in the cables and the windows of the readers.
 */
export const fragment = `${lightGlsl(10, 2, 6)}
uniform vec3 uCore;
uniform vec4 uSeat;
uniform vec4 uTail;
uniform vec4 uHead;
uniform vec4 uPulses[9];
uniform vec3 uWindows[3];
uniform vec3 uShow;

const float R=6.5;

vec3 capsule(vec2 vb,vec3 a,vec3 b,vec3 col,float power,vec3 o,vec3 V,float t,float reach){
  vec2 s=along(vb,a,b);
  float seen=before(mix(a,b,.5),o,V,t,9.);
  float px=pixelOf();
  float body=1.-smoothstep(R-px,R+px,s.x);
  float round_=sqrt(max(1.-s.x*s.x/(R*R),0.));
  float band=smoothstep(.0,.14,s.y)*smoothstep(1.,.86,s.y);
  float stir=.72+.55*fbm3(vec3(s.x*.22,s.y*4.-uTime*.55,uTime*.35));
  vec3 inside=(col*(.5+.9*round_)*stir+vec3(1.,.9,.8)*pow(round_,3.)*.55*power)*mix(.35,1.,band);
  return (inside*body*1.5+col*halo(s.x,R,reach)*.42*(1.-body))*power*seen;
}

void main(){
  vec2 vb=viewOf(gl_FragCoord.xy);
  vec3 o=rayOf(vb);
  vec3 V=towardViewer();
  Hit hit=trace(o,V);
  vec3 p=o+V*hit.t;
  vec3 col=vec3(0.);

  vec3 seat=vec3(uCore.xy,uSeat.x);
  vec3 tip=seat+vec3(0.,0.,17.);
  float heat=uSeat.y;
  float power=uSeat.w*(.1+.95*pow(heat,1.3)+uSeat.z*.9);
  vec3 warm=heatOf(heat);
  vec3 fly=mix(vec3(.62,.76,1.),heatOf(1.),uHead.w);

  if(hit.t>-1e4){
    col+=lit(p,hit.n,gl_FragCoord.xy)*.62;

    if(hit.n.z>.5){
      vec3 m=vec3(1.,1.,-1.);
      vec3 lift=vec3(0.,0.,2.*p.z);
      vec2 s=along(vb,seat*m+lift,tip*m+lift);
      col+=warm*halo(s.x,5.,62.)*power*.2;
      vec2 f=along(vb,uTail.xyz*m+lift,uHead.xyz*m+lift);
      col+=fly*halo(f.x,7.,54.)*uTail.w*.16;
    }
  }

  for(int i=0;i<9;i++){
    vec4 u=uPulses[i];
    if(u.w<.004)continue;
    float near=before(u.xyz,o,V,hit.t,5.);
    float d=along(vb,u.xyz,u.xyz).x;
    col+=vec3(1.,.86,.68)*u.w*(halo(d,2.4,34.)*1.5*near);
    if(hit.t>-1e4){
      vec3 q=p-u.xyz;
      col+=vec3(1.,.7,.42)*u.w*.35*exp(-dot(q,q)/170.);
    }
  }

  if(uSeat.w>.002)col+=capsule(vb,seat,tip,warm,power,o,V,hit.t,64.);

  if(uTail.w>.002){
    col+=capsule(vb,uTail.xyz,uHead.xyz,fly,uTail.w,o,V,hit.t,46.);
    vec3 step_=(uHead.xyz-uTail.xyz)*1.7;
    vec2 g=along(vb,uTail.xyz-step_,uHead.xyz+step_);
    float wall=smoothstep(6.4,8.8,g.x)*(1.-smoothstep(9.,9.5,g.x))*pow(sin(3.1416*g.y),2.);
    col+=fly*wall*uTail.w*.8*before(uHead.xyz,o,V,hit.t,9.);
  }

  // The glass of the bell takes the light on its edges.
  vec2 across=normalize(vec2(-V.y,V.x));
  float side=abs(dot(o.xy-uCore.xy,across));
  float t=dot(uCore.xy-o.xy,V.xy)/dot(V.xy,V.xy);
  float z=o.z+V.z*t;
  float rim=smoothstep(15.,22.6,side)*(1.-smoothstep(22.6,23.4,side));
  float tall=smoothstep(16.,24.,z)*(1.-smoothstep(50.,70.,z));
  col+=warm*rim*tall*power*.34*step(hit.t,t+12.);

  // Each window glows when its number changes.
  for(int i=0;i<3;i++){
    vec3 w=uWindows[i];
    float on=i==0?uShow.x:i==1?uShow.y:uShow.z;
    if(on<.003)continue;
    if(hit.n.y>.5&&abs(p.y-w.y)<1.){
      vec2 q=abs(p.xz-w.xz)-vec2(25.,15.);
      float d=max(q.x,q.y);
      col+=vec3(1.,.66,.36)*on*(1.-smoothstep(-2.,.6,d))*.34;
      col+=vec3(1.,.6,.3)*on*smoothstep(12.,0.,d)*smoothstep(-.6,.6,d)*.12;
    }
  }

  gl_FragColor=finish(col,1.25);
}
`
