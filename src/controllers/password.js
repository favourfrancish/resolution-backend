import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import { LIVE_APP } from "../config.js";
import User from "../database/userSchema.js";
import { allowSignIn } from "../middleware/limits.js";
import { canSendEmail, sendEmail } from "../services/email.js";

const HOUR = 60 * 60 * 1000;

const hashOf = (token) => createHash("sha256").update(token).digest("hex");

const fail = (res, err) => {
  console.error(err);

  return res.status(500).json({ message: "Something went wrong" });
};

const letter = (link) => `
<div style="font-family:Georgia,serif;font-size:18px;line-height:1.6;color:#17251c;max-width:480px">
  <p>Someone asked to reset the password of your Edenrise account.</p>
  <p><a href="${link}" style="display:inline-block;padding:12px 24px;border-radius:999px;background:#23694a;color:#f2f8ef;text-decoration:none">Choose a new password</a></p>
  <p style="font-size:15px;color:#47584a">The link works once, for one hour. If it wasn't you, you can ignore this email and your password stays the same.</p>
</div>`;

/** Emails a link for choosing a new password. The answer is the same whether or
 * not there is an account, and doesn't wait for the email. */
export async function forgotPassword(req, res) {
  try {
    const { email } = req.body;

    if (typeof email !== "string" || !email.trim())
      return res.status(400).json({ message: "Email is required" });

    if (!canSendEmail())
      return res.status(503).json({
        message: "Password reset emails aren't switched on yet.",
      });

    const token = randomBytes(32).toString("base64url");
    const user = await User.findOneAndUpdate(
      { email: email.trim().toLowerCase() },
      {
        $set: {
          passwordReset: {
            hash: hashOf(token),
            expires: new Date(Date.now() + HOUR),
          },
        },
      },
    );

    if (user) {
      // Never taken from the request, which anyone could make for anyone.
      const app = process.env.APP_URL || LIVE_APP;

      // After the #, so the token isn't sent to any server until it is used.
      sendEmail({
        to: user.email,
        subject: "Reset your Edenrise password",
        html: letter(`${app}/reset-password#${token}`),
      }).catch((err) => console.error("Password reset email error:", err));
    }

    return res.status(200).json({
      message: "If there's an account with that email, a link is on its way.",
    });
  } catch (err) {
    return fail(res, err);
  }
}

export async function resetPassword(req, res) {
  try {
    const { token, password } = req.body;

    if (typeof password !== "string" || password.length < 8)
      return res
        .status(400)
        .json({ message: "Password should be at least 8 characters" });

    // Found and used up in one step, so a link can't be used twice.
    const user =
      typeof token === "string" &&
      (await User.findOneAndUpdate(
        {
          "passwordReset.hash": hashOf(token),
          "passwordReset.expires": { $gt: new Date() },
        },
        {
          $set: {
            password: await bcrypt.hash(password, 10),
            passwordChangedAt: new Date(),
          },
          $unset: { passwordReset: 1 },
        },
      ));

    if (!user)
      return res.status(400).json({
        message: "This link has expired or was already used. Ask for a new one.",
      });

    allowSignIn(req, user.email);

    return res.status(200).json({ message: "Your password has been changed" });
  } catch (err) {
    return fail(res, err);
  }
}
