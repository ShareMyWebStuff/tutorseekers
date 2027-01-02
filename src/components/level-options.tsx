import {
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
} from "@/components/ui/select";
import { levelKey, type LevelGroup } from "@/lib/subjects";

/** Every level in a dropdown, under the name of its group. */
export function LevelOptions({
  groups,
  hasAll,
}: {
  groups: LevelGroup[];
  /** Whether "All levels" comes first. */
  hasAll: boolean;
}) {
  return (
    <>
      {hasAll ? (
        <>
          <SelectItem value="all">All levels</SelectItem>
          <SelectSeparator />
        </>
      ) : null}
      {groups.map((group, index) => (
        <SelectGroup key={group.code}>
          {index > 0 ? <SelectSeparator /> : null}
          <SelectLabel>{group.name}</SelectLabel>
          {group.levels.map(({ position, name }) => (
            <SelectItem key={position} value={levelKey(group.code, position)}>
              {name}
            </SelectItem>
          ))}
        </SelectGroup>
      ))}
    </>
  );
}

/** The names by value, for showing the chosen one. */
export const levelNamesOf = (groups: LevelGroup[]) =>
  new Map(
    groups.flatMap(({ code, levels }) =>
      levels.map(({ position, name }) => [levelKey(code, position), name]),
    ),
  );
