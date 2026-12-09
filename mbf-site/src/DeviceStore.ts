import { Adb } from '@yume-chan/adb';
import { create } from "zustand";

export function isPreV51Sdk(androidSdkVersion: number | null): boolean {
    // Quest firmware before v51 uses Android 10 (SDK 29) or earlier.
    return androidSdkVersion !== null && androidSdkVersion > 0 && androidSdkVersion <= 29;
}

/**
 * Device store is used to save the data about the device and a reference to the ADB connection.
 */

export interface DeviceStore {
    /**
     * The ADB connection to the device.
     */
    device: Adb | null;
    /**
     * Is the device preV51?  (Quest 1)
     */
    devicePreV51 : boolean;
    /**
     * The Android SDK level, if available.
     */
    androidSdkVersion: number | null;
    setDevicePreV51: (isPreV51: boolean) => void;
    setAndroidSdkVersion: (version: number | null) => void;
    setDevice: (adb: Adb | null) => void;

}

export const useDeviceStore = create<DeviceStore>(set => ({
    device: null,
    devicePreV51: false,
    androidSdkVersion: null,
    Adb: null,
    setDevicePreV51: (isPreV51: boolean) => set(() => ({ devicePreV51: isPreV51 })),
    setAndroidSdkVersion: (version: number | null) => set(() => ({ androidSdkVersion: version })),
    setDevice: (device: Adb | null) => set(() => ({ device: device }))
}));
