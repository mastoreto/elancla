"use client";

import type { NewsletterSubscriberDto } from "@ancla/contracts";
import { Trash2 } from "lucide-react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardConfirmDialog } from "@/components/dashboard/board/board-confirm-dialog";
import { BoardTableRow } from "@/components/dashboard/board/board-table";
import { rowIconButtonClass } from "@/components/dashboard/board/row-icon-button";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { cn } from "@/lib/utils";
import { useSubscriberAction } from "../../hooks/useSubscriberAction";
import { formatIsoDay } from "../../utils/formatIsoDay";
import { subscriberStatusLabel, subscriberStatusTone } from "../../utils/subscriberStatus";

/** Shared by the table head and every row so the columns stay aligned. */
export const SUBSCRIBERS_TABLE_COLUMNS = "minmax(0,2.6fr) 60px 130px 190px";
export const SUBSCRIBERS_TABLE_HEADERS = [
  "Correo · Consentimiento",
  "Idioma",
  "Estado",
  "Acciones",
];

const subscriberRowNewsletterPage = {
  main: cn("flex min-w-0 basis-full flex-col gap-0.5 sm:basis-auto"),
  email: cn("truncate text-[15px] font-bold"),
  name: cn("font-normal text-[var(--tinta-suave)]"),
  meta: cn("truncate text-[12.5px] text-[var(--tinta-apagada)]"),
  locale: cn("text-[12px] font-bold text-[var(--tinta-apagada)] uppercase"),
  actions: cn("flex items-center gap-2 sm:justify-end"),
  icon: cn("size-4"),
};

interface SubscriberRowProps {
  subscriber: NewsletterSubscriberDto;
  canUnsubscribe: boolean;
  canDelete: boolean;
}

function describeConsent(subscriber: NewsletterSubscriberDto): string {
  return [
    `Consintió el ${formatIsoDay(subscriber.consentAt)}`,
    subscriber.confirmedAt ? `confirmó el ${formatIsoDay(subscriber.confirmedAt)}` : null,
    subscriber.unsubscribedAt ? `baja el ${formatIsoDay(subscriber.unsubscribedAt)}` : null,
    `${subscriber.consentSource} · v${subscriber.consentVersion}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** One subscriber: email, language, state, the consent record and the actions the role may take. */
export function SubscriberRow({ subscriber, canUnsubscribe, canDelete }: SubscriberRowProps) {
  const { busy, unsubscribe, erase } = useSubscriberAction();
  const isUnsubscribed = subscriber.status === "UNSUBSCRIBED";
  const showUnsubscribe = canUnsubscribe && !isUnsubscribed;

  return (
    <BoardTableRow columns={SUBSCRIBERS_TABLE_COLUMNS} data-testid="subscriber-row">
      <div className={subscriberRowNewsletterPage.main}>
        <span className={subscriberRowNewsletterPage.email}>
          {subscriber.email}
          {subscriber.name ? (
            <span className={subscriberRowNewsletterPage.name}> · {subscriber.name}</span>
          ) : null}
        </span>
        <span className={subscriberRowNewsletterPage.meta}>{describeConsent(subscriber)}</span>
      </div>
      <span className={subscriberRowNewsletterPage.locale}>{subscriber.locale}</span>
      <span>
        <StatusPill tone={subscriberStatusTone(subscriber.status)}>
          {subscriberStatusLabel(subscriber.status)}
        </StatusPill>
      </span>
      <div className={subscriberRowNewsletterPage.actions}>
        {showUnsubscribe ? (
          <BoardButton
            data-testid="subscriber-unsubscribe"
            disabled={busy}
            onClick={() => unsubscribe(subscriber.id)}
            size="sm"
            variant="outline"
          >
            Dar de baja
          </BoardButton>
        ) : null}
        {canDelete ? (
          <BoardConfirmDialog
            alternative={
              showUnsubscribe
                ? { label: "Solo dar de baja", onSelect: () => unsubscribe(subscriber.id) }
                : undefined
            }
            description={`Se borrará el registro de ${subscriber.email} y sus entregas. No se puede deshacer.`}
            notice="Es una supresión definitiva (Ley 18.331): el correo deja de figurar en la lista y no se puede recuperar. Si solo quieres dejar de escribirle, usa Dar de baja."
            onConfirm={() => erase(subscriber.id)}
            title="¿Eliminar a este suscriptor?"
            trigger={
              <button
                aria-label={`Eliminar a ${subscriber.email}`}
                className={rowIconButtonClass}
                data-testid="subscriber-delete"
                disabled={busy}
                type="button"
              >
                <Trash2 aria-hidden="true" className={subscriberRowNewsletterPage.icon} />
              </button>
            }
          />
        ) : null}
      </div>
    </BoardTableRow>
  );
}
