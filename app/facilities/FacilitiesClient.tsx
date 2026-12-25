"use client";

import { useState, useTransition } from "react";
import { Building2, Plus, Search, Trash2, Users } from "lucide-react";
import { createFacility, deleteFacility } from "../actions/facilities";
import { useNotification } from "../components/NotificationContext";
import type { facilities } from "../../db/schema";

type FacilityRow = typeof facilities.$inferSelect;

export default function FacilitiesClient({
  facilities = [],
}: {
  facilities?: FacilityRow[];
}) {
  const { showNotification } = useNotification();
  const [filterType, setFilterType] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const facilityTypes = Array.from(
    new Set(facilities.map((f) => f.type).filter(Boolean))
  ) as string[];

  const displayedFacilities = facilities.filter((f) => {
    const matchesType = filterType === "all" || f.type === filterType;
    const matchesSearch = f.name.toLowerCase().includes(search.toLowerCase());
    return matchesType && matchesSearch;
  });

  const handleCreate = (formData: FormData) => {
    startTransition(async () => {
      try {
        await createFacility(formData);
        setIsModalOpen(false);
        showNotification("Facility added successfully", "success");
      } catch {
        showNotification("Failed to add facility", "error");
      }
    });
  };

  const handleDelete = (id: number) => {
    startTransition(async () => {
      try {
        await deleteFacility(id);
        showNotification("Facility deleted", "success");
      } catch {
        showNotification(
          "Cannot delete facility with assigned officers or inmates",
          "error"
        );
      }
    });
  };

  return (
    <div className="p-4 max-w-6xl mx-auto space-y-4">
      <div className="navbar bg-base-100 rounded-box shadow px-4 flex-wrap gap-3">
        <div className="flex-1 flex items-center gap-2">
          <Building2 className="w-6 h-6 text-primary" />
          <h1 className="text-xl font-bold">Facilities</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="btn btn-primary btn-sm gap-1"
          >
            <Plus className="w-4 h-4" /> Add Facility
          </button>

          <button
            type="button"
            onClick={() => setFilterType("all")}
            className={`btn btn-sm ${
              filterType === "all" ? "btn-neutral" : "btn-outline"
            }`}
          >
            All ({facilities.length})
          </button>

          {facilityTypes.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setFilterType(type)}
              className={`btn btn-sm capitalize ${
                filterType === type ? "btn-secondary" : "btn-outline"
              }`}
            >
              {type.replace(/_/g, " ")}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-md">
        <label className="input input-bordered flex items-center gap-2 bg-base-100">
          <Search className="w-4 h-4 opacity-60" />
          <input
            type="text"
            placeholder="Search facility name..."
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
              <th>ID</th>
              <th>Facility Name</th>
              <th>Type</th>
              <th>Officers</th>
              <th>Employees</th>
              <th>Capacity</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {displayedFacilities.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-8 opacity-60">
                  No facilities found. Click &quot;Add Facility&quot; to create one.
                </td>
              </tr>
            ) : (
              displayedFacilities.map((f) => (
                <tr key={f.id}>
                  <td className="font-mono text-xs">{f.id}</td>
                  <td className="font-semibold">{f.name}</td>
                  <td>
                    <span className="badge badge-sm uppercase badge-ghost">
                      {f.type ? f.type.replace(/_/g, " ") : "—"}
                    </span>
                  </td>
                  <td>
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 opacity-60" />
                      {f.numberofOfficers}
                    </span>
                  </td>
                  <td>{f.numberofEmployees}</td>
                  <td>{f.capacity ?? "—"}</td>
                  <td className="text-right">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleDelete(f.id)}
                      aria-label="Delete facility"
                      className="btn btn-ghost btn-xs text-error"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <dialog className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg mb-4">Add New Facility</h3>
            <form action={handleCreate} className="space-y-4">
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Facility Name *</span>
                </label>
                <input
                  name="name"
                  required
                  placeholder="e.g. Lusaka Central Correctional Facility"
                  className="input input-bordered w-full"
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text">Facility Type</span>
                </label>
                <select name="type" className="select select-bordered w-full">
                  <option value="region">Region</option>
                  <option value="headquarters">Headquarters</option>
                  <option value="maximum">Maximum</option>
                  <option value="medium">Medium</option>
                  <option value="minimum">Minimum</option>
                  <option value="open">Open</option>
                  <option value="remand">Remand</option>
                  <option value="female">Female</option>
                  <option value="juvenile">Juvenile</option>
                  <option value="college">College</option>
                </select>
              </div>

           

              <div className="modal-action">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn btn-ghost"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="btn btn-primary"
                >
                  {isPending ? "Saving..." : "Save Facility"}
                </button>
              </div>
            </form>
          </div>
        </dialog>
      )}
    </div>
  );
}
