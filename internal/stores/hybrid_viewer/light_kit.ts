import type { RGBColor, Vector3 } from "@kitware/vtk.js/types";
import { newInstance as vtkLight } from "@kitware/vtk.js/Rendering/Core/Light";
import type { vtkRenderer } from "./vtk_types";

// A light of the kit: its position in camera light coordinates (the camera at (0, 0, 1) looking at the origin, which
// The light looks at too), its intensity and its color
interface KitLight {
  position: Vector3;
  intensity: number;
  color: RGBColor;
}

// The lights of VTK 9.6.2's default vtkLightKit, which the viewer adds to its renderers: the light view, replaced by
// The viewer's image once the camera stops, is lit alike. They mirror the C++ kit of the viewer: change them together
// oxlint-disable no-magic-numbers -- the values of VTK's kit, as the viewer dumps them
const WHITE: RGBColor = [0.9998, 0.9998, 0.9998];
const HEAD_LIGHT: KitLight = {
  position: [0, 0, 1],
  intensity: 0.25,
  color: WHITE,
};
const KEY_LIGHT: KitLight = {
  position: [0.1116, 0.766, 0.633],
  intensity: 0.75,
  color: [1, 0.9723, 0.9022],
};
const FILL_LIGHT: KitLight = {
  position: [-0.0449, -0.9659, 0.2549],
  intensity: 0.25,
  color: [0.9082, 0.9331, 1],
};
const RIGHT_BACK_LIGHT: KitLight = {
  position: [0.9397, 0, -0.342],
  intensity: 0.2143,
  color: WHITE,
};
const LEFT_BACK_LIGHT: KitLight = {
  position: [-0.9397, 0, -0.342],
  intensity: 0.2143,
  color: WHITE,
};
// oxlint-enable no-magic-numbers
const KIT_LIGHTS = [HEAD_LIGHT, KEY_LIGHT, FILL_LIGHT, RIGHT_BACK_LIGHT, LEFT_BACK_LIGHT];

// The light view is lit by the kit only: vtk.js creates no headlight of its own while the renderer has a light on.
// The head light is a camera light too, at the camera: vtk.js turns a head light to the camera's world direction,
// Which its shader takes as a view direction, so it would light from elsewhere once the camera turns
function addLightKit(renderer: vtkRenderer): void {
  renderer.removeAllLights();
  for (const { position, intensity, color } of KIT_LIGHTS) {
    const light = vtkLight({
      position,
      focalPoint: [0, 0, 0],
      positional: false,
      intensity,
      color,
    });
    light.setLightTypeToCameraLight();
    renderer.addLight(light);
  }
}

export { addLightKit };
