import { cn } from "@/lib/utils";

const MARK_COUNT = 40;

const printWatermarkMovementsPrint = {
  // The repeat, rotation and per-page position are in styles/treasuryPrint.css.
  container: cn("treasury-print-watermark"),
  mark: cn("treasury-print-watermark-mark"),
};

interface PrintWatermarkProps {
  /** Who extracted the document and when (D-17), repeated over the whole sheet. */
  text: string;
}

/** The mark that ties a printed copy to the user and the day it was taken out. */
export function PrintWatermark({ text }: PrintWatermarkProps) {
  const marks = Array.from({ length: MARK_COUNT }, (_, position) => `${text}#${position}`);
  return (
    <div aria-hidden="true" className={printWatermarkMovementsPrint.container}>
      {marks.map((key) => (
        <span className={printWatermarkMovementsPrint.mark} key={key}>
          {text}
        </span>
      ))}
    </div>
  );
}
