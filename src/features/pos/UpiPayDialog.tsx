"use client";

import { PrintIcon } from "@/assets/icons";
import { Button, Modal, QrCode } from "@/components/ui";
import { formatInr } from "@/lib/retail";
import { upiPayLink } from "@/lib/upi";

/*
  UPI at the counter: a QR with the bill amount for the customer to scan with any UPI app. Once their app shows the
  payment done, one click saves the bill as paid by UPI and prints it. (Payment isn't confirmed automatically: that
  needs a payment gateway.)
*/

interface UpiPayDialogProps {
  isOpen: boolean;
  onClose: () => void;
  upiId: string;
  storeName: string;
  amountMinor: number;
  isSaving: boolean;
  onPaid: () => void;
}

export function UpiPayDialog({ isOpen, onClose, upiId, storeName, amountMinor, isSaving, onPaid }: UpiPayDialogProps) {
  const link = upiPayLink({ upiId, payeeName: storeName, amountMinor, note: `Bill at ${storeName}` });
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Pay ${formatInr(amountMinor)} by UPI`}
      description="The customer scans this with GPay, PhonePe, Paytm or any UPI app."
      size="sm"
      footer={
        <>
          <Button variant="secondary" onPress={onClose}>
            Cancel
          </Button>
          <Button icon={PrintIcon} isLoading={isSaving} onPress={onPaid}>
            {isSaving ? "Saving…" : "Paid: save & print"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center gap-3">
        <QrCode value={link} label={`UPI QR to pay ${formatInr(amountMinor)} to ${storeName}`} size={224} className="rounded-control border border-line" />
        <p className="text-sm text-muted">
          To <span className="font-medium text-fg">{upiId}</span>
        </p>
      </div>
    </Modal>
  );
}
