import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Serializes Firestore data by converting Timestamp instances to plain objects.
 * This is necessary for passing data to Server Actions from the Client.
 * Recursively scans arrays and objects.
 */
export function serializeFirestoreData(data: any): any {
  if (data === null || data === undefined) {
    return data;
  }

  // Handle Firestore Timestamp (checking for characteristic SDK methods)
  if (typeof data === 'object' && typeof data.toDate === 'function' && 'seconds' in data) {
    return {
      seconds: data.seconds,
      nanoseconds: data.nanoseconds,
    };
  }

  // Handle Arrays
  if (Array.isArray(data)) {
    return data.map(serializeFirestoreData);
  }

  // Handle Plain Objects
  if (typeof data === 'object' && (data.constructor === Object || !data.constructor)) {
    const result: any = {};
    for (const key in data) {
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        result[key] = serializeFirestoreData(data[key]);
      }
    }
    return result;
  }

  // Return primitive values as-is
  return data;
}
