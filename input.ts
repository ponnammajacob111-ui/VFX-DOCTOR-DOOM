export class Input {
  private keys = new Set<string>();
  private stick = { x: 0, y: 0 };
  private drag?: { id: number; x: number; y: number };
  yaw = 0;
  pitch = 0.28;
  private abort = new AbortController();

  constructor(canvas: HTMLCanvasElement) {
    const o = { signal: this.abort.signal };
    addEventListener('keydown', e => {
      if (e.code.startsWith('Arrow')) e.preventDefault();
      this.keys.add(e.code);
    }, o);
    addEventListener('keyup', e => this.keys.delete(e.code), o);
    addEventListener('blur', () => this.keys.clear(), o);
    canvas.addEventListener('pointerdown', e => {
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    }, o);
    canvas.addEventListener('pointermove', e => {
      const d = this.drag;
      if (!d || d.id !== e.pointerId) return;
      this.yaw -= (e.clientX - d.x) * 0.006;
      this.pitch = Math.min(1.1, Math.max(0.02, this.pitch + (e.clientY - d.y) * 0.004));
      d.x = e.clientX; d.y = e.clientY;
    }, o);
    canvas.addEventListener('lostpointercapture', () => (this.drag = undefined), o);
  }

  setStick(x: number, y: number) { this.stick = { x, y }; }

  /** x: right, y: forward; length never above 1 */
  axis() {
    const k = (a: string, b: string) => (this.keys.has(a) || this.keys.has(b) ? 1 : 0);
    const x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + this.stick.x;
    const y = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') - this.stick.y;
    const len = Math.max(1, Math.hypot(x, y));
    return { x: x / len, y: y / len };
  }

  dispose() { this.abort.abort(); }
}
