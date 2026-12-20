import { isMobileDevice } from './browser';

type CameraEnvironment = 'environment' | 'user';

const waitForVideoMetadata = (video: HTMLVideoElement): Promise<void> =>
    new Promise((resolve, reject) => {
        const controller = new AbortController();
        const timeout = setTimeout(() => {
            controller.abort();
            reject(new Error('Timed out waiting for video metadata'));
        }, 10_000);
        const onError = (): void => {
            clearTimeout(timeout);
            controller.abort();
            reject(video.error ?? new Error('Video metadata could not be loaded'));
        };
        const onLoaded = (): void => {
            clearTimeout(timeout);
            controller.abort();
            video.play().then(resolve).catch(reject);
        };
        video.addEventListener('loadedmetadata', onLoaded, {
            once: true,
            signal: controller.signal,
        });
        video.addEventListener('error', onError, {
            once: true,
            signal: controller.signal,
        });
    });

type VideoConstraint = {
    facingMode?: CameraEnvironment;
    height: { exact?: number; ideal?: number };
    width: { exact?: number; ideal?: number };
};

/**
 * Detect which camera environment is used
 * @returns environment or user camera
 */
export const cameraEnvironment = (): CameraEnvironment => {
    if (isMobileDevice()) {
        return 'environment';
    }
    return 'user';
};

/**
 * Get current resolution depending on device
 * @returns Video resolution
 */
export const getVideoConstraint = (): VideoConstraint => {
    const resolutions = {
        qvga: { height: { exact: 240 }, width: { exact: 320 } },
        vga: { height: { exact: 480 }, width: { exact: 640 } },
    } as const;
    let videoConstraint: VideoConstraint = {
        facingMode: cameraEnvironment(),
        height: { ideal: window.screen.height },
        width: { ideal: window.screen.width },
    };

    if (!isMobileDevice()) {
        if (window.innerWidth < 960) {
            videoConstraint = resolutions.qvga;
        } else {
            videoConstraint = resolutions.vga;
        }
    }
    return videoConstraint;
};

/**
 * Start Video stream
 * @param isStreaming Is camera streaming
 * @param video HTMLVideoElement
 */
export const startCamera = (
    isStreaming: boolean,
    video: HTMLVideoElement,
): Promise<void> => {
    const constraint = getVideoConstraint();
    if (isStreaming) {
        return Promise.resolve();
    }

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        return navigator.mediaDevices
            .getUserMedia({
                audio: false,
                video: constraint,
            })
            .then((stream) => {
                video.srcObject = stream;
                return waitForVideoMetadata(video);
            })
            .catch((error: unknown) => {
                const stream = video.srcObject;
                if (
                    stream &&
                    'getTracks' in stream &&
                    typeof stream.getTracks === 'function'
                ) {
                    for (const track of stream.getTracks()) track.stop();
                    video.srcObject = null;
                }
                // oxlint-disable-next-line no-console
                console.error(`An error occurred! ${error}`);
                throw error;
            });
    }
    // oxlint-disable-next-line no-console
    console.error('getUserMedia not supported');
    return Promise.reject(new Error('getUserMedia not supported'));
};

/**
 * Stop current video stream
 * @param stream Current video stream
 * @param isStreaming isStreaming
 */
export const stopCamera = (stream: MediaStream, isStreaming: boolean): void => {
    if (!isStreaming) {
        return;
    }

    const tracks = stream.getTracks();
    for (const track of tracks) {
        track.stop();
    }
};
