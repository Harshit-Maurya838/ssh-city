"use client";

import { Canvas, invalidate, useFrame } from "@react-three/fiber";
import {
  type PointerEvent,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { OrthographicCamera } from "three";
import type { LevelId } from "@/sim/types";
import { Archive, LaptopDoor, Parcel } from "./archive";
import { Badges } from "./badge";
import { Clouds, FarTowers, Sailboat } from "./background";
import { Bridge, Ripples, Tunnel } from "./bridge";
import { Player, Spy, Walker } from "./characters";
import { calmQuery, createDriver, type Driver, type Pose } from "./driver";
import { frame } from "./frame";
import { LaptopIsland, ServerIsland } from "./islands";
import { KeyPair } from "./keys";
import { LabelRig, Labels } from "./labels";
import { GROUND, LAPTOP_X, SERVER_X } from "./parts";
import { TURN } from "./places";
import { Sea } from "./sea";

export type CityProps = {
  /** Level 0 is the home page. */
  level: 0 | LevelId;
  /** The bridge and tunnel before a game takes over. Later changes are ignored. */
  bridgeUp?: boolean;
  tunnelSealed?: boolean;
  /** Gets the driver when the 3D view is ready, and null when it goes away. */
  connect?: (driver: Driver | null) => void;
};

const AIM_Y = 3.9;

/** Draws nothing in a hidden tab, and only changes with reduced motion. */
const getFrameloop = () =>
  document.hidden ? "never" : calmQuery().matches ? "demand" : "always";

function watchFrameloop(onChange: () => void) {
  const calm = calmQuery();
  document.addEventListener("visibilitychange", onChange);
  calm.addEventListener("change", onChange);
  return () => {
    document.removeEventListener("visibilitychange", onChange);
    calm.removeEventListener("change", onChange);
  };
}

/** A phone, upright or sideways. It gets fewer pixels and a smaller shadow map. */
const isSmall = () =>
  matchMedia("(max-width: 560px), (max-height: 500px)").matches;

/** Sideways drags turn the city. `touch-pan-y` leaves up and down to the page. */
function useDrag(driver: Driver) {
  const drag = useRef<{ x: number; turn: number } | null>(null);
  const end = () => {
    drag.current = null;
  };
  return {
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      if (!event.isPrimary || event.button !== 0) return;
      drag.current = { x: event.clientX, turn: driver.pose.turn };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event: PointerEvent<HTMLDivElement>) {
      if (!drag.current || !event.isPrimary) return;
      const moved =
        (event.clientX - drag.current.x) / event.currentTarget.clientWidth;
      driver.turnTo(drag.current.turn - moved * 1.6);
    },
    onPointerUp: end,
    onPointerCancel: end,
  };
}

/** First in the Canvas, so everything else sees this frame's pose. */
function DriverRig({
  driver,
  connect,
}: {
  driver: Driver;
  connect: CityProps["connect"];
}) {
  useEffect(() => {
    connect?.(driver);
    return () => {
      connect?.(null);
      driver.stop();
    };
  }, [driver, connect]);

  useFrame((_, delta) => driver.tick(delta));
  return null;
}

function CameraRig({ level, pose }: { level: CityProps["level"]; pose: Pose }) {
  const turn = useRef(TURN.start);

  useFrame(({ camera, size }, delta) => {
    // The camera follows a drag softly. Reduced motion has no soft ending.
    turn.current += calmQuery().matches
      ? pose.turn - turn.current
      : (pose.turn - turn.current) * Math.min(1, delta * 7);
    Object.assign(camera, frame(size.width, size.height, level === 0, level === 4));
    camera.position.set(
      -Math.sin(turn.current) * 20,
      AIM_Y + 13.2,
      Math.cos(turn.current) * 20,
    );
    camera.lookAt(0, AIM_Y, 0);
    (camera as OrthographicCamera).updateProjectionMatrix();
    // The labels need the new camera before the renderer updates it.
    camera.updateMatrixWorld();
  });
  return null;
}

function Light({ shadowSize }: { shadowSize: number }) {
  return (
    <>
      <hemisphereLight args={[0xffffff, 0xd98a86, 1.9]} />
      <directionalLight
        color={0xfff0d8}
        intensity={2.5}
        position={[-9, 17, 11]}
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-normalBias={0.04}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
        shadow-camera-near={1}
        shadow-camera-far={50}
      />
    </>
  );
}

export default function City({
  level,
  bridgeUp = false,
  tunnelSealed = false,
  connect,
}: CityProps) {
  const intro = level === 0;
  const labels = useRef<HTMLDivElement>(null);
  const [driver] = useState(() =>
    createDriver(
      {
        bridgeUp,
        tunnelSealed,
        knownHost: "none",
        impostor: false,
        hasKeyPair: false,
        padlockOnTower: false,
        forward: null,
      },
      () => invalidate(),
    ),
  );
  // Read once: a new size would need a new shadow map.
  const [small] = useState(isSmall);
  const frameloop = useSyncExternalStore(watchFrameloop, getFrameloop);
  const drag = useDrag(driver);

  return (
    <>
      <Canvas
        {...drag}
        className="cursor-grab touch-pan-y select-none active:cursor-grabbing"
        orthographic
        // `manual` stops the Canvas from resetting the edges CameraRig sets.
        camera={{ manual: true, near: -60, far: 120 }}
        dpr={[1, small ? 1.5 : 2]}
        flat
        frameloop={frameloop}
        gl={{ powerPreference: "low-power" }}
        shadows="percentage"
      >
        <DriverRig driver={driver} connect={connect} />
        <CameraRig level={level} pose={driver.pose} />
        {!intro && <LabelRig layerRef={labels} pose={driver.pose} />}
        <Light shadowSize={small ? 1024 : 1536} />
        <Sea level={level} />
        <Ripples x={LAPTOP_X} size={5.5} pose={driver.pose} />
        <Ripples x={SERVER_X} size={6.2} pose={driver.pose} />
        <LaptopIsland withDoor={level === 4} />
        <ServerIsland pose={driver.pose} withImpostor={level === 2} />
        <Bridge pose={driver.pose} />
        <Tunnel pose={driver.pose} />
        {intro ? (
          <Player position={[-1.2, GROUND, 0]} rotation-y={Math.PI / 2} />
        ) : (
          // In level 4 the player stays on the laptop, in front of door 8080.
          <group position={level === 4 ? [-1.75, 0, 0.9] : [0, 0, 0]}>
            <Walker pose={driver.pose} />
          </group>
        )}
        {/* In levels 3 and 4 other things take the place of the badges. */}
        {level === 3 ? (
          <KeyPair pose={driver.pose} />
        ) : level === 4 ? (
          <>
            <Archive pose={driver.pose} />
            <LaptopDoor pose={driver.pose} />
            <Parcel pose={driver.pose} />
          </>
        ) : (
          <Badges pose={driver.pose} />
        )}
        <Spy pose={driver.pose} />
        <Sailboat pose={driver.pose} />
        <Clouds intro={intro} pose={driver.pose} />
        <FarTowers intro={intro} />
      </Canvas>
      {!intro && <Labels layerRef={labels} level={level} />}
    </>
  );
}
