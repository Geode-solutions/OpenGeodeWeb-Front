// Third party imports
import { describe, expect, test, vi } from "vitest";
import { newInstance as vtkLight } from "@kitware/vtk.js/Rendering/Core/Light";
import { newInstance as vtkMapper } from "@kitware/vtk.js/Rendering/Core/Mapper";
import { newInstance as vtkRenderer } from "@kitware/vtk.js/Rendering/Core/Renderer";
// @ts-expect-error -- vtk.js does not type its OpenGL mapper
import { extend as extendOpenGLMapper } from "@kitware/vtk.js/Rendering/OpenGL/PolyDataMapper";

// Local imports
import { addLightKit, skipHighlights } from "@ogw_internal/stores/hybrid_viewer/light_kit";

vi.setConfig({ testTimeout: 10_000 });

const PRECISION = 6;
const AZIMUTH_DEGREES = 70;
const ELEVATION_DEGREES = 40;

// The lights of VTK 9.6.2's vtkLightKit with neutral key and fill lights, as in test_viewer.py of OpenGeodeWeb-Viewer.
// The positions are in camera light coordinates.
// oxlint-disable no-magic-numbers -- the values of VTK's kit
const WHITE = [0.9998, 0.9998, 0.9998];
const KIT_LIGHTS = [
  { position: [0, 0, 1], intensity: 0.25 },
  { position: [0.1116, 0.766, 0.633], intensity: 0.75 },
  { position: [-0.0449, -0.9659, 0.2549], intensity: 0.25 },
  { position: [0.9397, 0, -0.342], intensity: 0.2143 },
  { position: [-0.9397, 0, -0.342], intensity: 0.2143 },
];
// oxlint-enable no-magic-numbers

// Rounded, without the sign of a zero
function rounded(values: readonly number[]): number[] {
  return values.map((value) => Number(value.toFixed(PRECISION)) + 0);
}

describe("light kit of the light view", () => {
  test("the renderer has the neutral directional camera lights of VTK's light kit", () => {
    const renderer = vtkRenderer();

    addLightKit(renderer);

    const lights = renderer.getLights().map((light) => ({
      lightType: light.getLightType(),
      positional: light.getPositional(),
      position: rounded(light.getPosition()),
      focalPoint: rounded(light.getFocalPoint()),
      intensity: light.getIntensity(),
      color: rounded(light.getColor()),
    }));

    expect(lights).toStrictEqual(
      KIT_LIGHTS.map(({ position, intensity }) => ({
        lightType: "CameraLight",
        positional: false,
        position,
        focalPoint: [0, 0, 0],
        intensity,
        color: WHITE,
      })),
    );
  });

  test("the kit replaces the lights the renderer had", () => {
    const renderer = vtkRenderer();
    const previousLight = vtkLight();
    renderer.addLight(previousLight);

    addLightKit(renderer);

    expect(renderer.hasLight(previousLight)).toBe(false);
    expect(renderer.getLights()).toHaveLength(KIT_LIGHTS.length);
  });

  // Vtk.js lights hand their arrays out by reference, and each light gets its own copy of the kit's (macro.obj copies the
  // Arrays of a new object): a light changed in place must not change the kit's values, nor the other lights or viewers
  test("the lights share no position or color", () => {
    const renderer = vtkRenderer();
    const otherRenderer = vtkRenderer();
    addLightKit(renderer);
    addLightKit(otherRenderer);
    const [headLight] = renderer.getLights();

    headLight?.getColorByReference().fill(0);
    headLight?.getPositionByReference().fill(0);

    const otherColors = otherRenderer.getLights().map((light) => rounded(light.getColor()));
    const otherPositions = otherRenderer.getLights().map((light) => rounded(light.getPosition()));
    const backColors = renderer.getLights().map((light) => rounded(light.getColor()));

    expect(otherColors).toStrictEqual(KIT_LIGHTS.map(() => WHITE));
    expect(otherPositions).toStrictEqual(KIT_LIGHTS.map(({ position }) => position));
    expect(backColors.slice(1)).toStrictEqual(KIT_LIGHTS.slice(1).map(() => WHITE));
  });

  // Vtk.js' PolyDataMapper, lighting with several lights, gives the shader the direction of a light that is not a scene
  // Light untransformed, as a view direction: the direction of each light must not depend on the camera, and each light
  // Keeps its direction from the camera, as in the viewer, wherever the camera turns
  test("each light keeps its direction from the camera when the camera moves", () => {
    const renderer = vtkRenderer();
    addLightKit(renderer);
    const camera = renderer.getActiveCamera();

    camera.azimuth(AZIMUTH_DEGREES);
    camera.elevation(ELEVATION_DEGREES);
    camera.orthogonalizeViewUp();
    renderer.updateLightsGeometryToFollowCamera();

    const directions = renderer.getLights().map((light) => rounded(light.getDirection()));

    expect(directions).toStrictEqual(
      KIT_LIGHTS.map(({ position }) =>
        rounded(position.map((coordinate) => -coordinate / Math.hypot(...position))),
      ),
    );
  });
});

interface FragmentShaders {
  Fragment: string;
}
interface OpenGLMapper {
  replaceShaderLight: (shaders: FragmentShaders) => void;
  applyShaderReplacements: (shaders: FragmentShaders, viewSpec: object | undefined) => void;
}

// The light code that vtk.js generates for the kit
function kitLightShaders(): { shaders: FragmentShaders; openGLMapper: OpenGLMapper } {
  const lastValues: Record<string, number> = {
    lastLightComplexity: 2,
    lastLightCount: KIT_LIGHTS.length,
  };
  // oxlint-disable-next-line no-unsafe-type-assertion -- extend fills it in
  const openGLMapper = {} as OpenGLMapper;
  // oxlint-disable-next-line no-unsafe-call -- vtk.js does not type its OpenGL mapper
  extendOpenGLMapper(
    openGLMapper,
    {},
    { lastBoundBO: { getReferenceByName: (name: string) => lastValues[name] } },
  );
  const shaders = { Fragment: "//VTK::Light::Dec\n//VTK::Light::Impl" };
  openGLMapper.replaceShaderLight(shaders);
  return { shaders, openGLMapper };
}

describe("highlights of the light view", () => {
  // On the shader of the installed vtk.js: a version that writes its highlights otherwise fails here
  test("the parts compute the diffuse light of each light, and no highlight", () => {
    const { shaders, openGLMapper } = kitLightShaders();

    expect(shaders.Fragment.match(/pow\(/gu)).toHaveLength(KIT_LIGHTS.length);

    const mapper = vtkMapper();

    skipHighlights(mapper);
    // oxlint-disable-next-line no-unsafe-type-assertion -- typed as a bare object by vtk.js
    const { OpenGL } = mapper.getViewSpecificProperties() as { OpenGL: object };
    openGLMapper.applyShaderReplacements(shaders, OpenGL);

    expect(shaders.Fragment).not.toContain("pow(");
    expect(shaders.Fragment.match(/float sf = 0\.0;/gu)).toHaveLength(KIT_LIGHTS.length);
    expect(shaders.Fragment.match(/diffuseL \+=/gu)).toHaveLength(KIT_LIGHTS.length);
  });
});
