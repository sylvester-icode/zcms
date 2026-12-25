"use client";

import { useState, useTransition } from "react";
import { Search, Plus, CheckCircle2, Clock } from "lucide-react";
import { createVisitor, approveVisitor } from "@/app/actions/visitors";
import type { VisitorBroughtItem } from "../../db/schema/gateLogs";

type VisitorRow = {
  id: number;
  nrc: string;
  firstname: string;
  lastname: string;
  relationship: string;
  address: string;
  contact: string;
  approved: boolean;
  itemsBrought: VisitorBroughtItem[];
  facilityDetails: { id: number; name: string } | null;
  inmateDetails: {
    id: number;
    firstName: string;
    lastName: string;
    inmateNumber: string;
  } | null;
  preparer: { name: string } | null;
};

type FacilityOption = { id: number; name: string };
type InmateOption = {
  id: number;
  firstName: string;
  lastName: string;
  inmateNumber: string;
  facilityId: number;
};

export default function VisitorsClient({
  visitors = [],
  facilities = [],
  inmates = [],
}: {
  visitors?: VisitorRow[];
  facilities?: FacilityOption[];
  inmates?: InmateOption[];
}) {
  const [activeTab, setActiveTab] = useState<"approving" | "approved">("approving");
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedFacility, setSelectedFacility] = useState<string>("");
  const [isPending, startTransition] = useTransition();

  const pendingVisitors = visitors.filter((v) => !v.approved);
  const approvedVisitors = visitors.filter((v) => v.approved);

  const filteredInmates = selectedFacility
    ? inmates.filter((i) => i.facilityId === Number(selectedFacility))
    : inmates;

  const displayedVisitors = (
    activeTab === "approving" ? pendingVisitors : approvedVisitors
  ).filter((v) => {
    const q = search.toLowerCase();
    return (
      v.firstname.toLowerCase().includes(q) ||
      v.lastname.toLowerCase().includes(q) ||
      v.nrc.toLowerCase().includes(q) ||
      v.inmateDetails?.firstName.toLowerCase().includes(q) ||
      v.inmateDetails?.lastName.toLowerCase().includes(q)
    );
  });

  const handleApprove = (id: number) => {
    startTransition(async () => {
      await approveVisitor(id);
    });
  };

  const handleCreate = (formData: FormData) => {
    startTransition(async () => {
      await createVisitor(formData);
      setIsModalOpen(false);
      setSelectedFacility("");
    });
  };

  return (
    <div className="p-4 space-y-4">
      <div className="navbar bg-base-100 rounded-box shadow px-4 flex-wrap gap-3">
        <div className="flex-1">
          <h1 className="text-xl font-bold">Visitors</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="btn btn-primary btn-sm gap-1"
          >
            <Plus className="w-4 h-4" /> Send
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("approving")}
            className={`btn btn-sm gap-2 ${
              activeTab === "approving" ? "btn-warning" : "btn-outline"
            }`}
          >
            <Clock className="w-4 h-4" /> Approving
            <span className="badge badge-error badge-sm text-white">
              {pendingVisitors.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("approved")}
            className={`btn btn-sm gap-2 ${
              activeTab === "approved" ? "btn-success" : "btn-outline"
            }`}
          >
            <CheckCircle2 className="w-4 h-4" /> Approved
            <span className="badge badge-success badge-sm text-white">
              {approvedVisitors.length}
            </span>
          </button>
        </div>
      </div>

      <div className="max-w-md">
        <label className="input input-bordered flex items-center gap-2 bg-base-100">
          <Search className="w-4 h-4 opacity-60" />
          <input
            type="text"
            placeholder="Search visitor, NRC, or inmate..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="grow"
          />
        </label>
      </div>

      <div className="overflow-x-auto bg-base-100 rounded-box shadow">
        <table className="table table-zebra">
          <thead>
            <tr>
              <th>Visitor</th>
              <th>NRC &amp; Contact</th>
              <th>Facility</th>
              <th>Inmate</th>
              <th>Items Brought</th>
              <th>Status / Action</th>
            </tr>
          </thead>
          <tbody>
            {displayedVisitors.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-8 opacity-60">
                  No visitors found.
                </td>
              </tr>
            ) : (
              displayedVisitors.map((v) => (
                <tr key={v.id}>
                  <td>
                    <div className="font-semibold">
                      {v.firstname} {v.lastname} ({v.relationship})
                    </div>
                    <div className="text-xs opacity-60">{v.address}</div>
                  </td>
                  <td>
                    <div>{v.nrc}</div>
                    <div className="text-xs opacity-70">{v.contact}</div>
                  </td>
                  <td>{v.facilityDetails?.name || "—"}</td>
                  <td>
                    {v.inmateDetails
                      ? `${v.inmateDetails.firstName} ${v.inmateDetails.lastName} (#${v.inmateDetails.inmateNumber})`
                      : "—"}
                  </td>
                  <td className="text-xs">
                    {v.itemsBrought?.length > 0
                      ? v.itemsBrought
                          .map((i) =>
                            [i.item1, i.item2, i.item3].filter(Boolean).join(", ")
                          )
                          .join("; ")
                      : "None"}
                  </td>
                  <td>
                    {v.approved ? (
                      <span className="badge badge-success text-white">Approved</span>
                    ) : (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleApprove(v.id)}
                        className="btn btn-xs btn-success text-white"
                      >
                        Approve
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <dialog className="modal modal-open">
          <div className="modal-box max-w-2xl">
            <h3 className="font-bold text-lg mb-4">Log New Visitor</h3>
            <form action={handleCreate} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="form-control">
                  <label className="label"><span className="label-text">Facility *</span></label>
                  <select
                    name="facility"
                    value={selectedFacility}
                    onChange={(e) => setSelectedFacility(e.target.value)}
                    required
                    className="select select-bordered w-full"
                  >
                    <option value="">Select Facility</option>
                    {facilities.map((f) => (
                      <option key={f.id} value={f.id}>{f.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-control">
                  <label className="label"><span className="label-text">Inmate *</span></label>
                  <select name="inmate" required className="select select-bordered w-full">
                    <option value="">Select Inmate</option>
                    {filteredInmates.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.firstName} {i.lastName} ({i.inmateNumber})
                      </option>
                    ))}
                  </select>
                </div>

                <input name="nrc" required placeholder="NRC *" className="input input-bordered w-full" />
                <input name="relationship" required placeholder="Relationship *" className="input input-bordered w-full" />
                <input name="firstname" required placeholder="First Name *" className="input input-bordered w-full" />
                <input name="lastname" required placeholder="Last Name *" className="input input-bordered w-full" />
                <input name="contact" required placeholder="Phone Contact *" className="input input-bordered w-full" />
                <input name="address" required placeholder="Physical Address *" className="input input-bordered w-full" />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2">
                <input name="item1" placeholder="Item 1" className="input input-bordered input-sm w-full" />
                <input name="item2" placeholder="Item 2" className="input input-bordered input-sm w-full" />
                <input name="item3" placeholder="Item 3" className="input input-bordered input-sm w-full" />
              </div>

              <div className="modal-action">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-ghost">
                  Cancel
                </button>
                <button type="submit" disabled={isPending} className="btn btn-primary">
                  {isPending ? "Saving..." : "Submit Visit"}
                </button>
              </div>
            </form>
          </div>
        </dialog>
      )}
    </div>
  );
}
