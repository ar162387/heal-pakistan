import { supabase } from "@/lib/supabaseClient";

const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

if (!cloudName || !uploadPreset) {
  throw new Error("Missing Cloudinary env vars: VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET");
}

function buildFormData(file: File) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", uploadPreset);
  return formData;
}

async function uploadToCloudinary(endpoint: string, file: File): Promise<string> {
  const response = await fetch(endpoint, {
    method: "POST",
    body: buildFormData(file),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Cloudinary upload failed: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  if (!data.secure_url) {
    throw new Error("Cloudinary upload did not return a secure_url");
  }

  return data.secure_url as string;
}

export async function uploadImageToCloudinary(file: File): Promise<string> {
  return uploadToCloudinary(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, file);
}

// Supports both images and videos by using Cloudinary's auto resource type.
export async function uploadMediaToCloudinary(file: File): Promise<string> {
  return uploadToCloudinary(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, file);
}

// Cloudinary URLs look like `.../upload/v<version>/<public_id>.<ext>` (optionally with
// folder segments before the public_id, and without the version segment in some cases).
function extractCloudinaryPublicId(url: string): string | null {
  const match = url.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-zA-Z0-9]+)?$/);
  return match?.[1] ?? null;
}

// Deleting requires the Cloudinary API secret, so the actual destroy call happens
// server-side in the `cloudinary-delete` edge function — this just extracts the
// public_id and invokes it.
export async function deleteFromCloudinary(url: string): Promise<void> {
  const publicId = extractCloudinaryPublicId(url);
  if (!publicId) return;

  const { error } = await supabase.functions.invoke("cloudinary-delete", {
    body: { publicId },
  });

  if (error) throw error;
}

