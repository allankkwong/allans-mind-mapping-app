export const APP_SCHEME = "app";
export const APP_HOST = "planning-app";
export const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;

export function isAppProtocolRequest(url: URL): boolean {
    return (
        url.protocol === `${APP_SCHEME}:` &&
        url.host === APP_HOST &&
        url.username === "" &&
        url.password === ""
    );
}
