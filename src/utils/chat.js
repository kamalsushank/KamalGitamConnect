// utils/chat.js (or inside People.jsx)
import { supabase } from "../supabaseClient";

export async function getOrCreateThread(currentUserId, otherUserId) {
  // 1) Try to find an existing thread that has both members and only those two members
  // We can find threads where both are members using a subselect
  const { data: existing } = await supabase.rpc("get_thread_between_users", {
    uid1: currentUserId,
    uid2: otherUserId,
  });

  if (existing?.id) return existing.id;

  // 2) create new thread and add both members
  const { data: tdata, error: terr } = await supabase
    .from("threads")
    .insert({})
    .select("*")
    .maybeSingle();

  if (terr) throw terr;
  const threadId = tdata.id;

  const members = [
    { thread_id: threadId, user_id: currentUserId },
    { thread_id: threadId, user_id: otherUserId },
  ];
  const { error: merr } = await supabase.from("thread_members").insert(members);
  if (merr) throw merr;
  return threadId;
}
