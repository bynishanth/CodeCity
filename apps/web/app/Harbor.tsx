import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, DoubleSide } from "three";
export function Harbor({ edge, theme }: { edge: number; theme: number }) {
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      radius: { value: edge },
      deep: {
        value: new Color(
          ["#0d3059", "#542e4e", "#1e83b2", "#153553", "#33789c", "#3c2e72"][
            theme
          ],
        ),
      },
      foam: {
        value: new Color(
          ["#1cc2c8", "#ffac62", "#7aeae5", "#4f91b2", "#c2eeff", "#968afc"][
            theme
          ],
        ),
      },
    }),
    [edge, theme],
  );
  useFrame((_, dt) => {
    uniforms.uTime.value += Math.min(0.09, dt);
  });
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, -2.76, 0]} renderOrder={-1}>
      <planeGeometry args={[edge * 5, edge * 5]} />
      <shaderMaterial
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={DoubleSide}
        vertexShader={`
 varying vec2 at;
 void main(){
 at=position.xy;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`}
        fragmentShader={`
 uniform float uTime,radius;
 uniform vec3 deep,foam;
 varying vec2 at;
 float hash(vec2 p){return fract(44.72*sin(dot(p,vec2(43.3,59.1))));}
 void main(){
 vec2 a=abs(at)-vec2(radius+1.7);
 float d=length(max(vec2(0.),a))+min(max(a.x,a.y),0.);
 if(d<-.1)discard;
 float t=uTime;
 vec2 xy=floor(at*vec2(2.,6.))/vec2(2.,6.);
 float ripples=sin(xy.y*3.+t*1.6+cos(xy.x*.6-t*.4))+sin(xy.x*1.36+xy.y*5.-t*.9);
 float edge=exp(-d*.3)*(.19+.125*sin(d*5.-t*1.7));
 float glint=smoothstep(1.60,1.96,ripples);
 float windows=hash(floor(vec2(abs(a.x)>abs(a.y)?xy.y:xy.x,4.)*.85));
 vec3 col=mix(deep,foam,edge+glint*.26+.015*ripples);
 col+=vec3(.8,.37,.115)*step(.66,windows)*smoothstep(1.,1.75,ripples)*exp(-.16*d);
 gl_FragColor=vec4(col,1.-smoothstep(6.,max(17.,radius*.89),d));
 #include <colorspace_fragment>
 }`}
      />
    </mesh>
  );
}
