import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import type { Contact, ContactDraft } from "../lib/types";

const KEY = ["contacts"] as const;

async function fetchContacts(userId: string): Promise<Contact[]> {
  const { data, error } = await supabase
    .from("contacts")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Contact[];
}

export function useContacts(userId: string | undefined) {
  return useQuery({
    queryKey: [...KEY, userId ?? "anon"],
    queryFn: () => fetchContacts(userId!),
    enabled: Boolean(userId),
    staleTime: 30_000,
  });
}

export function useCreateContact(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (draft: ContactDraft) => {
      if (!userId) throw new Error("Not signed in");
      const { data, error } = await supabase
        .from("contacts")
        .insert({ ...draft, user_id: userId })
        .select()
        .single();
      if (error) throw error;
      return data as Contact;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [...KEY, userId ?? "anon"] });
    },
  });
}

export function useUpdateContact(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<ContactDraft> }) => {
      const { data, error } = await supabase
        .from("contacts")
        .update(patch)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data as Contact;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [...KEY, userId ?? "anon"] });
    },
  });
}

export function useDeleteContact(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("contacts").delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [...KEY, userId ?? "anon"] });
    },
  });
}
