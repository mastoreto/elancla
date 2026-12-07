import type { InboxItemDto } from "@ancla/contracts";

export const CONTENT_TYPE_LABELS: Record<InboxItemDto["contentType"], string> = {
  "blog-post": "Entrada del blog",
  ministry: "Perfil de ministerio",
  "simple-page": "Página del sitio",
  event: "Evento del calendario",
  sermon: "Sermón",
  "podcast-episode": "Episodio de podcast",
  announcement: "Aviso del sitio",
  "challenge-devotional": "Devocional del desafío",
};
