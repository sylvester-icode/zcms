"use client";

import Link from "next/link";
import { BadgeCheck, Clock, BookOpen } from "lucide-react";

export type MyLog = {
  id: number;
  postId: number;
  postName: string;
  facilityName: string;
  createdAt: Date | string;
};

export default function MyAttendanceCard({
  officer,
  myLogs,
  todayPostId,
  todayPostName,
}: {
  officer: {
    servicenumber: number;
    firstname: string;
    surname: string;
    rank: string | null;
  };
  myLogs: MyLog[];
  todayPostId?: number | null;
  todayPostName?: string | null;
}) {
  return (
    <div className="card bg-base-100 shadow-md border-l-4 border-primary">
      <div className="card-body">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="card-title text-lg">
              My Attendance — {officer.firstname} {officer.surname} (#
              {officer.servicenumber})
            </h2>
            <p className="text-sm text-base-content/70">
              Your recent duty postings and check-in history
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {todayPostName && todayPostId ? (
              <>
                <div className="badge badge-success gap-1.5 py-3 px-3 font-medium">
                  <BadgeCheck className="w-4 h-4" />
                  On Duty Today: {todayPostName}
                </div>
                <Link
                  href={`/posts/${todayPostId}/login-book`}
                  className="btn btn-sm btn-primary gap-1.5"
                >
                  <BookOpen className="w-4 h-4" />
                  Open Post Login Book
                </Link>
              </>
            ) : (
              <div className="badge badge-warning gap-1.5 py-3 px-3 font-medium">
                <Clock className="w-4 h-4" />
                Not Logged Today
              </div>
            )}
          </div>
        </div>

        {myLogs.length > 0 ? (
          <div className="overflow-x-auto mt-3">
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Time In</th>
                  <th>Facility</th>
                  <th>Assigned Post</th>
                </tr>
              </thead>
              <tbody>
                {myLogs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      {new Date(log.createdAt).toLocaleDateString("en-ZM", {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td>
                      {new Date(log.createdAt).toLocaleTimeString("en-ZM", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td>{log.facilityName}</td>
                    <td className="font-medium">{log.postName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-base-content/60 mt-2">
            No personal attendance records found yet.
          </p>
        )}
      </div>
    </div>
  );
}
