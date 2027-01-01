// Replacements of the modules the project manager uses, served by the vi.mock of its tests
// Third party imports
import { vi } from "vitest";

// Local imports
import {
  backStoreMock,
  basemapStoreMock,
  cameraManagerStoreMock,
  crsStoreMock,
  dataStoreMock,
  dataStyleStoreMock,
  feedbackStoreMock,
  hybridViewerStoreMock,
  infraStoreMock,
  treeviewStoreMock,
  viewerCallMock,
  viewerStoreMock,
} from "@ogw_tests/unit/helpers/project_manager_mocks";

// A project without topography saves nothing of it
const topographyStoreMock = {
  $id: "topography",
  snapshotVersion: 1,
  exportStores: vi.fn<() => undefined>(),
  reset: vi.fn<() => void>(),
  importAddedIds: vi.fn<() => void>(),
  importStores: vi.fn<() => void>(),
};

// The export name of the mocked viewer_call module
const viewer_call = viewerCallMock;

function useInfraStore(): typeof infraStoreMock {
  return infraStoreMock;
}

function useViewerStore(): typeof viewerStoreMock {
  return viewerStoreMock;
}

function useTreeviewStore(): typeof treeviewStoreMock {
  return treeviewStoreMock;
}

function useDataStore(): typeof dataStoreMock {
  return dataStoreMock;
}

function useDataStyleStore(): typeof dataStyleStoreMock {
  return dataStyleStoreMock;
}

function useHybridViewerStore(): typeof hybridViewerStoreMock {
  return hybridViewerStoreMock;
}

function useBasemapStore(): typeof basemapStoreMock {
  return basemapStoreMock;
}

function useTopographyStore(): typeof topographyStoreMock {
  return topographyStoreMock;
}

function useCameraManagerStore(): typeof cameraManagerStoreMock {
  return cameraManagerStoreMock;
}

function useBackStore(): typeof backStoreMock {
  return backStoreMock;
}

function useFeedbackStore(): typeof feedbackStoreMock {
  return feedbackStoreMock;
}

function useCrsStore(): typeof crsStoreMock {
  return crsStoreMock;
}

export {
  useBackStore,
  useBasemapStore,
  useCameraManagerStore,
  useCrsStore,
  useDataStore,
  useDataStyleStore,
  useFeedbackStore,
  useHybridViewerStore,
  useInfraStore,
  useTopographyStore,
  useTreeviewStore,
  useViewerStore,
  viewer_call,
};
