"use client";

/**
 * Postcode district → area list (CH-43 follow-up, 30 Nov 2026). The assessment
 * shows "<district>-OTHER" for any district not listed here; adding it here
 * fixes every assessment holding that district at once. Modelled on
 * close-reason-table.tsx.
 */

import * as React from "react";
import { useTransition } from "react";
import { Plus, Pencil, X, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { upsertPostcodeAreaAction } from "@/app/(admin)/settings/actions";
import type { PostcodeAreaSettingsRow } from "@/lib/db/queries/reference-tables";

/** One row in edit mode — editing an existing district (row given) or adding one. */
function EditRow({
  row,
  onDone,
}: {
  row?: PostcodeAreaSettingsRow;
  onDone: () => void;
}) {
  const [district, setDistrict] = React.useState(row?.district ?? "");
  const [area, setArea] = React.useState(row?.area ?? "");
  const [error, setError] = React.useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    setError(null);
    const fd = new FormData();
    if (row) fd.set("id", row.id);
    fd.set("district", district);
    fd.set("area", area);
    startTransition(async () => {
      const result = await upsertPostcodeAreaAction(fd);
      if (result.success) onDone();
      else setError(result.error);
    });
  }

  return (
    <TableRow className={row ? "bg-amber-50/40" : "bg-blue-50/40"}>
      <TableCell>
        <Input
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          className="h-8 w-28 text-sm uppercase"
          placeholder="e.g. RH1"
          aria-label="Postcode district"
          autoFocus={!row}
        />
      </TableCell>
      <TableCell>
        <Input
          value={area}
          onChange={(e) => setArea(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSave()}
          className="h-8 text-sm uppercase"
          placeholder="e.g. REDHILL"
          aria-label="Area name"
        />
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            onClick={handleSave}
            disabled={isPending}
            className="h-7 gap-1 text-xs bg-primary-800 hover:bg-primary-700"
          >
            {isPending ? (
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="h-3 w-3" aria-hidden="true" />
            )}
            {row ? "Save" : "Add"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onDone}
            disabled={isPending}
            className="h-7 gap-1 text-xs"
          >
            <X className="h-3 w-3" aria-hidden="true" />
            Cancel
          </Button>
        </div>
        {error && (
          <p className="mt-0.5 text-xs text-red-600" role="alert">
            {error}
          </p>
        )}
      </TableCell>
    </TableRow>
  );
}

function ViewRow({ row }: { row: PostcodeAreaSettingsRow }) {
  const [editing, setEditing] = React.useState(false);
  if (editing) return <EditRow row={row} onDone={() => setEditing(false)} />;
  return (
    <TableRow>
      <TableCell className="font-mono text-sm text-slate-700">{row.district}</TableCell>
      <TableCell className="text-sm text-slate-700">{row.area}</TableCell>
      <TableCell>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setEditing(true)}
          className="h-7 gap-1 text-xs"
        >
          <Pencil className="h-3 w-3" aria-hidden="true" />
          Edit
        </Button>
      </TableCell>
    </TableRow>
  );
}

export function PostcodeAreaTable({ areas }: { areas: PostcodeAreaSettingsRow[] }) {
  const [showAdd, setShowAdd] = React.useState(false);
  const [filter, setFilter] = React.useState("");

  const q = filter.trim().toUpperCase();
  const filtered = q
    ? areas.filter((a) => a.district.startsWith(q) || a.area.includes(q))
    : areas;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <Input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="h-8 max-w-xs text-sm"
          placeholder="Search district or area"
          aria-label="Search postcode areas"
        />
        <Button
          size="sm"
          variant="outline"
          onClick={() => setShowAdd(true)}
          disabled={showAdd}
          className="h-8 gap-1.5 text-xs"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Postcode Area
        </Button>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead className="w-36 text-xs">District</TableHead>
              <TableHead className="text-xs">Area name</TableHead>
              <TableHead className="w-44 text-xs">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {showAdd && <EditRow onDone={() => setShowAdd(false)} />}
            {filtered.map((a) => (
              <ViewRow key={a.id} row={a} />
            ))}
            {filtered.length === 0 && !showAdd && (
              <TableRow>
                <TableCell colSpan={3} className="py-8 text-center text-sm text-slate-400">
                  No postcode areas match &ldquo;{filter}&rdquo;.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <p className="text-xs text-slate-400">{areas.length} districts listed</p>
    </div>
  );
}
