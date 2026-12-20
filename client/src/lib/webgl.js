/** True if this browser can create a WebGL context right now. Call before starting any 3D renderer. */
export function hasWebGL() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    gl?.getExtension('WEBGL_lose_context')?.loseContext(); // free the probe context at once
    return Boolean(gl);
  } catch {
    return false;
  }
}
