import { ipKeyGenerator, rateLimit } from "express-rate-limit";

const MINUTE = 60 * 1000;

const emailOf = (email) => String(email ?? "").trim().toLowerCase();

/** Where a request comes from. The live server runs on Render, where everyone
 * arrives through Cloudflare, which says who they are. */
const addressOf = (req) =>
  ipKeyGenerator(
    (process.env.RENDER && req.headers["cf-connecting-ip"]) || req.ip,
  );

const byAddress = (req) => addressOf(req);
const byEmail = (req) => emailOf(req.body?.email);
const byBoth = (req) => `${addressOf(req)} ${byEmail(req)}`;

const limit = (message, options) =>
  rateLimit({
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({ message }),
    ...options,
  });

/* Someone else's wrong guesses mustn't keep a person out of their account. So
 * the strict limit is for one account from one address, and the looser ones are
 * for many addresses trying one account, and one address trying many. They run
 * in this order, and what one stops isn't counted by the next. */
const signIn = (options) =>
  limit("Too many attempts. Wait 15 minutes, or reset your password.", {
    windowMs: 15 * MINUTE,
    skipSuccessfulRequests: true,
    ...options,
  });

const perPerson = signIn({ limit: 10, keyGenerator: byBoth });
const perAccount = signIn({ limit: 100, keyGenerator: byEmail });

export const signInLimits = [
  perPerson,
  signIn({ limit: 100, keyGenerator: byAddress }),
  perAccount,
];

/** Lets someone sign in at once with the password they have just set. */
export function allowSignIn(req, email) {
  perPerson.resetKey(`${addressOf(req)} ${emailOf(email)}`);
  perAccount.resetKey(emailOf(email));
}

const forgot = (options) =>
  limit(
    "We've already sent a few links. Check your inbox and spam folder, or try again in an hour.",
    { windowMs: 60 * MINUTE, skipFailedRequests: true, ...options },
  );

export const forgotLimits = [
  forgot({ limit: 3, keyGenerator: byBoth }),
  forgot({ limit: 20, keyGenerator: byAddress }),
  forgot({ limit: 10, keyGenerator: byEmail }),
];

export const commentLimit = limit(
  "That's a lot of comments at once. Try again in a few minutes.",
  {
    windowMs: 10 * MINUTE,
    limit: 15,
    keyGenerator: (req) => String(req.user.userId),
    skipFailedRequests: true,
  },
);
