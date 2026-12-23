"use client";

import { useState } from "react";
import type { Device } from "@/api/admin/devices.api";
import { ArchiveRestore, DeleteIcon, Pencil, Smartphone } from "@/assets/icons";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Menu,
  Modal,
  Spinner,
  Table,
  TableCell,
  TableRow,
  TextInput,
  useToast,
} from "@/components/ui";
import { useDevices, useRenameDevice, useRevokeDevice } from "@/hooks/use-devices";
import { ApiError } from "@/lib/api-client";

/*
  Settings → Devices: the phones that bill offline. Each has its own invoice series (the store prefix + its
  code), so it can bill without internet. A phone appears once someone signs in on the Tezretail app.
  Removing a lost or retired phone stops it syncing bills (asked first); its series stays reserved and it can be
  restored. Rename opens a dialog; the row's actions are in its menu.
*/

const COLUMNS = [{ label: "Code" }, { label: "Name" }, { label: "Next invoice" }, { label: "Last synced" }, { label: "Actions", isLabelHidden: true }];
const NAME_MAX = 60;
/** GST invoice numbers are at most 16 characters; the slashes and the year take 7. */
const INVOICE_MAX = 16;
const FIXED_CHARS = 7;
const SEQUENCE_DIGITS = (prefix: string) => Math.max(0, INVOICE_MAX - FIXED_CHARS - prefix.length);

const whenText = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

/** The number this device will print next, e.g. KRMA/26-27/00042. */
export const nextInvoice = (d: Device) =>
  `${d.series.invoicePrefix}/${d.series.financialYear}/${String(d.series.nextSequence).padStart(SEQUENCE_DIGITS(d.series.invoicePrefix), "0")}`;

function RenameDialog({ slug, device, onClose }: { slug: string; device: Device; onClose: () => void }) {
  const rename = useRenameDevice(slug);
  const toast = useToast();
  const [name, setName] = useState(device.name);
  const isValid = name.trim().length > 0 && name.length <= NAME_MAX;
  return (
    <Modal
      isOpen
      onClose={onClose}
      title={`Rename phone ${device.code}`}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onPress={onClose}>
            Cancel
          </Button>
          <Button
            isDisabled={!isValid}
            isLoading={rename.isPending}
            onPress={() =>
              rename.mutate(
                { id: device.id, name: name.trim() },
                {
                  onSuccess: () => {
                    onClose();
                    toast("Phone renamed");
                  },
                },
              )
            }
          >
            Save
          </Button>
        </>
      }
    >
      <TextInput label="Device name" value={name} onChange={setName} />
    </Modal>
  );
}

function DeviceActions({ slug, device }: { slug: string; device: Device }) {
  const revoke = useRevokeDevice(slug);
  const toast = useToast();
  const [open, setOpen] = useState<"rename" | "remove" | null>(null);
  const restore = () => revoke.mutate({ id: device.id, isRevoked: false }, { onSuccess: () => toast("Phone restored") });
  return (
    <>
      <Menu
        label={`Actions for ${device.name}`}
        items={[
          { label: "Rename", icon: Pencil, onSelect: () => setOpen("rename") },
          device.isRevoked
            ? { label: "Restore", icon: ArchiveRestore, onSelect: restore }
            : { label: "Remove", icon: DeleteIcon, isDanger: true, onSelect: () => setOpen("remove") },
        ]}
      />
      {open === "rename" ? <RenameDialog slug={slug} device={device} onClose={() => setOpen(null)} /> : null}
      <ConfirmDialog
        isOpen={open === "remove"}
        onClose={() => setOpen(null)}
        title={`Remove ${device.name}?`}
        description="Bills it hasn’t synced yet will be refused. Its invoice series stays reserved, and you can restore it."
        confirmLabel="Remove"
        cancelLabel="Keep"
        isLoading={revoke.isPending}
        error={revoke.error?.message}
        onConfirm={() =>
          revoke.mutate(
            { id: device.id, isRevoked: true },
            {
              onSuccess: () => {
                setOpen(null);
                toast("Phone removed");
              },
            },
          )
        }
      />
    </>
  );
}

function DeviceRows({ slug, devices }: { slug: string; devices: Device[] }) {
  return (
    <Table caption="Billing devices" columns={COLUMNS} isBare>
      {devices.map((d) => (
        <TableRow key={d.id}>
          <TableCell className="font-semibold tabular-nums">{d.code}</TableCell>
          <TableCell>
            <span className="mr-2">{d.name}</span>
            {d.isRevoked ? <Badge tone="warning">Removed</Badge> : null}
          </TableCell>
          <TableCell className="tabular-nums">{nextInvoice(d)}</TableCell>
          <TableCell isMuted>{whenText(d.lastSeenAt)}</TableCell>
          <TableCell className="py-2 text-right">
            <DeviceActions slug={slug} device={d} />
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}

export function DeviceSettings({ slug }: { slug: string }) {
  const devices = useDevices(slug);
  const error = devices.error instanceof ApiError ? devices.error : null;
  return (
    <Card as="section" title="Devices" description="Phones that bill offline. Each numbers its bills in its own series, so they never clash.">
      {devices.isPending ? <Spinner label="Loading devices" /> : null}
      {error ? <ErrorState message={error.message} requestId={error.requestId} /> : null}
      {devices.data?.length === 0 ? (
        <EmptyState title="No phones yet" icon={Smartphone}>
          Sign in on the Tezretail Android app: the phone adds itself here, with its own invoice series.
        </EmptyState>
      ) : null}
      {devices.data && devices.data.length > 0 ? <DeviceRows slug={slug} devices={devices.data} /> : null}
    </Card>
  );
}
