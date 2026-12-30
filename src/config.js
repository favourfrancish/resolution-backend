/** Where the app itself runs. Only these may call this server with a session. */
export const LIVE_APP = "https://resolution-gamma.vercel.app";

export const APP_ORIGINS = [
  "http://localhost:5173",
  LIVE_APP,
  "http://192.168.0.128:5173",
];
