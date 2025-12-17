"use server";

import { initAdmin } from "@/lib/firebase-admin";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

async function checkAuth() {
  const session = await getServerSession(authOptions);
  if (!session) {
    throw new Error("Unauthorized");
  }
  return session;
}

export async function uploadFile(formData) {
  try {
    await checkAuth();
    const { storage } = initAdmin();
    const file = formData.get("file");
    
    if (!file) {
      throw new Error("No file provided");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const cleanName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const filename = `receipts/${Date.now()}_${cleanName}`;
    const bucketFile = storage.file(filename);

    await bucketFile.save(buffer, {
      metadata: {
        contentType: file.type,
      },
    });

    // Return the storage path, not the full URL (security best practice, gen signed URL on view)
    // or return a signed URL valid for a long time? Better to return path.
    return { success: true, path: filename };
  } catch (error) {
    console.error("Upload Error:", error);
    return { success: false, error: error.message };
  }
}

export async function getViewUrl(path) {
  try {
    await checkAuth();
    const { storage } = initAdmin();
    const file = storage.file(path);
    
    // Generate signed URL valid for 1 hour
    const [url] = await file.getSignedUrl({
      action: 'read',
      expires: Date.now() + 60 * 60 * 1000, 
    });
    
    return { success: true, url };
  } catch (error) {
    console.error("GetUrl Error:", error);
    return { success: false, error: error.message };
  }
}
