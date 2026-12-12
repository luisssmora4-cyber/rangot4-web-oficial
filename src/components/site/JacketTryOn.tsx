import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RotateCcw, RotateCw } from "lucide-react";
import type { CatalogProduct } from "@/data/catalog";
import { VENEZUELA_MILITARY_RANKS } from "@/data/militaryRanks";
import type { JacketCustomization } from "@/components/site/JacketCustomizer";

type GenderModel = "man" | "woman";
type GarmentView = "front" | "back";

function createJacketShape(gender: GenderModel): THREE.Shape {
  const waist = gender === "woman" ? 0.39 : 0.47;
  const hip = gender === "woman" ? 0.47 : 0.43;
  const shape = new THREE.Shape();
  shape.moveTo(-hip, -0.68);
  shape.lineTo(hip, -0.68);
  shape.lineTo(waist, -0.22);
  shape.lineTo(0.47, 0.42);
  shape.lineTo(0.58, 0.64);
  shape.lineTo(0.34, 0.78);
  shape.lineTo(0.2, 0.69);
  shape.lineTo(-0.2, 0.69);
  shape.lineTo(-0.34, 0.78);
  shape.lineTo(-0.58, 0.64);
  shape.lineTo(-0.47, 0.42);
  shape.lineTo(-waist, -0.22);
  shape.closePath();
  return shape;
}

