// src/hooks/useUser.js
import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

export default function useUser() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    let mounted = true;

    // helper to load session + profile
    async function loadSessionAndProfile() {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const session = sessionData?.session ?? null;
        const u = session?.user ?? null;
        if (!mounted) return;
        setUser(u);
        if (u) {
          const { data, error } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", u.id)
            .single();
          if (error) {
            console.warn("profile fetch error", error);
            setProfile(null);
          } else {
            setProfile(data);
          }
        } else {
          setProfile(null);
        }
      } catch (err) {
        console.error("error loading session/profile", err);
      }
    }

    loadSessionAndProfile();

    // subscribe to auth changes (v2 returns { data: { subscription } })
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u) {
        supabase
          .from("profiles")
          .select("*")
          .eq("id", u.id)
          .single()
          .then((res) => {
            if (res.error) {
              console.warn("profile fetch after auth change", res.error);
              setProfile(null);
            } else {
              setProfile(res.data);
            }
          });
      } else {
        setProfile(null);
      }
    });

    // cleanup: unsubscribe properly
    return () => {
      mounted = false;
      // v2: subscription is at data.subscription or data
      try {
        // data may contain { subscription } (v2) or be the subscription itself in some builds
        const subscription = data?.subscription ?? data;
        subscription?.unsubscribe?.();
      } catch (err) {
        // swallow unsubscribe errors
      }
    };
  }, []);

  return { user, profile, setProfile };
}
