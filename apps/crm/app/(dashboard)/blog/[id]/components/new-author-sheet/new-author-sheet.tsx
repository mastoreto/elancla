"use client";

import { PERSON_NAME_MAX_LENGTH, PERSON_TITLE_MAX_LENGTH } from "@ancla/contracts";
import { Plus } from "lucide-react";
import { type FormEvent, useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardInput } from "@/components/dashboard/board/board-form";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useCreateAuthor } from "../../hooks/useCreateAuthor";

const newAuthorSheetBlogPage = {
  trigger: cn("self-start"),
  icon: cn("size-4"),
  content: cn("w-full overflow-y-auto sm:max-w-md"),
  form: cn("flex flex-col gap-4 px-4 pb-4"),
};

interface NewAuthorSheetProps {
  defaultLocale: string;
  onCreated: (author: { id: string; name: string }) => void;
}

/** Adds a blog author without leaving the post. */
export function NewAuthorSheet({ defaultLocale, onCreated }: NewAuthorSheetProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const { busy, create } = useCreateAuthor(defaultLocale);
  const complete = name.trim() !== "" && title.trim() !== "";

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    const author = await create({ name: name.trim(), title: title.trim() });
    if (!author) return;
    onCreated(author);
    setName("");
    setTitle("");
    setOpen(false);
  }

  return (
    <Sheet onOpenChange={setOpen} open={open}>
      <SheetTrigger asChild={true}>
        <BoardButton className={newAuthorSheetBlogPage.trigger} size="sm" variant="soft">
          <Plus aria-hidden="true" className={newAuthorSheetBlogPage.icon} />
          Nuevo autor
        </BoardButton>
      </SheetTrigger>
      <SheetContent className={newAuthorSheetBlogPage.content}>
        <SheetHeader>
          <SheetTitle>Nuevo autor</SheetTitle>
          <SheetDescription>
            La foto y la biografía se completan después en Sitio web → Personas.
          </SheetDescription>
        </SheetHeader>
        <form className={newAuthorSheetBlogPage.form} onSubmit={(event) => void submit(event)}>
          <BoardInput
            id="new-author-name"
            label="Nombre"
            maxLength={PERSON_NAME_MAX_LENGTH}
            onChange={(event) => setName(event.target.value)}
            required={true}
            value={name}
          />
          <BoardInput
            hint="Por ejemplo: Pastora, Maestro invitado."
            id="new-author-title"
            label="Cargo"
            maxLength={PERSON_TITLE_MAX_LENGTH}
            onChange={(event) => setTitle(event.target.value)}
            required={true}
            value={title}
          />
          <BoardButton disabled={busy || !complete} type="submit" variant="primary">
            {busy ? "Creando…" : "Crear autor"}
          </BoardButton>
        </form>
      </SheetContent>
    </Sheet>
  );
}
