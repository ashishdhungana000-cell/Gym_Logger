import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  query,
  orderBy,
  limit,
} from "firebase/firestore";
import { db } from "./firebase";
import {
  Movement,
  Workout,
  WorkoutEntry,
  Template,
  UserSettings,
} from "../types";

// ==========================================
// 1. SETTINGS HELPERS
// ==========================================

export async function getSettings(userId: string): Promise<UserSettings | null> {
  try {
    const docRef = doc(db, "users", userId, "settings", "current");
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data() as UserSettings;
    }
    return null;
  } catch (error) {
    console.error("Error fetching settings:", error);
    return null;
  }
}

export async function saveSettings(userId: string, settings: UserSettings): Promise<void> {
  const docRef = doc(db, "users", userId, "settings", "current");
  await setDoc(docRef, settings, { merge: true });
}

// ==========================================
// 2. MOVEMENTS HELPERS
// ==========================================

export async function getMovements(userId: string): Promise<Movement[]> {
  try {
    const colRef = collection(db, "users", userId, "movements");
    const snap = await getDocs(colRef);
    const movements: Movement[] = [];
    snap.forEach((d) => {
      movements.push({ id: d.id, ...d.data() } as Movement);
    });
    return movements;
  } catch (error) {
    console.error("Error getting movements:", error);
    return [];
  }
}

export async function addMovement(
  userId: string,
  movement: Omit<Movement, "id">
): Promise<string> {
  const colRef = collection(db, "users", userId, "movements");
  const newDocRef = doc(colRef); // Generate unique ID
  await setDoc(newDocRef, movement);
  return newDocRef.id;
}

export async function updateMovement(
  userId: string,
  movementId: string,
  data: Partial<Movement>
): Promise<void> {
  const docRef = doc(db, "users", userId, "movements", movementId);
  await updateDoc(docRef, data);
}

export async function deleteMovement(userId: string, movementId: string): Promise<void> {
  const docRef = doc(db, "users", userId, "movements", movementId);
  await deleteDoc(docRef);
}

export async function seedMovementsInBatch(userId: string, movements: Omit<Movement, "id">[]): Promise<void> {
  const batch = writeBatch(db);
  const colRef = collection(db, "users", userId, "movements");
  movements.forEach((mov) => {
    const newDoc = doc(colRef);
    batch.set(newDoc, mov);
  });
  await batch.commit();
}

// ==========================================
// 3. WORKOUTS HELPERS
// ==========================================

