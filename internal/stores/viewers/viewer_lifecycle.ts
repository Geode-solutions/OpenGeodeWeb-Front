// Local imports
import {
  MAX_VIEWERS,
  type ViewerId,
  type ViewerLink,
  type ViewerMode,
  type ViewerRecord,
} from "./types";
import { copyViewerView, disposeViewerStores, duplicateViewerStores } from "./viewer_stores";
import { followersToSync, syncFollowers } from "./camera_link";
import { joinLink, leaveLinks, linkedViewers } from "./links";
// Third party imports
import { type ComputedRef, type Ref, nextTick } from "vue";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { openViewer } from "./open_viewer";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const viewerSchemas = viewer_schemas.opengeodeweb_viewer.viewer;

interface ViewersState {
  viewers: Ref<ViewerRecord[]>;
  viewerIdList: ComputedRef<ViewerId[]>;
  contents: Ref<Record<ViewerId, DataId[]>>;
  links: Ref<ViewerLink[]>;
  counter: Ref<number>;
}

interface ViewerLifecycle {
  newViewer: (prepare?: (viewerId: ViewerId) => void) => Promise<ViewerId>;
  createViewer: (mode: ViewerMode, sourceId: ViewerId) => Promise<ViewerId>;
  closeViewer: (viewerId: ViewerId) => Promise<void>;
}

// An unknown id would create the stores of a viewer that does not exist
function assertViewer(viewers: readonly ViewerRecord[], viewerId: ViewerId): void {
  if (!viewers.some((viewer) => viewer.id === viewerId)) {
    throw new Error(`Unknown viewer: ${viewerId}`);
  }
}

// A new viewer takes the lowest number no open viewer shows: its name, unlike its id, is reused
function freeViewerName(openViewers: readonly ViewerRecord[]): string {
  const names = new Set(openViewers.map((viewer) => viewer.name));
  let number = 1;
  while (names.has(`Viewer ${number}`)) {
    number += 1;
  }
  return `Viewer ${number}`;
}

function describeError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

// Unlisted before anything is disposed: its views unmount first, and nothing asks the stores of a viewer that is
// Being closed (a store opened again would stay registered, and be saved in the projects). A failure is reported:
// The viewer is already gone from the list, and the others must go on
async function removeViewer(state: ViewersState, viewerId: ViewerId): Promise<void> {
  const { viewers, contents, links } = state;
  links.value = leaveLinks(links.value, viewerId);
  viewers.value = viewers.value.filter((viewer) => viewer.id !== viewerId);
  Reflect.deleteProperty(contents.value, viewerId);
  await nextTick();
  try {
    await disposeViewerStores(viewerId);
    await useViewerStore().request({
      schema: viewerSchemas.delete_viewer,
      params: { viewer_id: viewerId },
    });
  } catch (error) {
    const message = describeError(error);
    useFeedbackStore().add_error(0, "", "Viewer error", `Failed to close ${viewerId}: ${message}`);
  }
}

// These actions are not queued: the viewers store runs them one after the other, see lifecycle_queue
function useViewerLifecycle(state: ViewersState): ViewerLifecycle {
  const { viewers, contents, links, counter } = state;

  // The viewer is prepared before it is shown: its views mount as soon as it is listed. A viewer that fails to get
  // Ready is closed again: no half-built viewer stays listed
  async function newViewer(prepare?: (viewerId: ViewerId) => void): Promise<ViewerId> {
    counter.value += 1;
    const viewerId = `viewer_${counter.value}`;
    const view_id = await openViewer(viewerId);
    try {
      prepare?.(viewerId);
      viewers.value.push({ id: viewerId, name: freeViewerName(viewers.value), view_id });
      contents.value[viewerId] = [];
    } catch (error) {
      await removeViewer(state, viewerId);
      throw error;
    }
    return viewerId;
  }

  // A new viewer duplicates a source viewer, given by the caller: it shows the same data
  async function createViewer(mode: ViewerMode, sourceId: ViewerId): Promise<ViewerId> {
    if (viewers.value.length >= MAX_VIEWERS) {
      throw new Error(`A project shows at most ${MAX_VIEWERS} viewers`);
    }
    assertViewer(viewers.value, sourceId);
    const viewerId = await newViewer((newViewerId) => {
      copyViewerView(sourceId, newViewerId);
    });
    try {
      const content = [...(contents.value[sourceId] ?? [])];
      // Read by the views of the viewer, which mount as soon as it is listed
      contents.value[viewerId] = content;
      await duplicateViewerStores(sourceId, viewerId, content);
      if (mode === "duplicate_linked") {
        links.value = joinLink(links.value, sourceId, viewerId);
      }
    } catch (error) {
      await removeViewer(state, viewerId);
      throw error;
    }
    return viewerId;
  }

  async function closeViewer(viewerId: ViewerId): Promise<void> {
    assertViewer(viewers.value, viewerId);
    if (viewers.value.length <= 1) {
      throw new Error("The last viewer cannot be closed");
    }
    const followers = followersToSync(viewerId, linkedViewers(links.value, viewerId));
    // A camera synced by a linked viewer while this one closes must not reach it once deleted
    await removeViewer(state, viewerId);
    await syncFollowers(followers);
  }

  return { newViewer, createViewer, closeViewer };
}

export type { ViewerLifecycle, ViewersState };
export { assertViewer, useViewerLifecycle };
