import * as THREE from 'three';
import { STREET } from '../config/palette.js';
import { createBuildingFacadeTextures, createSignboardTexture } from '../textures/buildingTextures.js';

/**
 * Builds both sides of the hero Asakusa / Taisho-Roman boulevard:
 * - Stepped Dutch gables, arched Western theaters, brick cafés, machiya shops
 * - Crisp parchment-cream EdgesGeometry architectural outlines
 * - Prominent right-to-left retro lacquered signboards (珈琲, 眞寫動活, 品洋, 浅草劇場, 甘味処...)
 */
export function buildBuildings(scene) {
  const group = new THREE.Group();
  const facadeTextures = createBuildingFacadeTextures();
  const outlineMaterials = [];

  const facadeMaterials = facadeTextures.map(
    (tex) =>
      new THREE.MeshBasicMaterial({
        map: tex,
      })
  );

  const bodyMat = new THREE.MeshBasicMaterial({ color: '#140f11' });
  const roofMat = new THREE.MeshBasicMaterial({ color: '#1a1c28' });

  function addEdges(mesh, opacity = 0.85, color = '#e2d5b8') {
    const edges = new THREE.EdgesGeometry(mesh.geometry, 18);
    const lineMat = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
    });
    outlineMaterials.push(lineMat);
    const lines = new THREE.LineSegments(edges, lineMat);
    mesh.add(lines);
  }

  // Deterministic building sequence for left (-X) and right (+X) facades
  const rightSignDefs = {
    1: { text: '品洋', xOff: -0.22, y: 5.5, zOff: 0 },
    2: { text: '眞寫動活', xOff: -0.22, y: 5.55, zOff: 0.4 },
    4: { text: '珈琲', xOff: -0.22, y: 5.45, zOff: -0.2 },
    6: { text: '蓄音機', xOff: -0.22, y: 5.6, zOff: 0 },
    8: { text: '洋食屋', xOff: -0.22, y: 5.4, zOff: 0 },
  };

  const leftSignDefs = {
    2: { text: '浅草劇場', variant: 'vermilion', xOff: 0.22, y: 5.8, zOff: 0 },
    4: { text: '甘味処', variant: 'dark', xOff: 0.22, y: 5.45, zOff: 0 },
    6: { text: '書肆', variant: 'dark', xOff: 0.22, y: 5.5, zOff: 0 },
    8: { text: '呉服', variant: 'vermilion', xOff: 0.22, y: 5.5, zOff: 0 },
  };

  const lotZStart = 76;
  const lotZEnd = -62;

  for (const side of [-1, 1]) {
    let cursorZ = lotZStart;
    let idx = 0;

    while (cursorZ > lotZEnd) {
      const styleIdx = (idx + (side > 0 ? 0 : 2)) % 5;
      const widthZ = 12.2 + ((idx * 7 + (side > 0 ? 3 : 5)) % 4) * 1.8;
      const depthX = 11.5 + ((idx * 3) % 3) * 1.5;
      const heightY = 12.8 + ((idx * 5 + (side > 0 ? 1 : 2)) % 4) * 2.1;

      const bldg = new THREE.Group();
      const centerZ = cursorZ - widthZ * 0.5;
      const frontX = side * STREET.BUILDING_X;
      const centerX = frontX + side * (depthX * 0.5);

      bldg.position.set(centerX, 0, centerZ);

      // Main box massing with textured street-facing facade
      const boxGeo = new THREE.BoxGeometry(depthX, heightY, widthZ - 0.18);
      const streetFaceMat = facadeMaterials[styleIdx];
      // Box material order: +x, -x, +y, -y, +z, -z
      const mats = [
        side < 0 ? streetFaceMat : bodyMat,
        side > 0 ? streetFaceMat : bodyMat,
        roofMat,
        bodyMat,
        bodyMat,
        bodyMat,
      ];
      const mainMesh = new THREE.Mesh(boxGeo, mats);
      mainMesh.position.y = heightY * 0.5;
      addEdges(mainMesh, 0.88);
      bldg.add(mainMesh);

      // Crown / Roof / Gable ornament (varies by architectural style)
      const frontLocalX = -side * (depthX * 0.5 - 0.35);

      if (styleIdx === 0) {
        // Dutch Stepped Gable
        const tiers = [
          { w: widthZ * 0.72, h: 1.5 },
          { w: widthZ * 0.48, h: 1.5 },
          { w: widthZ * 0.24, h: 1.2 },
        ];
        let gy = heightY;
        for (const t of tiers) {
          const gGeo = new THREE.BoxGeometry(0.9, t.h, t.w);
          const gMesh = new THREE.Mesh(gGeo, bodyMat);
          gMesh.position.set(frontLocalX, gy + t.h * 0.5, 0);
          addEdges(gMesh, 0.9);
          bldg.add(gMesh);
          gy += t.h;
        }
      } else if (styleIdx === 1) {
        // Arched Classical Pediment & Corner Spire
        const pedGeo = new THREE.CylinderGeometry(widthZ * 0.24, widthZ * 0.24, 1.1, 16, 1, false, 0, Math.PI);
        pedGeo.rotateZ(Math.PI / 2);
        const pedMesh = new THREE.Mesh(pedGeo, bodyMat);
        pedMesh.position.set(frontLocalX, heightY + 0.2, 0);
        addEdges(pedMesh, 0.85);
        bldg.add(pedMesh);

        // Side turret
        const turGeo = new THREE.CylinderGeometry(1.1, 1.2, 3.6, 8);
        const turMesh = new THREE.Mesh(turGeo, bodyMat);
        turMesh.position.set(frontLocalX, heightY + 1.8, -widthZ * 0.36);
        addEdges(turMesh, 0.82);
        bldg.add(turMesh);

        const coneGeo = new THREE.ConeGeometry(1.35, 2.5, 8);
        const coneMesh = new THREE.Mesh(coneGeo, roofMat);
        coneMesh.position.set(frontLocalX, heightY + 4.85, -widthZ * 0.36);
        addEdges(coneMesh, 0.85);
        bldg.add(coneMesh);
      } else if (styleIdx === 3) {
        // Pitched Kawara Roof
        const roofGeo = new THREE.ConeGeometry(Math.max(depthX, widthZ) * 0.62, 3.4, 4);
        roofGeo.rotateY(Math.PI / 4);
        const rMesh = new THREE.Mesh(roofGeo, roofMat);
        rMesh.position.set(0, heightY + 1.7, 0);
        addEdges(rMesh, 0.88);
        bldg.add(rMesh);
      } else {
        // Protruding Parapet Cornice
        const cornGeo = new THREE.BoxGeometry(depthX + 0.5, 0.75, widthZ + 0.1);
        const cornMesh = new THREE.Mesh(cornGeo, bodyMat);
        cornMesh.position.set(-side * 0.25, heightY + 0.35, 0);
        addEdges(cornMesh, 0.9);
        bldg.add(cornMesh);
      }

      // Prominent Mid-Height Retro Signboards (Ref 2 tribute!)
      const signDef = side > 0 ? rightSignDefs[idx] : leftSignDefs[idx];
      if (signDef) {
        const sTex = createSignboardTexture(signDef.text, signDef.variant || 'dark');
        const sGeo = new THREE.PlaneGeometry(5.2, 1.78);
        const sMat = new THREE.MeshBasicMaterial({
          map: sTex,
          side: THREE.DoubleSide,
        });
        const sMesh = new THREE.Mesh(sGeo, sMat);
        sMesh.position.set(-side * (depthX * 0.5 + 0.32), signDef.y, signDef.zOff);
        sMesh.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        bldg.add(sMesh);
      }

      group.add(bldg);
      cursorZ -= widthZ;
      idx++;
    }
  }

  scene.add(group);

  return {
    group,
    update(outlineStrength) {
      for (const mat of outlineMaterials) {
        mat.opacity = 0.88 * outlineStrength;
      }
    },
  };
}
