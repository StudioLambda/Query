import { cameraOf, type Projection } from 'docs:figures/kit/iso-kit'

/**
 * A number, a vector, or a list of vectors one after the other.
 */
export type Uniform = number | readonly number[]

/**
 * What draws a shader over a drawing of the same size.
 */
export interface Layer {
  /**
   * Draws one frame.
   */
  readonly draw: (values: Readonly<Record<string, Uniform>>) => void

  /**
   * Sets how many pixels there are for each pixel of the page.
   */
  readonly setDensity: (density: number) => void
}

/**
 * What a layer needs to start.
 */
export interface LayerOptions {
  readonly canvas: HTMLCanvasElement
  readonly fragment: string
  readonly view: readonly [number, number]
  readonly projection: Projection

  /**
   * Values that never change.
   */
  readonly fixed: Readonly<Record<string, Uniform>>
}

/**
 * The camera of the drawing, so that light falls where the lines are. It
 * comes from Anatomy, like everything in `kit/`.
 */
const camera = `precision highp float;
uniform vec2 uCanvas;
uniform vec2 uView;
uniform vec2 uOrigin;
uniform float uK;
uniform vec4 uCam;
uniform float uTime;
vec2 viewOf(vec2 frag){return vec2(frag.x,uCanvas.y-frag.y)*(uView.x/uCanvas.x);}
vec2 project(vec3 p){return uOrigin+uK*vec2(p.x*uCam.x-p.y*uCam.y,(p.x*uCam.y+p.y*uCam.x)*uCam.z-p.z*uCam.w);}
vec3 towardViewer(){return vec3(uCam.y*uCam.w,uCam.x*uCam.w,uCam.z);}
vec3 rayOf(vec2 vb){vec2 q=(vb-uOrigin)/uK;return vec3(q.x*uCam.x,-q.x*uCam.y,-q.y/uCam.w);}
float pixelOf(){return (uView.x/uCanvas.x)/uK;}
float hash12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float hash13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float noise3(vec3 p){vec3 i=floor(p);vec3 f=fract(p);f=f*f*(3.-2.*f);
  float a=mix(mix(hash13(i),hash13(i+vec3(1.,0.,0.)),f.x),mix(hash13(i+vec3(0.,1.,0.)),hash13(i+vec3(1.,1.,0.)),f.x),f.y);
  float b=mix(mix(hash13(i+vec3(0.,0.,1.)),hash13(i+vec3(1.,0.,1.)),f.x),mix(hash13(i+vec3(0.,1.,1.)),hash13(i+vec3(1.,1.,1.)),f.x),f.y);
  return mix(a,b,f.z);}
float fbm3(vec3 p){float s=0.;float a=.5;for(int i=0;i<4;i++){s+=a*noise3(p);p=p*2.07+vec3(17.1,9.2,4.7);a*=.5;}return s/.9375;}
`

const corners = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'

/**
 * Compiles a fragment shader on a canvas.
 *
 * @returns The layer, or `null` where WebGL is not available.
 */
export function createLayer({
  canvas,
  fragment,
  view,
  projection,
  fixed,
}: LayerOptions): Layer | null {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false })
  const program = gl?.createProgram()

  if (!gl || !program) {
    return null
  }

  for (const [type, source] of [
    [gl.VERTEX_SHADER, corners],
    [gl.FRAGMENT_SHADER, camera + fragment],
  ] as const) {
    const shader = gl.createShader(type)

    if (shader === null) {
      return null
    }

    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      console.error(gl.getShaderInfoLog(shader))

      return null
    }
  }

  gl.linkProgram(program)

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    return null
  }

  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)

  const position = gl.getAttribLocation(program, 'p')

  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

  const setters = new Map<string, (value: Uniform) => void>()

  for (let index = 0; index < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); index += 1) {
    const { name = '', type } = gl.getActiveUniform(program, index) ?? {}
    const at = gl.getUniformLocation(program, name)
    const list = (value: Uniform) => (typeof value === 'number' ? [value] : [...value])

    setters.set(name.replace('[0]', ''), function (value) {
      if (type === gl.FLOAT_VEC2) gl.uniform2fv(at, list(value))
      else if (type === gl.FLOAT_VEC3) gl.uniform3fv(at, list(value))
      else if (type === gl.FLOAT_VEC4) gl.uniform4fv(at, list(value))
      else gl.uniform1fv(at, list(value))
    })
  }

  function set(values: Readonly<Record<string, Uniform>>) {
    for (const [name, value] of Object.entries(values)) {
      setters.get(name)?.(value)
    }
  }

  const { sinA, cosA, sinE, cosE, k } = cameraOf(projection)
  let density = Math.min(1.5, window.devicePixelRatio || 1)

  set({ ...fixed, uView: view, uOrigin: projection.origin, uK: k, uCam: [sinA, cosA, sinE, cosE] })

  return {
    setDensity(next) {
      density = next
    },
    draw(values) {
      const width = Math.max(1, Math.round(canvas.clientWidth * density))
      const height = Math.max(1, Math.round(canvas.clientHeight * density))

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        gl.viewport(0, 0, width, height)
      }

      set({ uCanvas: [width, height], ...values })
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}
