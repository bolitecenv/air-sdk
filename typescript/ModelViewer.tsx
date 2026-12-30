import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RotateCcw } from 'lucide-react';

async function loadModel(url: string, signal: AbortSignal, format?: string) {
  const res = await fetch(url, {
    signal,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  });
  if (!res.ok || !res.body) throw Error();
  const reader = res.body.getReader(),
    parts: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 32 * 1024 * 1024) {
      await reader.cancel();
      throw Error();
    }
    parts.push(value as Uint8Array<ArrayBuffer>);
  }
  const buffer = await new Blob(parts).arrayBuffer();
  if (
    format === 'glb' ||
    new URL(url).pathname.toLowerCase().endsWith('.glb')
  ) {
    // Only embedded textures and buffers. A model must never request other network resources.
    if (new DataView(buffer).getUint32(0, true) !== 0x46546c67) throw Error();
    const manager = new THREE.LoadingManager().setURLModifier((path) => {
      if (!/^(blob:|data:)/.test(path)) throw Error();
      return path;
    });
    return (await new GLTFLoader(manager).parseAsync(buffer, '')).scene;
  }
  const geom = new STLLoader().parse(buffer);
  geom.computeVertexNormals();
  return new THREE.Mesh(
    geom,
    new THREE.MeshStandardMaterial({
      color: 0xffb433,
      metalness: 0.25,
      roughness: 0.5,
      side: THREE.DoubleSide,
    }),
  );
}
function dispose(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (
      obj instanceof THREE.Mesh ||
      obj instanceof THREE.Line ||
      obj instanceof THREE.Points
    ) {
      obj.geometry.dispose();
      for (const mat of [obj.material].flat()) {
        for (const value of Object.values(mat))
          if (value instanceof THREE.Texture) value.dispose();
        mat.dispose();
      }
    }
  });
}
export default function ModelViewer({
  url,
  format,
}: {
  url: string;
  format?: string;
}) {
  const host = useRef<HTMLDivElement>(null),
    reset = useRef(() => {});
  const [status, set] = useState('モデルを読み込み中…');
  useEffect(() => {
    const el = host.current!,
      abort = new AbortController();
    let free = () => {};
    async function start() {
      const model = await loadModel(url, abort.signal, format);
      if (abort.signal.aborted) {
        dispose(model);
        return;
      }
      const scene = new THREE.Scene();
      scene.add(model);
      free = () => dispose(model);
      const bounds = new THREE.Box3().setFromObject(model),
        radius = bounds.getBoundingSphere(new THREE.Sphere()).radius;
      if (!Number.isFinite(radius) || radius <= 0) throw Error();
      model.position.sub(bounds.getCenter(new THREE.Vector3()));
      const camera = new THREE.PerspectiveCamera(
        38,
        1,
        radius / 100,
        radius * 80,
      );
      camera.up.set(0, 0, 1);
      if (model instanceof THREE.Group) camera.up.set(0, 1, 0);
      camera.position
        .set(1, -1.5, 1.4)
        .normalize()
        .multiplyScalar(radius * 3.4);
      if (camera.up.y)
        camera.position
          .set(1, 0.7, 2)
          .normalize()
          .multiplyScalar(radius * 3.4);
      const key = new THREE.DirectionalLight(0xfff7e3, 3),
        rim = new THREE.DirectionalLight(0xb5dcff, 2);
      key.position.set(2, -4, 6);
      rim.position.set(-4, 2, 1);
      scene.add(new THREE.AmbientLight(0xffffff, 1.2), key, rim);
      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
      });
      renderer.setPixelRatio(Math.min(2, devicePixelRatio));
      el.append(renderer.domElement);
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.minDistance = radius * 0.4;
      controls.maxDistance = radius * 10;
      controls.enablePan = false;
      const draw = () => renderer.render(scene, camera);
      controls.addEventListener('change', draw);
      reset.current = () => controls.reset();
      const resize = new ResizeObserver(() => {
        if (!el.clientHeight) return;
        camera.aspect = el.clientWidth / el.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(el.clientWidth, el.clientHeight);
        draw();
      });
      free = () => {
        resize.disconnect();
        controls.dispose();
        dispose(model);
        renderer.dispose();
        renderer.domElement.remove();
      };
      resize.observe(el);
      set('');
    }
    start().catch(() => {
      if (!abort.signal.aborted)
        set(
          '表示できません。WebGL、URL、CORS、ファイルサイズ（32 MB以内）をご確認ください。',
        );
    });
    return () => {
      abort.abort();
      free();
    };
  }, [url, format]);
  return (
    <>
      <div ref={host} className="scene" />
      {status ? (
        <p role="status">{status}</p>
      ) : (
        <button className="reset" onClick={() => reset.current()}>
          <RotateCcw />
          視点を戻す
        </button>
      )}
    </>
  );
}
