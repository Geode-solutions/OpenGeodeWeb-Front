const SHARED_GEODE_ID = "01a08187-2c4c-7e64-85c5-52c3439f0626";
const OTHER_GEODE_ID = "01a0fbc4-ec02-7265-baeb-c2c0fa77b3bd";
const DATA_ID_LENGTH = 32;
const FIRST_ID = "a".repeat(DATA_ID_LENGTH);
const SECOND_ID = "b".repeat(DATA_ID_LENGTH);
const THIRD_ID = "c".repeat(DATA_ID_LENGTH);

interface TestItem {
  id: string;
  title: string;
  geode_id?: string;
  children?: TestItem[];
}

// A BRep group holding two data sharing a geode_id and a third one
function buildItems(): TestItem[] {
  return [
    {
      id: "BRep",
      title: "BRep",
      children: [
        { id: FIRST_ID, title: "cube", geode_id: SHARED_GEODE_ID },
        { id: SECOND_ID, title: "cube copy", geode_id: SHARED_GEODE_ID },
        { id: THIRD_ID, title: "other", geode_id: OTHER_GEODE_ID },
      ],
    },
  ];
}

function firstGroupChildIds(
  groups: readonly { children?: readonly { id: unknown }[] }[],
): string[] {
  return (groups[0]?.children ?? []).map((child) => String(child.id));
}

export {
  FIRST_ID,
  OTHER_GEODE_ID,
  SECOND_ID,
  SHARED_GEODE_ID,
  THIRD_ID,
  buildItems,
  firstGroupChildIds,
};
export type { TestItem };
