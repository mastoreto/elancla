import {
  TREASURY_NAME_MAX_LENGTH,
  type TreasuryCategoryDto,
  type TreasuryCategoryTypeValue,
} from "@ancla/contracts";
import { BoardInput, BoardSelect } from "@/components/dashboard/board/board-form";
import { NEW_CATEGORY_OPTION, NONE_OPTION } from "../../../../utils/createMovementForm";

interface CategoryFieldProps {
  id: string;
  type: TreasuryCategoryTypeValue;
  categories: readonly TreasuryCategoryDto[];
  /** A category id, `NEW_CATEGORY_OPTION` or `NONE_OPTION`. */
  value: string;
  newName: string;
  /** Whether the role may create categories: the "Nuevo rubro…" option needs it. */
  canCreate: boolean;
  error?: string;
  newNameError?: string;
  onValueChange: (value: string) => void;
  onNewNameChange: (name: string) => void;
}

/** The category (rubro) select; a new one is typed below and created when the movement is saved. */
export function CategoryField({
  id,
  type,
  categories,
  value,
  newName,
  canCreate,
  error,
  newNameError,
  onValueChange,
  onNewNameChange,
}: CategoryFieldProps) {
  const options = [
    ...categories
      .filter((category) => category.type === type && category.archivedAt === null)
      .map((category) => ({ value: category.id, label: category.name })),
    ...(canCreate ? [{ value: NEW_CATEGORY_OPTION, label: "Nuevo rubro…" }] : []),
  ];

  return (
    <>
      <BoardSelect
        error={error}
        id={id}
        label="Rubro"
        onValueChange={onValueChange}
        options={options}
        placeholder="Elige un rubro"
        value={value === NONE_OPTION ? "" : value}
      />
      {value === NEW_CATEGORY_OPTION ? (
        <BoardInput
          error={newNameError}
          hint="Queda en la lista para los próximos movimientos."
          id={`${id}-new`}
          label="Nombre del rubro"
          maxLength={TREASURY_NAME_MAX_LENGTH}
          onChange={(event) => onNewNameChange(event.target.value)}
          value={newName}
        />
      ) : null}
    </>
  );
}
