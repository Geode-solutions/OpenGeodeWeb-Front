// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { nextTick } from "vue";

// Local imports
import { useHybridViewerHighlight } from "@ogw_internal/stores/hybrid_viewer/highlight";
import { useHybridViewerRuler } from "@ogw_internal/stores/hybrid_viewer/ruler";

describe("ruler hover highlight", () => {
  beforeEach(() => {
    const highlight = useHybridViewerHighlight("viewer_1");
    vi.spyOn(highlight, "clearHoverHighlight").mockReturnValue();
    highlight.is_hover_highlight.value = true;
    highlight.hover_highlight_field_type.value = "CELL";
  });

  test("leaves the user hover highlight untouched without snap", async () => {
    const { is_hover_highlight, hover_highlight_field_type } = useHybridViewerHighlight("viewer_1");
    const ruler = useHybridViewerRuler("viewer_1");

    ruler.is_ruler_active.value = true;
    await nextTick();

    expect(is_hover_highlight.value).toBe(true);
    expect(hover_highlight_field_type.value).toBe("CELL");
  });

  test("snaps on points, then restores the user hover highlight", async () => {
    const { is_hover_highlight, hover_highlight_field_type } = useHybridViewerHighlight("viewer_1");
    const ruler = useHybridViewerRuler("viewer_1");

    ruler.is_ruler_active.value = true;
    ruler.ruler_snap.value = true;
    await nextTick();

    expect(hover_highlight_field_type.value).toBe("POINT");

    ruler.deactivateRuler();
    await nextTick();

    expect(is_hover_highlight.value).toBe(true);
    expect(hover_highlight_field_type.value).toBe("CELL");
  });
});
