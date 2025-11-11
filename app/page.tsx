"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

const SCENE_DURATION = 20000; // 20 seconds in ms

function createSpaceship(color: number) {
  const ship = new THREE.Group();

  const hullGeometry = new THREE.ConeGeometry(0.32, 1.8, 12);
  const hullMaterial = new THREE.MeshStandardMaterial({
    color,
    metalness: 0.6,
    roughness: 0.3,
    emissive: new THREE.Color(color).multiplyScalar(0.25)
  });
  const hull = new THREE.Mesh(hullGeometry, hullMaterial);
  hull.rotateX(Math.PI / 2);
  ship.add(hull);

  const wingGeometry = new THREE.BoxGeometry(1.4, 0.08, 0.38);
  const wingMaterial = new THREE.MeshStandardMaterial({
    color,
    metalness: 0.55,
    roughness: 0.25,
    emissive: new THREE.Color(color).multiplyScalar(0.35)
  });
  const wings = new THREE.Mesh(wingGeometry, wingMaterial);
  wings.position.z = -0.1;
  ship.add(wings);

  const engineGeometry = new THREE.CylinderGeometry(0.22, 0.33, 0.45, 16);
  const engineMaterial = new THREE.MeshStandardMaterial({
    color: 0x0a0f2b,
    emissive: 0x2759ff,
    emissiveIntensity: 2.4,
    metalness: 0.8,
    roughness: 0.2
  });
  const engine = new THREE.Mesh(engineGeometry, engineMaterial);
  engine.position.set(0, -0.75, 0);
  ship.add(engine);

  return ship;
}

function createThrusterTrail(color: THREE.ColorRepresentation) {
  const trailGeometry = new THREE.CylinderGeometry(0.12, 0.02, 3.4, 8, 1, true);
  trailGeometry.translate(0, -1.7, 0);
  const trailMaterial = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.6,
    side: THREE.DoubleSide
  });

  return new THREE.Mesh(trailGeometry, trailMaterial);
}

