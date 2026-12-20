const SIZE_UNITS = ['KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];

/**
 * Pause execution
 * @param ms Pause in milliseconds
 * @returns Promise
 */
export const wait = (ms: number): Promise<void> =>
    new Promise((resolve) => {
        setTimeout(resolve, ms);
    });

/**
 * Start time
 * @returns {number} time in seconds
 */
export const perfStart = (): number => performance.now();

/**
 * End time of function
 * @param startTime
 * @returns string identfies how long execution took
 */
export const perfStop = (startTime: number): string => {
    const endTime = performance.now();
    const seconds = (endTime - startTime) / 1000;
    return `Function took ${seconds.toFixed(2)} seconds`;
};

/**
 * Convert bytes to size in Human readable format
 * @param bytes Bytes
 * @returns Human readable size from bytes
 */
export const bytesToSize = (bytes: number): string => {
    if (bytes === 0) {
        return '0';
    }
    const exp = Math.floor(Math.log(bytes) / Math.log(1000));
    const size = bytes / 1000 ** exp;
    const short = Math.round(size);
    let unit = '';
    if (exp > 0) {
        unit = ` ${SIZE_UNITS[exp - 1]}`;
    }
    return short.toString() + unit;
};

const createPendingInvocation = <Args extends unknown[]>(
    fn: (...args: Args) => void,
): {
    hasPending: () => boolean;
    run: () => void;
    setPendingArgs: (args: Args) => void;
} => {
    let lastArgs: Args = [] as unknown as Args;
    let hasLastArgs = false;

    return {
        hasPending: (): boolean => hasLastArgs,
        run: (): void => {
            if (hasLastArgs) {
                fn(...lastArgs);
                hasLastArgs = false;
            }
        },
        setPendingArgs: (args: Args): void => {
            lastArgs = args;
            hasLastArgs = true;
        },
    };
};

/**
 * Debouncing used to improve the performance of frequently executed actions,
 * by delaying them, grouping them, and only executing the last call.
 * @param fn Function to debounce
 * @param delay Function delay
 * @returns new function
 */
export const debounce = <T extends unknown[]>(
    fn: (...args: T) => void,
    delay: number,
): ((...args: T) => void) & { flush: () => void } => {
    let timeoutID: ReturnType<typeof setTimeout> | null = null;
    const pending = createPendingInvocation(fn);

    const debounced = (...args: T): void => {
        if (timeoutID !== null) {
            clearTimeout(timeoutID);
        }
        pending.setPendingArgs(args);
        timeoutID = setTimeout(pending.run, delay);
    };

    debounced.flush = (): void => {
        if (timeoutID !== null) {
            clearTimeout(timeoutID);
        }
        pending.run();
    };

    return debounced;
};

/**
 * @param fn Function to debounce used to improve the performance of frequently executed actions.
 * Guarantees the regular execution of an action.
 * @param cooldown Timer arg
 * @returns a new function, which when executed, stores the call arguments and starts the cooldown timer
 */
export const throttle = <Args extends unknown[]>(
    fn: (...args: Args) => void,
    cooldown: number,
): ((...args: Args) => void) => {
    const pending = createPendingInvocation(fn);

    const throttled = (...args: Args): void => {
        const isOnCooldown = pending.hasPending();

        pending.setPendingArgs(args);

        if (isOnCooldown) {
            return;
        }

        setTimeout(pending.run, cooldown);
    };

    return throttled;
};
