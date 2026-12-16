// Replacements of the modules the project manager uses, served by the vi.mock of its tests
// Local imports
import {
  appStoreMock,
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

function useAppStore(): typeof appStoreMock {
  return appStoreMock;
}

export {
  useAppStore,
  useBackStore,
  useBasemapStore,
  useCameraManagerStore,
  useCrsStore,
  useDataStore,
  useDataStyleStore,
  useFeedbackStore,
  useHybridViewerStore,
  useInfraStore,
  useTreeviewStore,
  useViewerStore,
  viewer_call,
};
