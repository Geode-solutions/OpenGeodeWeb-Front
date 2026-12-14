type PendingType = "PolygonalSurface3D" | "BRep";

// A file being imported, as the tree lists it
function pending(
  id: string,
  geode_object_type: PendingType,
): { id: string; title: string; geode_object_type: PendingType } {
  return { id, title: `${id}.file`, geode_object_type };
}

export { pending };