function applyJacketUvs(geometry: THREE.BufferGeometry) {
  const positions = geometry.getAttribute("position");
  const uvs = new Float32Array(positions.count * 2);
  for (let i = 0; i < positions.count; i += 1) {
    uvs[i * 2] = (positions.getX(i) + 0.58) / 1.16;
    uvs[i * 2 + 1] = (positions.getY(i) + 0.68) / 1.46;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
}

function drawLogo(
  ctx: CanvasRenderingContext2D,
  url: string | null,
  x: number,
  y: number,
  maxWidth: number,
  maxHeight: number,
  texture?: THREE.CanvasTexture,
) {
  if (!url) return;
  const image = new Image();
  image.onload = () => {
    const scale = Math.min(maxWidth / image.naturalWidth, maxHeight / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    ctx.drawImage(image, x - width / 2, y - height / 2, width, height);
    if (texture) texture.needsUpdate = true;
  };
  image.src = url;
}

function makeGarmentTexture(
  side: GarmentView,
  customization: JacketCustomization,
  texture: THREE.CanvasTexture,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 720;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#dce2e5";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(46, 99);
  ctx.lineTo(124, 28);
  ctx.lineTo(388, 28);
  ctx.lineTo(466, 99);
  ctx.moveTo(42, 99);
  ctx.lineTo(70, 404);
  ctx.lineTo(84, 682);
  ctx.lineTo(428, 682);
  ctx.lineTo(442, 404);
  ctx.lineTo(470, 99);
  ctx.moveTo(30, 654);
  ctx.lineTo(482, 654);
  ctx.stroke();

  if (side === "front") {
    // Cierre, costuras de hombro y bolsillos de la chaqueta blanca.
    ctx.strokeStyle = "#bcc5ca";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(256, 32);
    ctx.lineTo(256, 681);
    ctx.moveTo(120, 29);
    ctx.lineTo(221, 124);
    ctx.moveTo(392, 29);
    ctx.lineTo(291, 124);
    ctx.moveTo(90, 438);
    ctx.lineTo(190, 438);
    ctx.lineTo(190, 560);
    ctx.moveTo(422, 438);
    ctx.lineTo(322, 438);
    ctx.lineTo(322, 560);
    ctx.stroke();
    ctx.fillStyle = "#9ca7ad";
    ctx.beginPath();
    ctx.arc(265, 380, 5, 0, Math.PI * 2);
    ctx.fill();

    drawLogo(ctx, customization.leftChest.logoUrl, 354, 255, 78 * customization.leftChest.sizeCm / 8, 78 * customization.leftChest.sizeCm / 8, texture);
    drawLogo(ctx, customization.rightChest.logoUrl, 159, 258, 70 * customization.rightChest.logoSizeCm / 7, 70 * customization.rightChest.logoSizeCm / 7, texture);

    const rank = VENEZUELA_MILITARY_RANKS.find((item) => item.id === customization.rightChest.rankId);
    if (rank && rank.id !== "none") {
      ctx.textAlign = "center";
      ctx.fillStyle = rank.kind === "star-silver" ? "#7f8a91" : "#aa832b";
      ctx.font = "bold 19px Arial, sans-serif";
      ctx.fillText(rank.shortLabel, 160, 207, 150);
    }
    if (customization.rightChest.nameText.trim()) {
      ctx.textAlign = "center";
      ctx.fillStyle = "#303940";
      ctx.font = "700 18px Arial, sans-serif";
      ctx.fillText(customization.rightChest.nameText.trim().toUpperCase(), 160, 300, 168);
    }
  } else {
    // La espalda también se actualiza con ambos logos y los textos elegidos.
    drawLogo(ctx, customization.back.logoUrl, 256, 170, 220 * customization.back.sizeCm / 25, 190 * customization.back.sizeCm / 25, texture);
    drawLogo(ctx, customization.back.lowerLogoUrl, 256, 575, 92 * customization.back.lowerSizeCm / 8, 92 * customization.back.lowerSizeCm / 8, texture);
    ctx.textAlign = "center";
    ctx.fillStyle = "#303940";
    ctx.font = `800 ${Math.round(28 * customization.back.sizeCm / 25)}px Arial, sans-serif`;
    if (customization.back.text.trim()) ctx.fillText(customization.back.text.trim().toUpperCase(), 256, 340, 420);
    if (customization.back.lowerText.trim()) {
    ctx.font = `700 ${Math.round(19 * customization.back.lowerSizeCm / 8)}px Arial, sans-serif`;
      ctx.fillText(customization.back.lowerText.trim().toUpperCase(), 256, 642, 300);
    }
  }

  texture.image = canvas;
  texture.needsUpdate = true;
  return canvas;
}

function makeSleeveTexture(
  sleeve: JacketCustomization["leftSleeve"] | JacketCustomization["rightSleeve"],
  texture: THREE.CanvasTexture,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  if (sleeve.mode === "logo") {
    drawLogo(ctx, sleeve.logoUrl, 128, 190, 210 * sleeve.logoSizeCm / 7.5, 250 * sleeve.logoSizeCm / 7.5, texture);
  } else if (sleeve.text.trim()) {
    ctx.save();
    ctx.translate(128, 192);
    const direction = "verticalDir" in sleeve ? sleeve.verticalDir : "up";
    ctx.rotate(direction === "down" ? Math.PI / 2 : -Math.PI / 2);
    ctx.fillStyle = "#273139";
    const textSizeCm = "textSizeCm" in sleeve ? sleeve.textSizeCm : 6;
    ctx.font = `800 ${Math.round(30 * textSizeCm / 6)}px Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(sleeve.text.trim().toUpperCase(), 0, 10, 300);
    ctx.restore();
  }

  texture.image = canvas;
  texture.needsUpdate = true;
  return canvas;
}

function makeCanvasTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 720;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function addEllipsoid(
  group: THREE.Group,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  position: [number, number, number],
  scale: [number, number, number],
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addAvatar(group: THREE.Group, gender: GenderModel, frontMap: THREE.CanvasTexture, backMap: THREE.CanvasTexture, sleeveMaps: [THREE.CanvasTexture, THREE.CanvasTexture]) {
  const fabric = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.82 });
  const trim = new THREE.MeshStandardMaterial({ color: "#eef1f2", roughness: 0.72 });
  const face = new THREE.MeshStandardMaterial({ color: gender === "woman" ? "#dcae91" : "#c99678", roughness: 0.78 });
  const hair = new THREE.MeshStandardMaterial({ color: gender === "woman" ? "#33251f" : "#3a312d", roughness: 0.9 });
  const trousers = new THREE.MeshStandardMaterial({ color: "#273039", roughness: 0.95 });
  const boots = new THREE.MeshStandardMaterial({ color: "#161a1e", roughness: 0.88 });
  const faceFeatures = new THREE.MeshStandardMaterial({ color: "#443632", roughness: 0.82 });

  // Piernas, cintura, botas y manos para que la prenda se vea puesta en una persona.
  addEllipsoid(group, new THREE.CapsuleGeometry(0.31, 0.38, 4, 14), trousers, [0, -0.38, 0], [1, 1, 0.62]);
  for (const x of [-0.18, 0.18]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.74, 4, 12), trousers);
    leg.position.set(x, -0.98, 0);
    leg.castShadow = true;
    group.add(leg);
    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.22, 3, 10), boots);
    shoe.rotation.z = Math.PI / 2;
    shoe.position.set(x, -1.43, 0.07);
    group.add(shoe);
  }

  const jacketShape = createJacketShape(gender);
  const jacketBody = new THREE.Mesh(
    new THREE.ExtrudeGeometry(jacketShape, { depth: 0.16, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.035, bevelThickness: 0.035 }),
    fabric,
  );
  jacketBody.position.set(0, 0.94, -0.08);
  jacketBody.castShadow = true;
  jacketBody.receiveShadow = true;
  group.add(jacketBody);

  const frontShape = createJacketShape(gender);
  const frontGeometry = new THREE.ShapeGeometry(frontShape);
  applyJacketUvs(frontGeometry);
  const frontPanel = new THREE.Mesh(frontGeometry, new THREE.MeshStandardMaterial({ map: frontMap, color: "#ffffff", roughness: 0.9, side: THREE.DoubleSide }));
  frontPanel.position.set(0, 0.94, 0.15);
  frontPanel.receiveShadow = true;
  group.add(frontPanel);
  const backGeometry = new THREE.ShapeGeometry(createJacketShape(gender));
  applyJacketUvs(backGeometry);
  const backPanel = new THREE.Mesh(backGeometry, new THREE.MeshStandardMaterial({ map: backMap, color: "#ffffff", roughness: 0.9, side: THREE.DoubleSide }));
  backPanel.position.set(0, 0.94, -0.15);
  backPanel.rotation.y = Math.PI;
  backPanel.receiveShadow = true;
  group.add(backPanel);

  const sleeves = [-1, 1] as const;
  sleeves.forEach((side, index) => {
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.82, 5, 16), fabric);
    sleeve.position.set(side * 0.68, 0.91, 0.015);
    sleeve.rotation.z = side < 0 ? 0.24 : -0.24;
    sleeve.castShadow = true;
    sleeve.receiveShadow = true;
    group.add(sleeve);

    const patch = new THREE.Mesh(
      new THREE.PlaneGeometry(0.22, 0.27),
      new THREE.MeshBasicMaterial({ map: sleeveMaps[index], transparent: true, side: THREE.DoubleSide, depthWrite: false }),
    );
    patch.position.set(side * 0.66, 1.13, 0.177);
    patch.rotation.z = side < 0 ? 0.24 : -0.24;
    group.add(patch);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.022, 8, 18), trim);
    cuff.position.set(side * 0.81, 0.41, 0.04);
    cuff.rotation.set(Math.PI / 2, 0, side < 0 ? 0.24 : -0.24);
    group.add(cuff);

    addEllipsoid(group, new THREE.SphereGeometry(1, 18, 14), face, [side * 0.83, 0.22, 0.035], [0.105, 0.145, 0.095]);
  });

  // Cuello alto, cierre y cuello humano.
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.29, 0.16, 28, 1, true), trim);
  collar.position.set(0, 1.66, 0);
  collar.castShadow = true;
  group.add(collar);
  const zipper = new THREE.Mesh(new THREE.BoxGeometry(0.018, 1.26, 0.015), new THREE.MeshStandardMaterial({ color: "#aeb8be", metalness: 0.18, roughness: 0.58 }));
  zipper.position.set(0, 0.95, 0.19);
  group.add(zipper);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.27, 20), face);
  neck.position.set(0, 1.75, 0);
  group.add(neck);

  // Cabeza y rasgos sencillos de maniquí 3D. La variante femenina lleva cabello recogido.
  addEllipsoid(group, new THREE.SphereGeometry(1, 28, 22), face, [0, 2.12, 0.015], gender === "woman" ? [0.235, 0.30, 0.205] : [0.25, 0.31, 0.215]);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.4), hair);
  cap.position.set(0, 2.17, 0.015);
  cap.scale.set(0.255, 0.31, 0.225);
  group.add(cap);
  if (gender === "woman") {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), hair);
    bun.position.set(0, 2.31, -0.18);
    group.add(bun);
  } else {
    cap.scale.set(0.255, 0.22, 0.225);
    cap.position.y = 2.29;
  }
  for (const x of [-0.082, 0.082]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), faceFeatures);
    eye.position.set(x, 2.16, 0.238);
    group.add(eye);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.033, 12, 10), face);
  nose.scale.set(0.72, 1.2, 0.8);
  nose.position.set(0, 2.105, 0.252);
  group.add(nose);

  // Sombra suave para asentar la figura sobre el fondo blanco.
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.6, 40),
    new THREE.MeshBasicMaterial({ color: "#78818a", transparent: true, opacity: 0.11, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(1.4, 0.42, 1);
  shadow.position.set(0, -1.53, 0);
  group.add(shadow);
}

export function JacketTryOn({
  product,
  customization,
  view,
  onViewChange,
}: {
  product: CatalogProduct;
  customization: JacketCustomization;
  view: GarmentView;
  onViewChange: (view: GarmentView) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const rootRef = useRef<THREE.Group | null>(null);
  const rotationRef = useRef(0);
  const dragRef = useRef<{ x: number; rotation: number } | null>(null);
  const texturesRef = useRef<[THREE.CanvasTexture, THREE.CanvasTexture, THREE.CanvasTexture, THREE.CanvasTexture] | null>(null);
  const [gender, setGender] = useState<GenderModel>("man");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#ffffff");
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
    camera.position.set(0, 0.43, 7.1);
    camera.lookAt(0, 0.43, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "low-power" });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    scene.add(new THREE.HemisphereLight("#ffffff", "#e5e8eb", 2.1));
    const keyLight = new THREE.DirectionalLight("#ffffff", 2.2);
    keyLight.position.set(-3, 5, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(512, 512);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight("#eef4ff", 0.8);
    fillLight.position.set(3, 1, -3);
    scene.add(fillLight);

    const textures = [makeCanvasTexture(), makeCanvasTexture(), makeCanvasTexture(), makeCanvasTexture()] as const;
    texturesRef.current = [...textures];
    const root = new THREE.Group();
    rootRef.current = root;
    scene.add(root);

    const resize = () => {
      const width = canvas.clientWidth || 1;
      const height = canvas.clientHeight || 1;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    resize();

    let frame = 0;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      root.rotation.y += (rotationRef.current - root.rotation.y) * 0.16;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      root.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      textures.forEach((texture) => texture.dispose());
      renderer.dispose();
      rendererRef.current = null;
      rootRef.current = null;
      texturesRef.current = null;
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const textures = texturesRef.current;
    if (!root || !textures) return;
    root.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => material.dispose());
      }
    });
    root.clear();
    addAvatar(root, gender, textures[0], textures[1], [textures[2], textures[3]]);
  }, [gender]);

  useEffect(() => {
    const textures = texturesRef.current;
    if (!textures) return;
    makeGarmentTexture("front", customization, textures[0]);
    makeGarmentTexture("back", customization, textures[1]);
    makeSleeveTexture(customization.leftSleeve, textures[2]);
    makeSleeveTexture(customization.rightSleeve, textures[3]);
  }, [customization]);

  useEffect(() => {
    rotationRef.current = view === "front" ? 0 : Math.PI;
  }, [view]);

  const rotate = (step: number) => {
    rotationRef.current += step;
    const nextView = Math.cos(rotationRef.current) < 0 ? "back" : "front";
    if (nextView !== view) onViewChange(nextView);
  };

  return (
    <section className="w-full overflow-hidden rounded-2xl border border-neutral-200 bg-white text-neutral-900 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 px-3 py-2.5">
        <div>
          <span className="block text-[10px] font-bold uppercase tracking-[0.15em] text-neutral-500">Prueba virtual · modelo 3D</span>
          <span className="block truncate text-[11px] font-semibold text-neutral-800">{product.code} · {product.name}</span>
        </div>
        <div className="flex items-center gap-1 rounded-full bg-neutral-100 p-1">
          {(["man", "woman"] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setGender(type)}
              aria-label={type === "man" ? "Ver modelo masculino 3D" : "Ver modelo femenino 3D"}
              aria-pressed={gender === type}
              className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition ${gender === type ? "bg-neutral-950 text-white shadow-sm" : "text-neutral-600 hover:bg-white"}`}
            >
              {type === "man" ? "Hombre" : "Mujer"}
            </button>
          ))}
        </div>
      </div>
      <div className="relative h-[320px] bg-white sm:h-[360px]">
        <canvas
          ref={canvasRef}
          aria-label={`${gender === "man" ? "Modelo masculino" : "Modelo femenino"} 3D con chaqueta blanca personalizable`}
          className="block h-full w-full touch-none cursor-grab active:cursor-grabbing"
          onPointerDown={(event) => {
            dragRef.current = { x: event.clientX, rotation: rotationRef.current };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (!dragRef.current) return;
            rotationRef.current = dragRef.current.rotation + (event.clientX - dragRef.current.x) * 0.012;
          }}
          onPointerUp={() => {
            dragRef.current = null;
            onViewChange(Math.cos(rotationRef.current) < 0 ? "back" : "front");
          }}
          onPointerCancel={() => { dragRef.current = null; }}
        />
        <div className="absolute inset-x-0 bottom-2 flex items-center justify-center gap-2">
          <button type="button" onClick={() => rotate(-Math.PI / 3)} aria-label="Girar modelo a la izquierda" className="grid size-8 place-items-center rounded-full border border-neutral-200 bg-white/95 text-neutral-700 shadow-sm transition hover:border-neutral-500 hover:text-black"><RotateCcw className="size-3.5" /></button>
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-[9px] font-medium text-neutral-500 shadow-sm">Arrastra para ver frente y espalda</span>
          <button type="button" onClick={() => rotate(Math.PI / 3)} aria-label="Girar modelo a la derecha" className="grid size-8 place-items-center rounded-full border border-neutral-200 bg-white/95 text-neutral-700 shadow-sm transition hover:border-neutral-500 hover:text-black"><RotateCw className="size-3.5" /></button>
        </div>
      </div>
      <div className="border-t border-neutral-100 px-3 py-2 text-center text-[10px] text-neutral-500">
        Chaqueta blanca · los logos y textos se actualizan mientras los editas
      </div>
    </section>
  );
}
