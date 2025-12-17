"use server";

import { initAdmin } from "@/lib/firebase-admin";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";

// Helper to check auth
async function checkAuth() {
  const session = await getServerSession(authOptions);
  if (!session) {
    throw new Error("Unauthorized");
  }
  return session;
}

// Helper to serialize Firestore data
function serializeData(data) {
  if (data === null || data === undefined) return null;
  
  if (Array.isArray(data)) {
    return data.map(serializeData);
  }
  
  if (typeof data === 'object') {
    // Handle Firestore Timestamp (check for toDate or _seconds)
    if (typeof data.toDate === 'function') {
      return data.toDate(); // Return Date object (Next.js handles this in Client Cmps if simple, but ISO string is safer)
    }
    // Deep clone other objects
    const newData = {};
    for (const key in data) {
      // Fix potential typos or legacy fields if needed, but primarily just serialize
      // If the value is a Timestamp, it will be converted
      newData[key] = serializeData(data[key]);
    }
    return newData;
  }
  
  return data;
}

export async function getInvestments() {
  await checkAuth();
  const { db } = initAdmin();
  
  try {
    const snapshot = await db.collection("investments")
      .where("Close", "==", false)
      .orderBy("invest_date", "desc")
      .get();

    return snapshot.docs.map(doc => {
      const data = doc.data();
      // Use serializeData to handle ALL fields, including nested ones
      const serialized = serializeData(data);
      
      // Explicitly ensure standard fields are present and in correct format if needed
      return {
        id: doc.id,
        ...serialized,
        // Override with explicit Date objects or strings if serializeData returned Dates
        // (Next.js Server Actions can pass Dates, but sometimes string is safer)
        invest_date: serialized.invest_date instanceof Date ? serialized.invest_date : new Date(serialized.invest_date),
        maturity_date: serialized.maturity_date instanceof Date ? serialized.maturity_date : new Date(serialized.maturity_date),
      };
    });
  } catch (error) {
    console.error("Error fetching investments:", error);
    return [];
  }
}

export async function saveInvestment(data) {
  await checkAuth();
  const { db } = initAdmin();
  const collection = db.collection("investments");

  try {
    const { id, docs, ...rest } = data;
    // Ensure dates are Firestore compatible (or keep as Dates, Admin SDK handles it)
    const dataToSave = {
      ...rest,
      docs: docs || [],
      Close: false,
      updatedAt: new Date(),
    };

    if (id) {
       await collection.doc(id).update(dataToSave);
       return { success: true, id };
    } else {
       dataToSave.createdAt = new Date();
       const ref = await collection.add(dataToSave);
       return { success: true, id: ref.id };
    }
  } catch (error) {
    console.error("Error saving investment:", error);
    return { success: false, error: error.message };
  }
}

export async function closeInvestment(id) {
  await checkAuth();
  const { db } = initAdmin();
  try {
    await db.collection("investments").doc(id).update({ Close: true });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}
