import type { BlockGeodeId } from "@ogw_front/types/identifiers";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { NonEmptyArray } from "@ogw_front/utils/arrays";
import type { ValidAttributeInput } from "@ogw_internal/stores/data_style/remote/attribute_types";

interface ColorGroup {
  color: ColorRGBA | undefined;
  blockGeodeIds: BlockGeodeId[];
}

interface AttributeGroup extends ValidAttributeInput {
  blockGeodeIds: NonEmptyArray<BlockGeodeId>;
}

export type { AttributeGroup, ColorGroup };
