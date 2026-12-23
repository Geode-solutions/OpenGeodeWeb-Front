import type { RGBColor, Vector3 } from "@kitware/vtk.js/types";
import { newInstance as vtkLight } from "@kitware/vtk.js/Rendering/Core/Light";
import type vtkMapper from "@kitware/vtk.js/Rendering/Core/Mapper";
import type { vtkRenderer } from "./vtk_types";

// A light of the kit. Its position is in camera light coordinates: the camera is at (0, 0, 1) and looks at the origin.
// The light looks at the origin too.
interface KitLight {
  position: Vector3;
  intensity: number;
}

// The lights of VTK 9.6.2's vtkLightKit, with neutral key and fill lights.
// OpenGeodeWeb-Viewer lights its renderers with the same kit, so the light view and the image that replaces it match.
// Change both together: test_viewer.py of OpenGeodeWeb-Viewer checks the same values.
// oxlint-disable no-magic-numbers -- the values of VTK's kit
const WHITE: RGBColor = [0.9998, 0.9998, 0.9998];
const HEAD_LIGHT: KitLight = { position: [0, 0, 1], intensity: 0.25 };
const KEY_LIGHT: KitLight = { position: [0.1116, 0.766, 0.633], intensity: 0.75 };
const FILL_LIGHT: KitLight = { position: [-0.0449, -0.9659, 0.2549], intensity: 0.25 };
const RIGHT_BACK_LIGHT: KitLight = { position: [0.9397, 0, -0.342], intensity: 0.2143 };
const LEFT_BACK_LIGHT: KitLight = { position: [-0.9397, 0, -0.342], intensity: 0.2143 };
// oxlint-enable no-magic-numbers
const KIT_LIGHTS = [HEAD_LIGHT, KEY_LIGHT, FILL_LIGHT, RIGHT_BACK_LIGHT, LEFT_BACK_LIGHT];

// The light view is lit by the kit only: vtk.js creates no headlight of its own while the renderer has a light on.
// The head light is a camera light placed at the camera, not a vtk.js head light.
// A vtk.js head light would light from elsewhere once the camera turns: its shader reads a world direction as a view one.
function addLightKit(renderer: vtkRenderer): void {
  renderer.removeAllLights();
  for (const { position, intensity } of KIT_LIGHTS) {
    const light = vtkLight({
      position,
      focalPoint: [0, 0, 0],
      positional: false,
      intensity,
      color: WHITE,
    });
    light.setLightTypeToCameraLight();
    renderer.addLight(light);
  }
}

// The highlight that the shader of vtk.js computes for each light, at each pixel
const HIGHLIGHT_PATTERN = String.raw`float sf = sign\(df\)\*pow\([\s\S]*?specularPower\);`;

// The parts have no specular color: the highlights are computed, then multiplied by 0.
// With the five lights of the kit, they take most of the extra time of a frame rendered without a GPU.
// Leaving them out changes no pixel.
function skipHighlights(mapper: vtkMapper): void {
  mapper.setViewSpecificProperties({
    OpenGL: {
      ShaderReplacements: [
        {
          shaderType: "Fragment",
          originalValue: HIGHLIGHT_PATTERN,
          replaceFirst: false,
          replacementValue: "float sf = 0.0;",
          replaceAll: true,
        },
      ],
    },
  });
}

export { addLightKit, skipHighlights };
