// Third party imports
import * as components from "vuetify/components";
import { mount } from "@vue/test-utils";

// Local imports
import { type setupActivePinia, vuetify } from "@ogw_tests/utils";
import FeedBackSnackers from "@ogw_front/components/FeedBack/Snackers.vue";

function mountSnackers(pinia: ReturnType<typeof setupActivePinia>): ReturnType<typeof mount> {
  return mount(
    {
      template: "<v-layout><FeedBackSnackers/></v-layout>",
    },
    {
      props: {},
      global: {
        components: {
          FeedBackSnackers,
        },
        plugins: [vuetify, pinia],
      },
    },
  );
}

// The snackbar is teleported out of the wrapper: buttons are found as components
function findButton(
  wrapper: ReturnType<typeof mount>,
  testId: string,
): ReturnType<typeof wrapper.findComponent> | undefined {
  return wrapper
    .findAllComponents(components.VBtn)
    .find((button) => button.attributes("data-testid") === testId);
}

export { findButton, mountSnackers };
