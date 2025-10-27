// src/utils/chatHelpers.js
import { supabase } from "../supabaseClient";

/**
 * Find an existing 1:1 thread between userA and userB, or create one.
 * Simple approach: find thread_ids where both user ids are members.
 */
export async function getOrCreateThread(userA, userB) {
  // 1) find candidate thread ids containing both users
  const { data: memberships, error: mErr } = await supabase
    .from("thread_members")
    .select("thread_id, user_id")
    .in("user_id", [userA, userB]);

  if (mErr) throw mErr;

  // count occurrences by thread_id
  const counts = {};
  memberships?.forEach((m) => {
    counts[m.thread_id] = (counts[m.thread_id] || 0) + 1;
  });
  for (const tid in counts) {
    if (counts[tid] >= 2) return tid; // existing thread found
  }

  // 2) create new thread
  const { data: threadData, error: tErr } = await supabase
    .from("threads")
    .insert([{}])
    .select("*")
    .maybeSingle();
  if (tErr) throw tErr;
  const threadId = threadData.id;

  // 3) insert members
  const members = [
    { thread_id: threadId, user_id: userA },
    { thread_id: threadId, user_id: userB },
  ];
  const { error: memErr } = await supabase
    .from("thread_members")
    .insert(members);
  if (memErr) throw memErr;

  return threadId;
}
