/* What the app uses from Three.js. Bundled as one classic script, so the demo also opens straight from disk:
     npm i three@0.188.0 esbuild
     npx esbuild three-entry.js --bundle --minify --format=iife --global-name=THREE --legal-comments=inline --outfile=three.min.js */
export {
  BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, DirectionalLight, HemisphereLight, InstancedMesh, Matrix4, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, OrthographicCamera, PerspectiveCamera, Scene, SphereGeometry, Vector3, Vector4, WebGLRenderer
} from "three";
export { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
