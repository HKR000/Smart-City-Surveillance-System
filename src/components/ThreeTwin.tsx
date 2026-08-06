import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { CityState, Location } from "../types";

interface ThreeTwinProps {
  cityState: CityState;
  selectedIncidentId?: string | null;
  onSelectIncident: (id: string) => void;
}

export default function ThreeTwin({ cityState, selectedIncidentId, onSelectIncident }: ThreeTwinProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredBuilding, setHoveredBuilding] = useState<string | null>(null);

  // Map latitude/longitude to 3D grid space (centered around Noida Center)
  const CENTER_LAT = 28.6273;
  const CENTER_LNG = 77.3725;
  const SCALE = 12000; // Multiplier to stretch lat/lng into meter-like dimensions

  const to3DCoords = (loc: Location): { x: number; z: number } => {
    return {
      x: (loc.lng - CENTER_LNG) * SCALE,
      z: -(loc.lat - CENTER_LAT) * SCALE, // invert latitude for webgl screen-z
    };
  };

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth || 500;
    const height = container.clientHeight || 400;

    // 1. Scene & Render Engine
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07070a);
    scene.fog = new THREE.FogExp2(0x07070a, 0.015);

    // 2. Camera Setup
    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 1000);
    camera.position.set(0, 45, 65);
    camera.lookAt(0, 0, 0);

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    // 4. Atmospheric Lighting
    const ambientLight = new THREE.AmbientLight(0x111122);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0x223366, 1.5);
    dirLight1.position.set(50, 100, 50);
    scene.add(dirLight1);

    const cityGlowLight = new THREE.PointLight(0x10b981, 1, 80);
    cityGlowLight.position.set(0, 10, 0);
    scene.add(cityGlowLight);

    // 5. Grid Ground plane
    const gridHelper = new THREE.GridHelper(150, 60, 0x1e293b, 0x0f172a);
    gridHelper.position.y = -0.1;
    scene.add(gridHelper);

    // 6. Draw Simulated Extruded Skyscrapers / City Blocks
    const buildingsGroup = new THREE.Group();
    const buildingGeometries: Array<{ mesh: THREE.Mesh; id: string; label: string }> = [];

    // Deterministic random skyscrapers layout
    const blockSpacing = 12;
    const numRows = 7;
    const numCols = 7;

    for (let r = -Math.floor(numRows / 2); r <= Math.floor(numRows / 2); r++) {
      for (let c = -Math.floor(numCols / 2); c <= Math.floor(numCols / 2); c++) {
        // Leave gaps for "roads"
        if (r === 0 || c === 0) continue;

        const bWidth = 4 + Math.random() * 3;
        const bDepth = 4 + Math.random() * 3;
        const bHeight = 8 + Math.random() * 25;

        const geom = new THREE.BoxGeometry(bWidth, bHeight, bDepth);
        
        // Premium cyber slate material with emissive windows
        const mat = new THREE.MeshPhongMaterial({
          color: 0x181825,
          emissive: 0x0f172a,
          specular: 0x3f3f46,
          shininess: 30,
          flatShading: true,
        });

        const mesh = new THREE.Mesh(geom, mat);
        mesh.position.set(c * blockSpacing + (Math.random() * 2 - 1), bHeight / 2, r * blockSpacing + (Math.random() * 2 - 1));
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        
        // Add wireframe highlight edges
        const edgesGeom = new THREE.EdgesGeometry(geom);
        const edgesMat = new THREE.LineBasicMaterial({
          color: Math.random() > 0.5 ? 0x047857 : 0x0369a1, // Emerald or Sky Blue cyberpunk neon
          transparent: true,
          opacity: 0.5,
        });
        const wireframe = new THREE.LineSegments(edgesGeom, edgesMat);
        mesh.add(wireframe);

        buildingsGroup.add(mesh);
        buildingGeometries.push({ mesh, id: `BLDG-${r}-${c}`, label: `Sector 62 Block ${Math.abs(r * c) + 1}` });
      }
    }
    scene.add(buildingsGroup);

    // 7. Draw Streets
    const roadsGroup = new THREE.Group();
    cityState.roads.forEach((road) => {
      // Create continuous glowing ribbons for roads
      const points: THREE.Vector3[] = [];
      road.coordinates.forEach((coord) => {
        const p = to3DCoords(coord);
        points.push(new THREE.Vector3(p.x, 0.05, p.z));
      });

      if (points.length < 2) return;

      const curve = new THREE.CatmullRomCurve3(points);
      const roadGeom = new THREE.TubeGeometry(curve, 20, 1.2, 8, false);
      
      // Map congestion to color: Green to Red
      let roadColor = 0x10b981; // emerald
      if (road.congestion > 55) {
        roadColor = 0xef4444; // red
      } else if (road.congestion > 25) {
        roadColor = 0xf59e0b; // amber
      }

      const roadMat = new THREE.MeshBasicMaterial({
        color: roadColor,
        wireframe: true,
        transparent: true,
        opacity: 0.35,
      });

      const roadMesh = new THREE.Mesh(roadGeom, roadMat);
      roadsGroup.add(roadMesh);
    });
    scene.add(roadsGroup);

    // 8. Dynamic Floating Patrol Drones
    const dronesGroup = new THREE.Group();
    const droneObjects: Array<{ mesh: THREE.Group; id: string }> = [];

    cityState.drones.forEach((drone) => {
      const droneObj = new THREE.Group();
      const p = to3DCoords(drone.location);
      droneObj.position.set(p.x, 12, p.z);

      // Body (Sleek sci-fi rotor shell)
      const bodyGeom = new THREE.BoxGeometry(1.5, 0.3, 1.5);
      const bodyMat = new THREE.MeshPhongMaterial({ color: 0x3f3f46, shininess: 80 });
      const body = new THREE.Mesh(bodyGeom, bodyMat);
      droneObj.add(body);

      // Rotors
      const rotorGeom = new THREE.CylinderGeometry(0.6, 0.6, 0.05, 6);
      const rotorMat = new THREE.MeshBasicMaterial({ color: 0xa1a1aa, wireframe: true });
      
      [-0.8, 0.8].forEach((dx) => {
        [-0.8, 0.8].forEach((dz) => {
          const rotor = new THREE.Mesh(rotorGeom, rotorMat);
          rotor.position.set(dx, 0.15, dz);
          rotor.name = "rotor";
          droneObj.add(rotor);
        });
      });

      // LED Blinking light
      const ledGeom = new THREE.SphereGeometry(0.18, 8, 8);
      const ledMat = new THREE.MeshBasicMaterial({ color: drone.status === "Dispatched" ? 0xef4444 : 0x10b981 });
      const led = new THREE.Mesh(ledGeom, ledMat);
      led.position.set(0, -0.2, 0);
      led.name = "led";
      droneObj.add(led);

      dronesGroup.add(droneObj);
      droneObjects.push({ mesh: droneObj, id: drone.id });
    });
    scene.add(dronesGroup);

    // 9. Incident Beacons (Cones shooting neon laser into sky!)
    const incidentBeaconsGroup = new THREE.Group();
    const incidentBeacons: Array<{ mesh: THREE.Mesh; id: string }> = [];

    cityState.incidents.forEach((inc) => {
      if (inc.status === "Resolved") return;

      const p = to3DCoords(inc.location);
      const height = 18;
      const coneGeom = new THREE.CylinderGeometry(0.1, 1.8, height, 8, 1, true);
      
      let beaconColor = 0xf59e0b; // High/Medium amber
      if (inc.severity === "Critical") beaconColor = 0xef4444; // critical red
      else if (inc.severity === "Low") beaconColor = 0x3b82f6; // blue

      const coneMat = new THREE.MeshBasicMaterial({
        color: beaconColor,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });

      const beacon = new THREE.Mesh(coneGeom, coneMat);
      beacon.position.set(p.x, height / 2, p.z);
      
      // Floating indicator ring
      const ringGeom = new THREE.RingGeometry(0.5, 2.5, 16);
      const ringMat = new THREE.MeshBasicMaterial({
        color: beaconColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.6,
      });
      const ring = new THREE.Mesh(ringGeom, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -height / 2 + 0.1;
      ring.name = "ground_ripple";
      beacon.add(ring);

      incidentBeaconsGroup.add(beacon);
      incidentBeacons.push({ mesh: beacon, id: inc.id });
    });
    scene.add(incidentBeaconsGroup);

    // 10. IoT Sensor Nodes (Glowing gems)
    const sensorGroup = new THREE.Group();
    cityState.sensors.forEach((sensor) => {
      const p = to3DCoords(sensor.location);
      const sensorGeom = new THREE.OctahedronGeometry(0.8, 0);
      let sensorColor = 0x10b981;
      if (sensor.status === "Warning") sensorColor = 0xf59e0b;
      if (sensor.status === "Critical") sensorColor = 0xef4444;

      const sensorMat = new THREE.MeshBasicMaterial({ color: sensorColor, wireframe: true });
      const sensorMesh = new THREE.Mesh(sensorGeom, sensorMat);
      sensorMesh.position.set(p.x, 2, p.z);
      sensorGroup.add(sensorMesh);
    });
    scene.add(sensorGroup);

    // 11. Animate Loops
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Spin Rotors on Drones
      dronesGroup.traverse((child) => {
        if (child.name === "rotor") {
          child.rotation.y += 0.4;
        }
        if (child.name === "led" && child instanceof THREE.Mesh) {
          // Blink LED on and off
          const s = Math.sin(elapsedTime * 6);
          (child.material as THREE.MeshBasicMaterial).opacity = s > 0 ? 1 : 0.2;
          (child.material as THREE.MeshBasicMaterial).transparent = true;
        }
      });

      // Animate Incident Ripple Rings & Rotate Beacons
      incidentBeaconsGroup.children.forEach((beacon) => {
        beacon.rotation.y += 0.008;
        const ripple = beacon.getObjectByName("ground_ripple");
        if (ripple) {
          const scaleVal = 1 + (Math.sin(elapsedTime * 3) * 0.3);
          ripple.scale.set(scaleVal, scaleVal, scaleVal);
        }
      });

      // Slowly rotate city blocks for cinematic preview
      if (!selectedIncidentId) {
        scene.rotation.y = elapsedTime * 0.015;
      } else {
        // Orbit/focus camera on the active incident
        const focusedInc = cityState.incidents.find((i) => i.id === selectedIncidentId);
        if (focusedInc) {
          const targetCoords = to3DCoords(focusedInc.location);
          // Interpolate scene rotation to focus
          scene.rotation.y = THREE.MathUtils.lerp(scene.rotation.y, 0, 0.05);
          camera.lookAt(targetCoords.x, 3, targetCoords.z);
        }
      }

      // Rotate sensors
      sensorGroup.children.forEach((s) => {
        s.rotation.y += 0.01;
        s.rotation.x += 0.005;
      });

      renderer.render(scene, camera);
    };

    animate();

    // 12. Responsive Canvas Scaling Observer (Anti-HMR fickers / precise resizing)
    const resizeObserver = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const entry = entries[0];
      const newWidth = entry.contentRect.width;
      const newHeight = entry.contentRect.height;
      
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    });

    resizeObserver.observe(container);

    // Cleanup
    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [cityState, selectedIncidentId]);

  return (
    <div className="relative w-full h-full min-h-[380px] bg-zinc-950 rounded-xl overflow-hidden border border-zinc-800/80 shadow-inner">
      {/* 3D view indicators */}
      <div className="absolute top-3 left-3 z-10 bg-zinc-900/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-zinc-700/60 text-xs flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <span className="font-display font-medium tracking-wide uppercase text-zinc-300">3D Simulation Twin View</span>
      </div>

      <div className="absolute top-3 right-3 z-10 bg-zinc-900/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-zinc-700/60 text-xs flex items-center gap-2">
        <span className="font-mono text-zinc-400">FPS: 60 | GPU Acceleration</span>
      </div>

      <div ref={containerRef} className="w-full h-full min-h-[380px]" />

      <div className="absolute bottom-3 left-3 right-3 z-10 grid grid-cols-3 gap-2 bg-zinc-900/80 backdrop-blur-sm p-2 rounded-lg border border-zinc-800 text-[10px] text-zinc-400 font-mono">
        <div>
          <span className="text-emerald-500">■</span> Skyscraper Wireframe: Grid Blocks
        </div>
        <div>
          <span className="text-amber-500">▲</span> Pulsing Cones: Incident Spot
        </div>
        <div>
          <span className="text-sky-500">●</span> Octahedrons: IoT Sensor Node
        </div>
      </div>
    </div>
  );
}
