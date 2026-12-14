// Local imports
import { type Microservice, useInfraStore } from "@ogw_front/stores/infra";
import { Status } from "@ogw_front/utils/status";

// Registers a back microservice that is not connected yet
function registerFakeMicroservice(): Microservice {
  const infraStore = useInfraStore();
  infraStore.register_microservice({
    $id: "back",
    status: Status.NOT_CONNECTED,
    connect: async () => {
      await Promise.resolve();
    },
  });
  const [microservice] = infraStore.microservices;
  if (microservice === undefined) {
    throw new Error("The fake microservice was not registered");
  }
  return microservice;
}

export { registerFakeMicroservice };
