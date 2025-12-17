import { db } from "./firebase";
import { collection, addDoc, getDocs, deleteDoc, doc, query, orderBy, onSnapshot } from "firebase/firestore";

const EXPENSE_COLLECTION = "expenses";

export const addExpense = async (expense) => {
  try {
    const docRef = await addDoc(collection(db, EXPENSE_COLLECTION), {
      ...expense,
      createdAt: new Date(),
    });
    return docRef.id;
  } catch (e) {
    console.error("Error adding document: ", e);
    throw e;
  }
};

export const subscribeToExpenses = (callback) => {
  const q = query(collection(db, EXPENSE_COLLECTION), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const expenses = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate?.() || new Date(doc.data().createdAt),
    }));
    callback(expenses);
  });
};

export const deleteExpense = async (id) => {
  try {
    await deleteDoc(doc(db, EXPENSE_COLLECTION, id));
  } catch (e) {
    console.error("Error deleting document: ", e);
    throw e;
  }
};
