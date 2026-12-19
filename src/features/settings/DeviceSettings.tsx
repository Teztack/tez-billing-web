"use client";

import { useState } from "react";
import type { Device } from "@/api/admin/devices.api";
import { DeleteIcon, Smartphone } from "@/assets/icons";
import { Badge, Button, Card, EmptyState, ErrorState, Spinner, Table, TableCell, TableRow, TextInput } from "@/components/ui";
import { useDevices, useRenameDevice, useRevokeDevice } from "@/hooks/use-devices";
import { ApiError } from "@/lib/api-client";

/*
  Settings → Devices: the phones that bill offline. Each has its own invoice series (the store prefix + its
  code), so it can bill without internet. A phone appears once someone signs in on the Tezretail app.
  Removing a lost or retired phone stops it syncing bills; its series stays reserved and it can be restored.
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

function RenameCell({ slug, device }: { slug: string; device: Device }) {
  const rename = useRenameDevice(slug);
  const [name, setName] = useState<string | null>(null);
  if (name === null) {
    return (
      <div className="flex items-center gap-2">
        <span>{device.name}</span>
        <Button variant="ghost" size="sm" onPress={() => setName(device.name)}>
          Rename
        </Button>
      </div>
    );
  }
  const isValid = name.trim().length > 0 && name.length <= NAME_MAX;
  return (
    <div className="flex items-end gap-2">
      <TextInput label="Device name" value={name} onChange={setName} />
      <Button
        size="sm"
        isDisabled={!isValid}
        isLoading={rename.isPending}
        onPress={() => rename.mutate({ id: device.id, name: name.trim() }, { onSuccess: () => setName(null) })}
      >
        Save
      </Button>
      <Button variant="ghost" size="sm" onPress={() => setName(null)}>
        Cancel
      </Button>
    </div>
  );
}

function RevokeCell({ slug, device }: { slug: string; device: Device }) {
  const revoke = useRevokeDevice(slug);
  const [isConfirming, setIsConfirming] = useState(false);
  if (device.isRevoked) {
    return (
      <Button variant="secondary" size="sm" isLoading={revoke.isPending} onPress={() => revoke.mutate({ id: device.id, isRevoked: false })}>
        Restore
      </Button>
    );
  }
  if (!isConfirming) {
    return (
      <Button variant="ghost" size="sm" icon={DeleteIcon} onPress={() => setIsConfirming(true)}>
        Remove
      </Button>
    );
  }
  return (
    <div role="alert" className="flex flex-col gap-2">
      <p className="text-xs text-danger">Bills it hasn’t synced yet will be refused.</p>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" onPress={() => setIsConfirming(false)}>
          Keep
        </Button>
        <Button
          variant="danger"
          size="sm"
          isLoading={revoke.isPending}
          onPress={() => revoke.mutate({ id: device.id, isRevoked: true }, { onSuccess: () => setIsConfirming(false) })}
        >
          Remove
        </Button>
      </div>
    </div>
  );
}

function DeviceRows({ slug, devices }: { slug: string; devices: Device[] }) {
  return (
    <Table caption="Billing devices" columns={COLUMNS} isBare>
      {devices.map((d) => (
        <TableRow key={d.id}>
          <TableCell className="font-semibold tabular-nums">{d.code}</TableCell>
          <TableCell>
            <RenameCell slug={slug} device={d} />
            {d.isRevoked ? <Badge tone="warning">Removed</Badge> : null}
          </TableCell>
          <TableCell className="tabular-nums">{nextInvoice(d)}</TableCell>
          <TableCell isMuted>{whenText(d.lastSeenAt)}</TableCell>
          <TableCell>
            <RevokeCell slug={slug} device={d} />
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
