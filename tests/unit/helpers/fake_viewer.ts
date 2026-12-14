// Local imports
import type { RpcClient } from "@ogw_shared/utils/call_raw.js";

interface FakeViewer {
  $id: string;
  base_url: string;
  request_counter: number;
  client: RpcClient;
  start_request: () => void;
  stop_request: () => void;
}

// A viewer microservice whose client answers every call with `call`
function fakeViewer(call: () => Promise<unknown>): FakeViewer {
  const client: RpcClient = { call, getConnection: () => ({ getSession: () => ({ call }) }) };
  return {
    $id: "viewer",
    base_url: "",
    request_counter: 0,
    client,
    start_request(): void {
      this.request_counter += 1;
    },
    stop_request(): void {
      this.request_counter -= 1;
    },
  };
}

export { fakeViewer };
