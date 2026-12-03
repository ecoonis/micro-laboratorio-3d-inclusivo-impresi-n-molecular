import * as THREE from 'three';

export const isSoftwareGl: boolean = (() => {
  if (typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

/**
 * Schedules a callback after GPU/CPU WebGL command completion + 80ms breathing room
 * on software WebGL (SwiftShader/llvmpipe), preventing main-thread starvation.
 */
export function scheduleAfterDraw(
  renderer: THREE.WebGLRenderer,
  cb: () => void
): () => void {
  let timerId = 0;
  let cancelled = false;

  const gl = renderer.getContext() as WebGL2RenderingContext | null;
  if (!gl || typeof gl.fenceSync !== 'function') {
    timerId = window.setTimeout(() => {
      if (!cancelled) cb();
    }, 80);
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }

  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();

  const poll = () => {
    if (cancelled) {
      if (sync) gl.deleteSync(sync);
      return;
    }
    const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
    if (state === gl.UNSIGNALED) {
      timerId = window.setTimeout(poll, 5);
    } else {
      if (sync) gl.deleteSync(sync);
      timerId = window.setTimeout(() => {
        if (!cancelled) cb();
      }, 80);
    }
  };

  timerId = window.setTimeout(poll, 5);

  return () => {
    cancelled = true;
    window.clearTimeout(timerId);
  };
}