export async function getWorkouts(userId: string): Promise<Workout[]> {
  try {
    const colRef = collection(db, "users", userId, "workouts");
    const q = query(colRef, orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    const workouts: Workout[] = [];
    snap.forEach((d) => {
      const data = d.data() as Omit<Workout, "id">;
      if (data.entries && data.entries.length > 0) {
        workouts.push({ id: d.id, ...data } as Workout);
      }
    });
    return workouts;
  } catch (error) {
    console.error("Error getting workouts:", error);
    return [];
  }
}

export async function getWorkout(userId: string, workoutId: string): Promise<Workout | null> {
  try {
    const docRef = doc(db, "users", userId, "workouts", workoutId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as Workout;
    }
    return null;
  } catch (error) {
    console.error("Error getting workout:", error);
    return null;
  }
}

/**
 * addEntriesToWorkout takes an array — used by template loading to write all entries
 * in a single Firestore operation (one read + one write).
 */
export async function addEntriesToWorkout(
  userId: string,
  workoutId: string, // YYYY-MM-DD or custom ID
  newEntries: WorkoutEntry[]
): Promise<void> {
  const docRef = doc(db, "users", userId, "workouts", workoutId);
  const docSnap = await getDoc(docRef);

  if (docSnap.exists()) {
    const currentWorkout = docSnap.data() as Omit<Workout, "id">;
    const updatedEntries = [...(currentWorkout.entries || []), ...newEntries];
    await setDoc(
      docRef,
      {
        entries: updatedEntries,
        completed: currentWorkout.completed ?? false,
      },
      { merge: true }
    );
  } else {
    // Determine the date from workoutId if it's YYYY-MM-DD, or use today's date
    const datePattern = /^\d{4}-\d{2}-\d{2}$/;
    const date = datePattern.test(workoutId) ? workoutId : new Date().toISOString().split("T")[0];

    const newWorkout: Omit<Workout, "id"> = {
      date,
      entries: newEntries,
      createdAt: Date.now(),
      completed: false,
    };
    await setDoc(docRef, newWorkout);
  }
}

/**
 * addEntryToWorkout delegates to addEntriesToWorkout
 */
export async function addEntryToWorkout(
  userId: string,
  workoutId: string,
  entry: WorkoutEntry
): Promise<void> {
  await addEntriesToWorkout(userId, workoutId, [entry]);
}

export async function updateWorkoutEntry(
  userId: string,
  workoutId: string,
  entryId: string,
  updatedFields: Partial<WorkoutEntry>
): Promise<void> {
  const docRef = doc(db, "users", userId, "workouts", workoutId);
  const docSnap = await getDoc(docRef);

  if (docSnap.exists()) {
    const data = docSnap.data() as Omit<Workout, "id">;
    const updatedEntries = (data.entries || []).map((entry) => {
      if (entry.id === entryId) {
        return { ...entry, ...updatedFields };
      }
      return entry;
    });

    await setDoc(docRef, { entries: updatedEntries }, { merge: true });
  }
}

export async function deleteWorkoutEntry(
  userId: string,
  workoutId: string,
  entryId: string
): Promise<void> {
  const docRef = doc(db, "users", userId, "workouts", workoutId);
  const docSnap = await getDoc(docRef);

  if (docSnap.exists()) {
    const data = docSnap.data() as Omit<Workout, "id">;
    const updatedEntries = (data.entries || []).filter((entry) => entry.id !== entryId);

    if (updatedEntries.length === 0) {
      await deleteDoc(docRef);
    } else {
      await setDoc(docRef, { entries: updatedEntries }, { merge: true });
    }
  }
}

export async function deleteWorkoutMovement(
  userId: string,
  workoutId: string,
  movementName: string
): Promise<void> {
  const docRef = doc(db, "users", userId, "workouts", workoutId);
  const docSnap = await getDoc(docRef);

  if (docSnap.exists()) {
    const data = docSnap.data() as Omit<Workout, "id">;
    const updatedEntries = (data.entries || []).filter(
      (entry) => entry.movementName !== movementName
    );

    if (updatedEntries.length === 0) {
      await deleteDoc(docRef);
    } else {
      await setDoc(docRef, { entries: updatedEntries }, { merge: true });
    }
  }
}

export async function deleteWorkout(userId: string, workoutId: string): Promise<void> {
  const docRef = doc(db, "users", userId, "workouts", workoutId);
  await deleteDoc(docRef);
}

export async function completeWorkout(
  userId: string,
  workoutId: string,
  completed: boolean = true
): Promise<void> {
  const docRef = doc(db, "users", userId, "workouts", workoutId);
  await updateDoc(docRef, { completed });
}

// ==========================================
// 4. TEMPLATES HELPERS
// ==========================================

export async function getTemplates(userId: string): Promise<Template[]> {
  try {
    const colRef = collection(db, "users", userId, "templates");
    const q = query(colRef, orderBy("order", "asc"));
    const snap = await getDocs(q);
    const templates: Template[] = [];
    snap.forEach((d) => {
      templates.push({ id: d.id, ...d.data() } as Template);
    });
    return templates;
  } catch (error) {
    console.error("Error getting templates:", error);
    return [];
  }
}

export async function addTemplate(
  userId: string,
  template: Omit<Template, "id">
): Promise<string> {
  const colRef = collection(db, "users", userId, "templates");
  const newDocRef = doc(colRef);
  await setDoc(newDocRef, template);
  return newDocRef.id;
}

export async function updateTemplate(
  userId: string,
  templateId: string,
  data: Partial<Template>
): Promise<void> {
  const docRef = doc(db, "users", userId, "templates", templateId);
  await updateDoc(docRef, data);
}

export async function deleteTemplate(userId: string, templateId: string): Promise<void> {
  const docRef = doc(db, "users", userId, "templates", templateId);
  await deleteDoc(docRef);
}

export async function updateTemplatesOrder(
  userId: string,
  templates: { id: string; order: number }[]
): Promise<void> {
  const batch = writeBatch(db);
  templates.forEach((item) => {
    const docRef = doc(db, "users", userId, "templates", item.id);
    batch.update(docRef, { order: item.order });
  });
  await batch.commit();
}

export async function seedTemplatesInBatch(userId: string, templates: Omit<Template, "id">[]): Promise<void> {
  const batch = writeBatch(db);
  const colRef = collection(db, "users", userId, "templates");
  templates.forEach((temp) => {
    const newDoc = doc(colRef);
    batch.set(newDoc, temp);
  });
  await batch.commit();
}
