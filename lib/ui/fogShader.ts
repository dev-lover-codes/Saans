/** WebGL2 GLSL vertex shader rendering a full-screen quad for atmospheric haze. */
export const FOG_VERTEX_SHADER = `#version 300 es
in vec2 p;
out vec2 uv;
void main(){
  uv = p * .5 + .5;
  gl_Position = vec4(p, 0., 1.);
}`;

/** WebGL2 GLSL fragment shader rendering layered wind-drifted atmospheric haze. */
export const FOG_FRAGMENT_SHADER = `#version 300 es
precision mediump float;
in vec2 uv;
out vec4 o;
uniform float T, K;
uniform vec2 R;

float h(vec2 p){
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float n(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(
    mix(h(i), h(i + vec2(1, 0)), f.x),
    mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x),
    f.y
  );
}

float fb(vec2 p){
  float a = .5, s = 0.;
  for(int i = 0; i < 4; i++){
    s += a * n(p);
    p *= 2.02;
    a *= .5;
  }
  return s;
}

void main(){
  vec2 q = uv * vec2(R.x / R.y, 1.) * 2.2;
  float d = fb(q + vec2(T * .03, T * .01));
  float e = fb(q * 1.3 - vec2(T * .02, 0.));
  float low = smoothstep(.62, 1.04, uv.y + (d - .5) * .34);
  float xx = uv.x + (e - .5) * .28;
  float side = (1. - smoothstep(0., .2, xx)) + smoothstep(.8, 1., xx);
  float wisps = fb(q * .8 + vec2(T * .015, 2.)) * (1. - smoothstep(.6, .86, uv.y)) * .18;
  float D = mix(.35, 1., K);
  float a = clamp((low + side + wisps) * mix(.5, 1., K) * D, 0., 1.);
  vec3 dayA = vec3(.97, .97, 1.), dayB = vec3(.80, .86, .93);
  vec3 sA = vec3(.95, .84, .66), sB = vec3(.55, .40, .30);
  vec3 c = mix(mix(dayA, dayB, d), mix(sA, sB, d), K);
  o = vec4(c * a, a);
}`;

/** Compiled WebGL2 fog program and uniform handles returned by {@link initFogProgram}. */
export interface FogProgram {
  readonly gl: WebGL2RenderingContext;
  readonly uK: WebGLUniformLocation | null;
  readonly uT: WebGLUniformLocation | null;
  readonly uR: WebGLUniformLocation | null;
}

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Failed to allocate shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) ?? "Shader compile error";
    gl.deleteShader(shader);
    throw new Error(info);
  }
  return shader;
}

function getWebGl2Context(
  canvas: HTMLCanvasElement
): WebGL2RenderingContext | null {
  try {
    return canvas.getContext("webgl2", {
      premultipliedAlpha: true,
      antialias: false,
      alpha: true,
    });
  } catch {
    return null;
  }
}

function linkFogProgram(gl: WebGL2RenderingContext): WebGLProgram | null {
  const prog = gl.createProgram();
  if (!prog) return null;
  const vs = compileShader(gl, gl.VERTEX_SHADER, FOG_VERTEX_SHADER);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FOG_FRAGMENT_SHADER);
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error("Program link failed");
  }
  return prog;
}

function bindFullScreenQuad(
  gl: WebGL2RenderingContext,
  prog: WebGLProgram
): void {
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW
  );
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
}

/** Initializes the WebGL2 fog program on a canvas, returning null on failure. */
export function initFogProgram(canvas: HTMLCanvasElement): FogProgram | null {
  const gl = getWebGl2Context(canvas);
  if (!gl) return null;

  try {
    const prog = linkFogProgram(gl);
    if (!prog) return null;
    gl.useProgram(prog);
    bindFullScreenQuad(gl, prog);
    return {
      gl,
      uK: gl.getUniformLocation(prog, "K"),
      uT: gl.getUniformLocation(prog, "T"),
      uR: gl.getUniformLocation(prog, "R"),
    };
  } catch {
    return null;
  }
}
