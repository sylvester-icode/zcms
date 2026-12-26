import { v2 as cloudinary } from "cloudinary";
import crypto from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function uploadImageAsset(
  file: File,
  folder: "inmates" | "officers"
): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer());

  if (
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  ) {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: `zcms/${folder}`,
          resource_type: "image",
        },
        (error, result) => {
          if (error || !result?.secure_url) {
            return reject(
              new Error(error?.message || "Cloudinary upload failed.")
            );
          }
          resolve(result.secure_url);
        }
      );

      uploadStream.end(buffer);
    });
  }

  // Fallback to local public/uploads/<folder> for self-hosted servers
  const ext =
    file.type.split("/")[1] === "jpeg" ? "jpg" : file.type.split("/")[1];
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
  const uploadDir = path.join(process.cwd(), "public", "uploads", folder);
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, filename), buffer);

  return `/uploads/${folder}/${filename}`;
}

export default cloudinary;
