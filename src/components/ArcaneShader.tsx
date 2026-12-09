import { useEffect, useRef } from 'react';

const VERTEX = `
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;

const FRAGMENT = `
precision mediump float;
uniform float u_time;
uniform vec2 u_resolution;
varying vec2 v_uv;

void main() {
  vec2 p = (v_uv - 0.5) * vec2(u_resolution.x / max(u_resolution.y, 1.0), 1.0);
  float t = u_time * 0.12;

  vec2 q = p;
  q.x += 0.10 * sin(p.y * 3.2 + t);
  q.y += 0.055 * cos(p.x * 2.8 - t * 0.8);

  float ribbonA = exp(-abs(q.y - (0.15 * sin(q.x * 2.1 + t) + 0.035 * cos(q.x * 4.0 - t * 0.7))) * 18.0);
  float ribbonB = exp(-abs(q.y - (-0.18 + 0.09 * cos(q.x * 1.7 - t * 0.65))) * 14.0);
  float core = 1.0 - smoothstep(0.08, 1.05, length(q * vec2(0.72, 1.35)));
  float edgeFade = 1.0 - smoothstep(0.62, 1.18, length(p));

  vec3 violet = vec3(0.39, 0.22, 0.98);
  vec3 cyan = vec3(0.10, 0.68, 0.96);
  vec3 gold = vec3(0.96, 0.67, 0.27);
  float blend = smoothstep(-0.65, 0.65, q.x + 0.12 * sin(t));
  vec3 colour = mix(violet, cyan, blend);
  colour = mix(colour, gold, 0.18 * (0.5 + 0.5 * sin(q.x * 2.0 + t)));

  float energy = (ribbonA * 0.26 + ribbonB * 0.14 + core * 0.12) * edgeFade;
  float alpha = clamp(energy * 0.62, 0.0, 0.22);
  gl_FragColor = vec4(colour, alpha);
}`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/** A low-resolution, low-frame-rate GLSL aurora layer for the public hero only. */
export default function ArcaneShader() {
  const layerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const canvas = canvasRef.current;
    if (!layer || !canvas) return;
    const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const lowPower = document.documentElement.dataset.performance === 'lite'
      || device.connection?.saveData === true
      || (typeof device.deviceMemory === 'number' && device.deviceMemory <= 4)
      || (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4);
    if (lowPower) {
      layer.dataset.webgl = 'skipped-low-power';
      return;
    }

    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
      premultipliedAlpha: true,
    });
    if (!gl) return;

    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vertex || !fragment) {
      if (vertex) gl.deleteShader(vertex);
      if (fragment) gl.deleteShader(fragment);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      return;
    }
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      return;
    }

    const buffer = gl.createBuffer();
    if (!buffer) {
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      return;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1, 1, -1, -1, 1,
      -1, 1, 1, -1, 1, 1,
    ]), gl.STATIC_DRAW);

    gl.useProgram(program);
    const position = gl.getAttribLocation(program, 'a_position');
    const timeUniform = gl.getUniformLocation(program, 'u_time');
    const resolutionUniform = gl.getUniformLocation(program, 'u_resolution');
    if (position < 0 || !timeUniform || !resolutionUniform) {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      return;
    }

    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    layer.dataset.webgl = 'ready';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const smallScreen = window.matchMedia('(max-width: 767px)').matches;
    let inView = true;
    let raf = 0;
    let start = performance.now();
    let lastDraw = 0;
    let disposed = false;

    const draw = (time: number) => {
      if (disposed) return;
      gl.useProgram(program);
      gl.uniform1f(timeUniform, time);
      gl.uniform2f(resolutionUniform, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const resize = () => {
      const rect = layer.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, smallScreen ? 0.8 : 1);
      const maxWidth = smallScreen ? 420 : 860;
      const width = Math.max(1, Math.min(maxWidth, Math.round(rect.width * ratio)));
      const height = Math.max(1, Math.round(width * rect.height / rect.width));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
      draw(0);
    };

    const frame = (now: number) => {
      raf = 0;
      if (disposed || !inView || document.visibilityState === 'hidden') return;
      if (now - lastDraw >= 50) {
        lastDraw = now;
        draw((now - start) / 1000);
      }
      if (!reducedMotion) raf = window.requestAnimationFrame(frame);
    };

    const startLoop = () => {
      if (disposed || reducedMotion || raf || !inView || document.visibilityState === 'hidden') return;
      start = performance.now();
      raf = window.requestAnimationFrame(frame);
    };
    const stopLoop = () => {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    };
    const visibility = () => {
      if (document.visibilityState === 'hidden') stopLoop();
      else startLoop();
    };

    const observer = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([entry]) => {
          inView = entry.isIntersecting;
          if (inView) {
            draw(0);
            startLoop();
          } else stopLoop();
        }, { threshold: 0.01 })
      : null;
    observer?.observe(layer);
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(layer);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', visibility);
    resize();

    if (reducedMotion) draw(0);
    else startLoop();

    return () => {
      disposed = true;
      stopLoop();
      observer?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', visibility);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    };
  }, []);

  return (
    <div ref={layerRef} className="landing-arcane-layer" aria-hidden="true">
      <canvas ref={canvasRef} className="landing-arcane-canvas" />
    </div>
  );
}
