"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  Building2,
  Users,
  UserPlus,
  FileText,
  Landmark,
  Map,
} from "lucide-react";

export type OfficerRow = {
  id: number;
  servicenumber: number;
  employeenumber: number;
  firstname: string;
  surname: string;
  rank: string | null;
  role: string;
  phone: string;
  gender: string;
  facilityId: number | null;
  facilityName: string | null;
  facilityType: string | null;
  imageUrl : string | null
};

export type FacilityFilterItem = {
  id: number;
  name: string;
  type: string;
};

function formatLabel(value: string | null) {
  if (!value) return "—";
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function OfficersDirectoryClient({
  officers = [],
  facilities = [],
  canRegister = false,
}: {
  officers?: OfficerRow[];
  facilities?: FacilityFilterItem[];
  canRegister?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [facilityFilter, setFacilityFilter] = useState("all");

  const hqCount = useMemo(
    () => officers.filter((o) => o.facilityType === "headquarters").length,
    [officers]
  );

  const regionCount = useMemo(
    () => officers.filter((o) => o.facilityType === "region").length,
    [officers]
  );

  const visibleFacilities = useMemo(() => {
    if (typeFilter === "all") return facilities;
    return facilities.filter((f) => f.type === typeFilter);
  }, [facilities, typeFilter]);

  const filteredOfficers = useMemo(() => {
    return officers.filter((o) => {
      const matchesType =
        typeFilter === "all" || o.facilityType === typeFilter;
      const matchesFacility =
        facilityFilter === "all" ||
        (facilityFilter === "unassigned"
          ? o.facilityId === null
          : String(o.facilityId) === facilityFilter);

      const q = search.toLowerCase().trim();
      const matchesSearch =
        !q ||
        o.firstname.toLowerCase().includes(q) ||
        o.surname.toLowerCase().includes(q) ||
        String(o.servicenumber).includes(q) ||
        String(o.employeenumber).includes(q) ||
        o.phone.includes(q);

      return matchesType && matchesFacility && matchesSearch;
    });
  }, [officers, typeFilter, facilityFilter, search]);

  return (
    <div className="space-y-6">
      <div className="stats stats-vertical sm:stats-horizontal shadow bg-base-100 w-full">
        <div className="stat">
          <div className="stat-figure text-primary">
            <Users className="w-7 h-7" />
          </div>
          <div className="stat-title">Total Personnel</div>
          <div className="stat-value text-primary">{officers.length}</div>
          <div className="stat-desc">Across {facilities.length} facilities</div>
        </div>

        <div className="stat">
          <div className="stat-figure text-secondary">
            <Landmark className="w-7 h-7" />
          </div>
          <div className="stat-title">Headquarters</div>
          <div className="stat-value text-secondary">{hqCount}</div>
          <div className="stat-desc">HQ command &amp; staff</div>
        </div>

        <div className="stat">
          <div className="stat-figure text-accent">
            <Map className="w-7 h-7" />
          </div>
          <div className="stat-title">Regional Offices</div>
          <div className="stat-value text-accent">{regionCount}</div>
          <div className="stat-desc">Provincial / regional commands</div>
        </div>
      </div>

      

      <div className="card bg-base-100 shadow-md">
        <div className="card-body">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="input input-bordered input-sm flex items-center gap-2">
                <Search className="w-4 h-4 opacity-60" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Name, Service #, Phone..."
                  className="grow"
                />
              </label>

              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setFacilityFilter("all");
                }}
                className="select select-bordered select-sm"
              >
                <option value="all">All Categories</option>
                <option value="headquarters">Headquarters</option>
                <option value="region">Region</option>
                <option value="maximum">Maximum</option>
                <option value="medium">Medium</option>
                <option value="open_air">Open Air</option>
                <option value="reformatory">Reformatory</option>
                <option value="college">College</option>
              </select>

              {facilities.length > 1 && (
                <select
                  value={facilityFilter}
                  onChange={(e) => setFacilityFilter(e.target.value)}
                  className="select select-bordered select-sm"
                >
                  <option value="all">All Facilities</option>
                  <option value="unassigned">Unassigned</option>
                  {visibleFacilities.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {canRegister && (
              <Link href="/register" className="btn btn-primary btn-sm gap-1.5">
                <UserPlus className="w-4 h-4" />
                Register Officer
              </Link>
            )}
          </div>

          <div className="overflow-x-auto">
            {filteredOfficers.length === 0 ? (
              <div className="py-10 text-center text-base-content/60">
                No officers match your current filters.
              </div>
            ) : (
              <table className="table table-zebra w-full">
                <thead>
                  <tr>
                    <th>Service / Emp #</th>
                    <th>Name</th>
                    <th>Rank</th>
                    <th>System Role</th>
                    <th>Facility</th>
                    <th>Phone</th>
                    <th className="text-right">Record</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOfficers.map((o) => (
                    <tr key={o.id}>
                      <td className="font-mono text-xs">
                        <div className="font-semibold">{o.servicenumber}</div>
                        <div className="opacity-60">Emp: {o.employeenumber}</div>
                      </td>
                             <td className="font-medium">
  <div className="flex items-center gap-2.5">
    <div className="avatar">
      <div className="w-8 h-8 rounded-full bg-base-300 overflow-hidden flex items-center justify-center text-xs font-bold">
        {o.imageUrl ? (
          <img
            src={o.imageUrl}
            alt={o.surname}
            className="w-full h-full object-cover"
          />
        ) : (
          <span>
            {o.firstname[0]}
            {o.surname[0]}
          </span>
        )}
      </div>
    </div>
    <span>
      {o.surname}, {o.firstname}
    </span>
  </div>
</td>



                      <td className="text-sm">{formatLabel(o.rank)}</td>
                      <td>
                        <span className="badge badge-outline badge-sm uppercase font-mono">
                          {o.role.replace("_", " ")}
                        </span>
                      </td>
                      <td className="text-sm">
                        <div className="flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 opacity-60" />
                          <span>{o.facilityName ?? "Unassigned"}</span>
                        </div>
                      </td>
                      <td className="text-xs font-mono">{o.phone || "—"}</td>
                      <td className="text-right">
                        <Link
                          href={`/officers/${o.id}`}
                          className="btn btn-xs btn-ghost gap-1"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
