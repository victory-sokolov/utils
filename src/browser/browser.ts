type DeviceType = 'Mobile' | 'Desktop';

const devices = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i;

/**
 * Data type to file
 * @param content ArrayBuffer
 * @param fileName Output file name
 * @param contentType Output file type
 */
export const dataToFile = (
    content: ArrayBuffer,
    fileName: string,
    contentType: string,
): void => {
    const anchor = document.createElement('a');
    const file = new Blob([content], { type: contentType });
    const objectUrl = URL.createObjectURL(file);
    anchor.href = objectUrl;
    anchor.download = fileName;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
};

/**
 * Detect device type: Mobile or Desktop
 * @returns Device type: Mobile or Desktop
 */
export const detectDeviceType = (): DeviceType => {
    if (devices.test(navigator.userAgent)) {
        return 'Mobile';
    }
    return 'Desktop';
};

/**
 * Check if user uses mobile device or desktop
 * @returns True if Mobile device is used
 */
export const isMobileDevice = (): boolean => {
    if (devices.test(navigator.userAgent)) {
        return true;
    }
    return false;
};

/**
 * Get Operating System
 * @returns Operating System
 */
export const getOs = (): string => {
    if (navigator.userAgentData && navigator.userAgentData.platform) {
        return navigator.userAgentData.platform;
    }
    if (navigator.platform) {
        return navigator.platform;
    }
    return 'unknown';
};

/**
 * Save object to json file and download it
 * @param obj Object to export
 * @param fileName output file name
 */
export const downloadAsJson = (obj: Record<string, unknown>, fileName: string): void => {
    const dataStr = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(obj))}`;
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute('href', dataStr);
    downloadAnchorNode.setAttribute('download', `${fileName}.json`);
    // Required for firefox
    document.body.append(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
};

/**
 * Check if page is reloaded
 * @returns True if page reloaded
 */
export const isPageReloaded = (): boolean => {
    const perf = globalThis.performance;
    if (!perf) {
        return false;
    }

    if (typeof perf.getEntriesByType === 'function') {
        const entries = perf.getEntriesByType(
            'navigation',
        ) as PerformanceNavigationTiming[];
        return entries.some((entry) => entry.type === 'reload');
    }

    return false;
};
