"use client";

import {
  BoardFormCard,
  BoardFormSection,
  BoardFormSections,
} from "@/components/dashboard/board/board-form";
import type { PostCoverValues } from "../../types";
import { PostCoverField } from "../post-cover-field";

interface PostCoverCardProps {
  cover: PostCoverValues;
  error: string | undefined;
  disabled: boolean;
  onChange: (patch: Partial<PostCoverValues>) => void;
}

export function PostCoverCard({ cover, error, disabled, onChange }: PostCoverCardProps) {
  return (
    <BoardFormCard subtitle="La foto o el diseño que encabeza el artículo." title="Portada">
      <BoardFormSections>
        <BoardFormSection>
          <PostCoverField cover={cover} disabled={disabled} error={error} onChange={onChange} />
        </BoardFormSection>
      </BoardFormSections>
    </BoardFormCard>
  );
}