function generateStarfield(density = 2200) {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(density * 3);
  const colors = new Float32Array(density * 3);

  for (let i = 0; i < density; i += 1) {
    const radius = THREE.MathUtils.randFloat(40, 220);
    const theta = THREE.MathUtils.randFloatSpread(360);
    const phi = THREE.MathUtils.randFloatSpread(360);

    const x = radius * Math.sin(theta) * Math.cos(phi);
    const y = radius * Math.sin(theta) * Math.sin(phi);
    const z = radius * Math.cos(theta);

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    const color = new THREE.Color().setHSL(THREE.MathUtils.randFloat(0.55, 0.65), 0.8, THREE.MathUtils.randFloat(0.6, 0.9));
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }

  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  const material = new THREE.PointsMaterial({
    size: 0.85,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false
  });

  return new THREE.Points(geometry, material);
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export default function Page() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timelineRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x010206, 0.025);

    const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 2.5, 7);

    const ambientLight = new THREE.AmbientLight(0x4a6dcf, 0.7);
    scene.add(ambientLight);

    const keyLight = new THREE.SpotLight(0x78a2ff, 1.6, 40, Math.PI / 5, 0.25, 2);
    keyLight.position.set(-6, 9, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xa97dff, 1.1);
    rimLight.position.set(6, -2, -4);
    scene.add(rimLight);

    const nebulaGeometry = new THREE.SphereGeometry(110, 48, 48);
    const nebulaMaterial = new THREE.MeshBasicMaterial({
      color: 0x021027,
      transparent: true,
      opacity: 0.38,
      side: THREE.BackSide
    });
    const nebula = new THREE.Mesh(nebulaGeometry, nebulaMaterial);
    scene.add(nebula);

    const stars = generateStarfield();
    scene.add(stars);

    const leadShip = createSpaceship(0xf6f5ff);
    const chaserShip = createSpaceship(0x6cf2ff);

    const leadTrail = createThrusterTrail(0x52c7ff);
    const chaserTrail = createThrusterTrail(0xbaffff);
    leadShip.add(leadTrail);
    chaserShip.add(chaserTrail);

    scene.add(leadShip);
    scene.add(chaserShip);

    const leadTrack: THREE.Vector3[] = [];
    const chaseTrack: THREE.Vector3[] = [];

    const trackSegments = 500;
    for (let i = 0; i <= trackSegments; i += 1) {
      const t = i / trackSegments;
      const eased = easeInOutCubic(t);

      const leadX = Math.sin(eased * Math.PI * 2) * (4 + Math.sin(t * 2) * 0.8);
      const leadY = Math.sin(eased * Math.PI) * 2.8 + Math.sin(t * 6) * 0.2;
      const leadZ = Math.cos(eased * Math.PI * 2) * (4 - Math.sin(t * 3) * 0.4) - 4;
      leadTrack.push(new THREE.Vector3(leadX, leadY, leadZ));

      const chaseOffset = 0.045;
      const chaseT = Math.max(t - chaseOffset, 0);
      const chaseEase = easeInOutCubic(chaseT);
      const chaseX = Math.sin(chaseEase * Math.PI * 2 + 0.2) * (4.6 + Math.sin(t * 3) * 0.5);
      const chaseY = Math.sin(chaseEase * Math.PI) * 2.5 + Math.cos(t * 5) * 0.3 - 0.4;
      const chaseZ = Math.cos(chaseEase * Math.PI * 2 + 0.2) * (4.2 - Math.cos(t * 2) * 0.6) - 4.5;
      chaseTrack.push(new THREE.Vector3(chaseX, chaseY, chaseZ));
    }

    const leadLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(leadTrack),
      new THREE.LineBasicMaterial({ color: 0x5fa6ff, transparent: true, opacity: 0.15 })
    );
    const chaseLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(chaseTrack),
      new THREE.LineBasicMaterial({ color: 0x79ffe8, transparent: true, opacity: 0.15 })
    );
    scene.add(leadLine);
    scene.add(chaseLine);

    const clock = new THREE.Clock();
    let startTime = performance.now();

    const getPointOnTrack = (track: THREE.Vector3[], t: number) => {
      const clampedT = Math.min(Math.max(t, 0), 1);
      const scaled = clampedT * (track.length - 1);
      const idx = Math.floor(scaled);
      const frac = scaled - idx;
      if (idx >= track.length - 1) {
        return track[track.length - 1].clone();
      }
      return track[idx].clone().lerp(track[idx + 1], frac);
    };

    const updateShipPose = (ship: THREE.Object3D, track: THREE.Vector3[], t: number) => {
      const current = getPointOnTrack(track, t);
      const ahead = getPointOnTrack(track, Math.min(t + 0.01, 1));
      ship.position.copy(current);
      const direction = ahead.clone().sub(current).normalize();
      const up = new THREE.Vector3(0, 1, 0);
      const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
      ship.setRotationFromQuaternion(quaternion);
      const bankStrength = direction.x * 0.4;
      ship.rotateOnAxis(new THREE.Vector3(0, 1, 0), Math.PI / 2);
      ship.rotateZ(bankStrength);
    };

    const cameraRig = new THREE.Group();
    cameraRig.add(camera);
    scene.add(cameraRig);

    const animate = () => {
      renderer.setAnimationLoop(() => {
        const elapsed = performance.now() - startTime;
        const progress = Math.min(elapsed / SCENE_DURATION, 1);
        const timeline = timelineRef.current;
        if (timeline) {
          timeline.style.setProperty("--progress", progress.toFixed(4));
          timeline.dataset.progress = "";
        }

        const leadT = progress;
        const chaseT = Math.max(progress - 0.03, 0);

        updateShipPose(leadShip, leadTrack, leadT);
        updateShipPose(chaserShip, chaseTrack, chaseT);

        const cameraTarget = leadShip.position.clone().lerp(chaserShip.position, 0.4);
        const rigTarget = cameraTarget.clone().add(new THREE.Vector3(0, 0.6, 2.8));
        cameraRig.position.lerp(rigTarget, 0.08);
        camera.lookAt(cameraTarget);

        const starRotation = clock.getDelta() * 0.01;
        stars.rotation.y += starRotation;
        nebula.rotation.y += starRotation * 0.2;

        renderer.render(scene, camera);

        if (progress >= 1) {
          renderer.setAnimationLoop(null);
        }
      });
    };

    animate();

    const handleResize = () => {
      renderer.setSize(window.innerWidth, window.innerHeight);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    };

    window.addEventListener("resize", handleResize);

    return () => {
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
      scene.clear();
    };
  }, []);

  return (
    <main>
      <h1>Celestial Pursuit</h1>
      <div id="timeline" ref={timelineRef} />
      <div id="hud">Runtime: 20 Seconds</div>
      <div id="canvas-container">
        <canvas ref={canvasRef} />
      </div>
    </main>
  );
}
