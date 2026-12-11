// The three.js addons.
//
// The package exports "./addons/*" to its examples folder and the
// types ship separately in @types/three, but TypeScript does not
// carry the export map across to the types package for a dynamic
// import. This lines the two up.
declare module "three/addons/loaders/GLTFLoader.js" {
  export {
    GLTF,
    GLTFLoader,
    GLTFLoaderOptions,
  } from "three/examples/jsm/loaders/GLTFLoader";
}
