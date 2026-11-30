// JSON imported with the ?navmap suffix is typed as NavMap (unchecked, like a cast).
// Keep the import() inline: a top-level import would stop this being a global declaration.
declare module "*.json?navmap" {
    const navMap: import("@/3d/tilenav/tilenav.types").NavMap;
    export default navMap;
}
