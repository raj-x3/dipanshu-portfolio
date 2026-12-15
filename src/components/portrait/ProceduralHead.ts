import * as THREE from 'three';
import { buildFacialHeadGeometry, type TaggedTriangle } from './FacialGeometry';
import { buildHairGeometry } from './HairGeometry';
import { applyVertexColors, type MultiViewSampler } from './PortraitTexture';

/*
 * ProceduralHead:
 * - Combines FacialGeometry (head, face landmarks, ears, neck, shoulders) and
 *   HairGeometry (sculpted curly hair cap) into one coherent 3D Group.
 * - Produces solid validation meshes, a depth-only occlusion group (so back-of-head
 *   particles never bleed through the front face), and TaggedTriangles for sampling.
 */

export type ProceduralHeadBundle = {
  solidGroup: THREE.Group;
  depthGroup: THREE.Group;
  triangles: TaggedTriangle[];
  dispose: () => void;
};

export function createProceduralHead(
  sampler: MultiViewSampler,
  detail: 'high' | 'medium' = 'high',
): ProceduralHeadBundle {
  const { headGeo, leftEarGeo, rightEarGeo, triangles: faceTris } = buildFacialHeadGeometry(detail);
  const { scalpGeo, curlGeos, triangles: hairTris } = buildHairGeometry(detail);

  const allGeos = [headGeo, leftEarGeo, rightEarGeo, scalpGeo, ...curlGeos];
  allGeos.forEach((g) => applyVertexColors(g, sampler));

  const solidMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.62,
    metalness: 0.04,
  });

  const depthMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: true,
  });

  const solidGroup = new THREE.Group();
  const depthGroup = new THREE.Group();
  depthGroup.scale.setScalar(0.985);
  depthGroup.renderOrder = 0;

  allGeos.forEach((g) => {
    solidGroup.add(new THREE.Mesh(g, solidMat));
    const depthMesh = new THREE.Mesh(g, depthMat);
    depthMesh.renderOrder = 0;
    depthGroup.add(depthMesh);
  });

  return {
    solidGroup,
    depthGroup,
    triangles: [...faceTris, ...hairTris],
    dispose() {
      allGeos.forEach((g) => g.dispose());
      solidMat.dispose();
      depthMat.dispose();
    },
  };
}
