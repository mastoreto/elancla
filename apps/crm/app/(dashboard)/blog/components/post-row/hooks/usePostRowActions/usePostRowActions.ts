"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { describeEditorialFailure } from "@/components/editorial/editorial-status-bar";
import { apiClient } from "@/lib/api/apiClient";

const BLOG_POST_TYPE = "blog-post";

interface PostRowActions {
  busy: boolean;
  pause: () => void;
  resume: () => void;
  remove: () => void;
}

/** Pause, resume and delete from the list; each refreshes the list on success. */
export function usePostRowActions(postId: string): PostRowActions {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const param = { type: BLOG_POST_TYPE, entityId: postId } as const;
  const entity = apiClient.editorial[":type"][":entityId"];

  async function run(request: () => Promise<Response>, success: string): Promise<void> {
    setBusy(true);
    try {
      const response = await request();
      if (!response.ok) {
        toast.error(await describeEditorialFailure(response));
        return;
      }
      toast.success(success);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return {
    busy,
    pause: () => void run(() => entity.pause.$post({ param }), "Artículo pausado"),
    // Resuming has no route of its own: publishing with nothing in progress resumes.
    resume: () => void run(() => entity.publish.$post({ param }), "Artículo reanudado"),
    remove: () =>
      void run(
        () => apiClient.content.posts[":id"].$delete({ param: { id: postId } }),
        "Artículo eliminado",
      ),
  };
}
