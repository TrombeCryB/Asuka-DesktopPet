import { Gaze, type GazeTarget } from './gaze';
import { Application, BaseTexture, Sprite, Texture } from 'pixi.js';
import { Spine, TextureAtlas } from 'pixi-spine';
import * as v38 from '@pixi-spine/runtime-3.8';
import * as v41 from '@pixi-spine/runtime-4.1';
import type { ModelData } from '../../electron/models';

async function texture(bytes: Uint8Array, cover = false) {
  const img = new Image();
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)]));
  try {
    img.src = url;
    await img.decode();
    // The bundled cover atlas uses 2024px coordinates for a 2048px texture.
    // Pixi samples atlas rectangles in pixels, so align them before parsing.
    if (cover && img.width === 2048 && img.height === 2048) {
      const page = document.createElement('canvas');
      page.width = page.height = 2024;
      page.getContext('2d')!.drawImage(img, 0, 0, page.width, page.height);
      return BaseTexture.from(page);
    }
    return BaseTexture.from(img);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export type FaceInput = (dt: number) => GazeTarget & { lip: number; speaking: boolean };
export async function openPortable(data: ModelData, canvas: HTMLCanvasElement, sample: FaceInput) {
  const textures = new Map<string, BaseTexture>();
  let app: Application<HTMLCanvasElement> | undefined;
  let lastAction = '';
  let spine: Spine | undefined;
  const dispose = () => {
    app?.destroy(false, { children: true, texture: true, baseTexture: true });
    app = undefined;
    textures.forEach((t) => {
      if (!t.destroyed) t.destroy();
    });
  };
  try {
    let object: Sprite | Spine;
    let names: string[] = [];
    let idle = '';
    if (data.pages && data.atlas) {
      for (const [name, bytes] of Object.entries(data.pages)) {
        const cover = name === 'c830_cover_00.png' && /size:\s*2024,\s*2024/.test(data.atlas);
        textures.set(name, await texture(bytes, cover));
      }
      const atlas = new TextureAtlas(data.atlas, (name, done) => {
        const t = textures.get(name);
        if (!t) throw Error('图集缺少纹理 ' + name);
        done(t);
      });
      const binary = data.kind === 'skel';
      const header = new TextDecoder().decode(data.bytes.slice(0, 96));
      const parsed = binary ? data.bytes : JSON.parse(new TextDecoder().decode(data.bytes));
      const version: string = binary ? header.match(/(?:3\.8|4\.[01])\.\d+/)?.[0] : parsed.skeleton?.spine;
      if (!/^(3\.8|4\.[01])\./.test(version)) throw Error('支持 Spine 3.8、4.0、4.1 骨骼');
      const runtime = version.startsWith('3') ? v38 : v41;
      const loader = new runtime.AtlasAttachmentLoader(atlas);
      const Parser = binary ? runtime.SkeletonBinary : runtime.SkeletonJson;
      const skeleton = new Parser(loader as any).readSkeletonData(parsed);
      spine = new Spine(skeleton as ConstructorParameters<typeof Spine>[0]);
      spine.autoUpdate = false;
      names = skeleton.animations.map((a) => a.name);
      idle = names.find((n) => /idle|stand|wait/i.test(n)) || names[0];
      if (idle) spine.state.setAnimation(0, idle, true);
      spine.update(0);
      object = spine;
    } else {
      const base = await texture(data.bytes);
      textures.set('poster', base);
      object = new Sprite(new Texture(base));
    }
    const bounds = object.getLocalBounds().clone();
    if (!(bounds.width > 0 && bounds.height > 0)) throw Error('模型没有可见内容');
    app = new Application<HTMLCanvasElement>({
      view: canvas,
      backgroundAlpha: 0,
      antialias: true,
      preserveDrawingBuffer: true,
      resolution: Math.min(2, devicePixelRatio),
      autoDensity: true,
    });
    app.stage.addChild(object);
    let bust = false;
    function resize() {
      if (!app) return;
      const w = canvas.parentElement!.clientWidth,
        h = canvas.parentElement!.clientHeight;
      app.renderer.resize(w, h);
      const k = Math.min((w * 0.96) / bounds.width, (h * 0.93) / bounds.height) * (bust ? 1.55 : 1);
      object.scale.set(k);
      object.position.set(
        w / 2 - (bounds.x + bounds.width / 2) * k,
        (bust ? h * 0.04 : h * 0.98 - bounds.height * k) - bounds.y * k,
      );
    }
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas.parentElement!);
    const gaze = new Gaze();
    const cover = names.includes('cover_idle');
    const eyes = (cover ? ['c_nec3', 'c_nec4'] : ['idle_lash_l_ball2', 'idle_lash_r_ball2'])
      .map((name) => spine?.skeleton.findBone(name));
    const irises = spine?.skeleton.slots.filter((slot) => /_lash_[lr]_ball/.test(slot.data.name)) ?? [];
    let speaking = false;
    let speechTrack: ReturnType<Spine['state']['setAnimation']> | undefined;
    app.ticker.add(() => {
      if (!spine) return;
      const dt = Math.min(0.09, (app?.ticker.deltaMS || 0) / 1000);
      const face = sample(dt);
      if (names.includes('talk_start') && face.speaking !== speaking) {
        speaking = face.speaking;
        if (speaking) speechTrack = spine.state.setAnimation(1, 'talk_start', true);
        else {
          spine.state.setAnimation(1, 'talk_end', false);
          spine.state.addEmptyAnimation(1, 0.06, 0.04);
          speechTrack = undefined;
        }
      }
      if (speechTrack) speechTrack.alpha = Math.min(1, face.lip * 4.5);
      spine.update(dt);
      const [left, right] = eyes;
      if (!left || !right) return;
      const rect = canvas.getBoundingClientRect();
      const scale = spine.scale.x;
      gaze.update(dt, face,
        rect.left + spine.x + (left.matrix.tx + right.matrix.tx) * 0.5 * scale,
        rect.top + spine.y + (left.matrix.ty + right.matrix.ty) * 0.5 * scale,
        Math.abs(left.matrix.tx - right.matrix.tx) * scale,
      );
      // Pixi resets sprites to the bone matrix each frame. Mesh vertices are already
      // in skeleton space. Translate only pupil and glint layers, never the eyelids.
      for (const slot of irises) {
        if (!slot.getAttachment()) continue;
        const container = spine.slotContainers[slot.data.index];
        const origin = slot.currentSprite ? slot.bone.matrix : null;
        container.position.set(
          (origin?.tx ?? 0) + gaze.x * (cover ? 5 : 7),
          (origin?.ty ?? 0) - gaze.y * (cover ? 3 : 4),
        );
      }
    });
    return {
      names,
      play(name: string, manual = false) {
        if (!spine || (!manual && name === lastAction)) return;
        if (name === 'talk_start' || name === 'talk_end') {
          if (names.includes(name)) spine.state.setAnimation(1, name, name === 'talk_start');
          return;
        }
        const alias = names.includes('aim_idle')
          ? 'aim_fire'
          : names.includes('cover_idle')
            ? 'cover_reload'
            : /Angry|Annoyed|Tsundere|Disdain/.test(name)
              ? 'angry'
              : /Curious|Surprised|Confused|Embarrassed/.test(name)
                ? 'surprise'
                : /Thinking|Focused|Sad|Tired|Sleepy|observe/.test(name)
                  ? 'think'
                  : /Determined|Smirk/.test(name)
                    ? 'go'
                    : 'action';
        const action = names.find((n) => n.toLowerCase() === name.toLowerCase()) || names.find((n) => n === alias);
        if (!action) return;
        lastAction = name;
        spine.state.setAnimation(0, action, action === idle);
        if (action !== idle) spine.state.addAnimation(0, idle, true, 0);
      },
      view(mode: string) {
        bust = mode === 'bust';
        resize();
      },
      fps(n: number) {
        if (app) app.ticker.maxFPS = n;
      },
      stats() {
        return Math.round(app?.ticker.FPS || 0);
      },
      hit(x: number, y: number): 'head' | 'body' | null {
        const r = canvas.getBoundingClientRect();
        const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
        if (!gl || !r.width || !r.height) return null;
        const px = new Uint8Array(4);
        gl.readPixels(
          Math.floor(((x - r.x) * canvas.width) / r.width),
          canvas.height - 1 - Math.floor(((y - r.y) * canvas.height) / r.height),
          1,
          1,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          px,
        );
        return px[3] < 12 ? null : y - r.y < r.height * (bust ? 0.48 : 0.3) ? 'head' : 'body';
      },
      dispose() {
        observer.disconnect();
        dispose();
      },
    };
  } catch (e) {
    dispose();
    throw e;
  }
}
