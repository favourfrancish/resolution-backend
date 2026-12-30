/* Thoughts shared with a Circle used to be kept apart from its chat. This moves
 * them into the chat, where the app now looks for them. Run it once, after
 * updating the server: npm run move-thoughts. Running it again does no harm. */
import mongoose from "mongoose";
import connectDB from "../src/database/db.js";
import Messages from "../src/database/messageSchema.js";
import Shared from "../src/database/sharedSchema.js";

await connectDB();

// Read as they are stored, because the app no longer knows this kind.
const old = Shared.collection;
const thoughts = await old.find({ kind: "thought" }).toArray();
let moved = 0;

for (const { _id, circle, sharedBy, content, createdAt } of thoughts) {
  const thought = { circle, sender: sharedBy, type: "thought", content };

  if (!(await Messages.exists(thought))) {
    await Messages.create([{ ...thought, createdAt, updatedAt: createdAt }], {
      timestamps: false,
    });
    moved++;
  }

  await old.deleteOne({ _id });
}

console.log(`Moved ${moved} of ${thoughts.length} shared thoughts to the chat.`);
await mongoose.disconnect();
