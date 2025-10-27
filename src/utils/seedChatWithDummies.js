async function seedChatWithDummies() {
  try {
    // getSession() returns different shapes depending on SDK version.
    // We support common shapes safely.
    const sessionResult = await supabase.auth.getSession();

    // helper to extract id robustly
    const extractUserIdFromSessionResult = (res) => {
      if (!res) return null;
      const session = res.data?.session ?? res.session ?? null;
      if (session?.user?.id) return session.user.id;
      if (res.user?.id) return res.user.id;
      return null;
    };

    const currentUserId = extractUserIdFromSessionResult(sessionResult);

    if (!currentUserId) {
      console.log("Not signed in. Sign in first.");
      return;
    }

    // fetch dummy profiles (exclude current user)
    const { data: dummies, error: pErr } = await supabase
      .from("profiles")
      .select("id, full_name")
      .neq("id", currentUserId);

    if (pErr) {
      console.error("error fetching profiles", pErr);
      return;
    }
    if (!dummies || dummies.length === 0) {
      console.log("No dummy profiles found.");
      return;
    }

    for (const dummy of dummies) {
      try {
        // find threads that include either user (we'll check counts in JS)
        const { data: possible, error: possErr } = await supabase
          .from("thread_members")
          .select("thread_id, user_id")
          .in("user_id", [currentUserId, dummy.id]);

        if (possErr) {
          console.error("error fetching thread_members", possErr);
          continue;
        }

        // group by thread_id
        const threadCount = {};
        possible?.forEach((r) => {
          threadCount[r.thread_id] = (threadCount[r.thread_id] || 0) + 1;
        });

        let existingThreadId = null;
        for (const tid in threadCount) {
          if (threadCount[tid] >= 2) {
            existingThreadId = tid;
            break;
          }
        }

        if (existingThreadId) {
          console.log(
            "thread already exists with",
            dummy.full_name,
            existingThreadId
          );
          continue;
        }

        // create thread
        const { data: tdata, error: terr } = await supabase
          .from("threads")
          .insert({}) // adjust if threads require extra cols
          .select("id")
          .maybeSingle();

        if (terr) {
          console.error("thread create error", terr);
          continue;
        }
        const threadId = tdata?.id;
        if (!threadId) {
          console.error("thread id missing after create", tdata);
          continue;
        }

        // insert both members
        const members = [
          { thread_id: threadId, user_id: currentUserId },
          { thread_id: threadId, user_id: dummy.id },
        ];
        const { error: mErr } = await supabase
          .from("thread_members")
          .insert(members);
        if (mErr) {
          console.error("thread_members error", mErr);
          continue;
        }

        // insert an initial message authored by dummy
        const welcomeText = `Hi, I'm ${dummy.full_name}. Nice to connect!`;
        const { error: msgErr } = await supabase.from("messages").insert({
          thread_id: threadId,
          author_id: dummy.id,
          content: welcomeText,
        });
        if (msgErr) {
          console.error("message insert error", msgErr);
        }

        console.log("created thread with", dummy.full_name);
      } catch (e) {
        console.error("error in loop", e);
      }
    }

    console.log("seeding complete");
  } catch (err) {
    console.error("seedChatWithDummies error", err);
  }
}

// call the function after login
// seedChatWithDummies();
