import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { uploadImageAsset } from "../../../lib/cloudinary";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 5 * 1024 * 1024; // 5MB

export async function POST(request: Request) {
  try {
    const session = await auth();
    const role = (session?.user as { role?: string } | undefined)?.role ?? "";
    if (!session?.user || (role !== "admin" && role !== "hr")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No image file provided." },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Only JPG, PNG, or WEBP images are allowed." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image must be under 5MB." },
        { status: 400 }
      );
    }

    const url = await uploadImageAsset(file, "officers");
    return NextResponse.json({ url });
  } catch (err) {
    console.error("Officer photo upload error:", err);
    return NextResponse.json(
      { error: "Failed to upload officer photo." },
      { status: 500 }
    );
  }
}


