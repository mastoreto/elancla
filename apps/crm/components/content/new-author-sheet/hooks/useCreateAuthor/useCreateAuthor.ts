"use client";

import type { EditablePersonContext } from "@ancla/contracts";
import { useState } from "react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api/apiClient";
import { describeApiFailure } from "@/lib/api/describeApiFailure";

const FALLBACK_MESSAGE = "No se pudo crear el autor.";

interface NewAuthor {
  name: string;
  title: string;
}

interface UseCreateAuthor {
  busy: boolean;
  /** Creates a person with the given author role; `null` when it failed (already reported). */
  create: (author: NewAuthor) => Promise<{ id: string; name: string } | null>;
}

export function useCreateAuthor(
  defaultLocale: string,
  context: EditablePersonContext,
): UseCreateAuthor {
  const [busy, setBusy] = useState(false);

  async function create({ name, title }: NewAuthor) {
    setBusy(true);
    try {
      const response = await apiClient.content.people.$post({
        json: {
          name,
          photoId: null,
          userId: null,
          translations: {},
          roles: [
            {
              context,
              visible: true,
              order: 0,
              translations: { [defaultLocale]: { title, stats: [] } },
            },
          ],
        },
      });
      if (!response.ok) {
        toast.error(describeApiFailure(response.status, FALLBACK_MESSAGE));
        return null;
      }
      const person = await response.json();
      toast.success("Autor creado");
      return { id: person.id, name: person.name };
    } catch {
      toast.error(FALLBACK_MESSAGE);
      return null;
    } finally {
      setBusy(false);
    }
  }

  return { busy, create };
}
