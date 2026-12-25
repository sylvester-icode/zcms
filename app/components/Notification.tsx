"use client";

import { FaRegCircleCheck, FaRegCircleXmark } from "react-icons/fa6";
import { useNotification } from "./NotificationContext";

export default function Notification() {
  const { message, type } = useNotification();

  if (!message) return null;

  const isSuccess = type === "success";

  return (
    <div
      data-testid="notification"
      className="fixed inset-0 flex items-center justify-center bg-black/84 backdrop-blur-lg z-50 p-4"
    >
      <div
        className={`w-full max-w-md h-90 ${
          isSuccess ? "bg-gray-900" : "bg-red-600"
        } text-white rounded-lg shadow-xl p-6`}
      >
        <div className="flex flex-col  items-center justify-center text-center gap-15 my-6">
          {isSuccess ? (
            <FaRegCircleCheck className="text-8xl text-emerald-500" />
          ) : (
            <FaRegCircleXmark className="text-8xl text-white" />
          )}
          <p className="text-2xl font-medium mt-2">{message}</p>
        </div>
      </div>
    </div>
  );
}
