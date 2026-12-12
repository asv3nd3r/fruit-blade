import * as T from 'three'

// The cross faces the camera like the gold timing ring. Never rely on color alone.
export function curseFruit(){
 const root=new T.Group(),pulse={value:0}
 const skin=new T.ShaderMaterial({
  uniforms:{pulse},
  vertexShader:`
   varying vec3 N;
   void main(){N=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
   varying vec3 N;
   uniform float pulse;
   void main(){
    vec3 n=normalize(N);
    float rim=pow(1.-abs(n.z),2.);
    float streak=sin(15.*atan(n.z,n.x)+3.*n.y);
    vec3 c=vec3(.021,.008,.051)*(.6+.48*streak+n.y*.46);
    c+=pow(max(0.,dot(n,vec3(-.43,.68,.59))),33.)*vec3(.72,.54,.9);
    vec2 q=abs(n.xy);
    float d=length(q-clamp(dot(q,vec2(.5)),0.,.38));
    c+=vec3(.97,.019,1.3)*(.7+pulse*.29)*(rim*2.6+.98*exp(-10.*d));
    c+=vec3(3.,.98,2.2)*(1.-smoothstep(.064,.085,d));
    gl_FragColor=vec4(c,1.);
   }`
 })
 root.add(new T.Mesh(new T.SphereGeometry(1,40,24),skin))
 const leaf=new T.MeshBasicMaterial({color:0xa749df})
 const bud=new T.SphereGeometry(1,12,8)
 for(const s of [-1,1]){
  const p=new T.Mesh(bud,leaf)
  p.scale.set(.35,.098,.16)
  p.position.set(s*.22,1.07,0);p.rotation.z=s*.52
  root.add(p)
 }
 const halo=new T.Mesh(new T.TorusGeometry(1.16,.019,6,64),new T.MeshBasicMaterial({color:0xff44fa}))
 root.add(halo)
 root.animate=t=>{pulse.value=Math.sin(t*7);halo.scale.setScalar(1+.046*pulse.value)}
 return root
}
