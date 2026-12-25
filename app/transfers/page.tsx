import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getTransferActor,
  getInmateTransfers,
  getOfficerTransfers,
  getTransferFormOptions,
} from "@/app/actions/transfers";
import { InmateTransfersTab } from "./InmateTransfersTab";
import { OfficerTransfersTab } from "./OfficerTransfersTab";



export default async function TransfersPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const actor = await getTransferActor();
  if (!actor) redirect("/");

  const { tab } = await searchParams;
  const activeTab =
    tab === "officers" && actor.canManageOfficers
      ? "officers"
      : tab === "inmates" && actor.canManageInmates
      ? "inmates"
      : actor.canManageInmates
      ? "inmates"
      : "officers";

  const [inmateList, officerList, options] = await Promise.all([
    actor.canManageInmates ? getInmateTransfers() : Promise.resolve([]),
    actor.canManageOfficers ? getOfficerTransfers() : Promise.resolve([]),
    getTransferFormOptions(),
  ]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Transfers & Deployments</h1>
          <p className="text-sm text-base-content/70">
            {actor.isHeadquarters
              ? "Headquarters Transfer Control (All Facilities)"
              : `Station: ${actor.facilityName ?? "Unassigned"}`}
          </p>
        </div>

        <div role="tablist" className="tabs tabs-boxed">
          {actor.canManageInmates && (
            <Link
              href="/transfers?tab=inmates"
              role="tab"
              className={`tab ${activeTab === "inmates" ? "tab-active" : ""}`}
            >
              Inmates ({inmateList.length})
            </Link>
          )}
          {actor.canManageOfficers && (
            <Link
              href="/transfers?tab=officers"
              role="tab"
              className={`tab ${activeTab === "officers" ? "tab-active" : ""}`}
            >
              Officers ({officerList.length})
            </Link>
          )}
        </div>
      </div>

      {activeTab === "inmates" && actor.canManageInmates && (
        <InmateTransfersTab
          transfers={inmateList}
          inmates={options.inmates}
          facilities={options.facilities}
          actorFacilityId={actor.facilityId}
          isHeadquarters={actor.isHeadquarters}
        />
      )}

      {activeTab === "officers" && actor.canManageOfficers && (
        <OfficerTransfersTab
          transfers={officerList}
          officers={options.officers}
          facilities={options.facilities}
          actorFacilityId={actor.facilityId}
          isHeadquarters={actor.isHeadquarters}
        />
      )}
    </div>
  );
}
