"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/providers/toast-provider";

export type BillingCycle = "one_time" | "monthly" | "annual";

export interface ServiceCategory {
  id: string;
  code: string;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ServiceRecord {
  id: string;
  name: string;
  slug: string | null;
  category: string;
  category_id: string | null;
  description: string | null;
  base_price: number;
  billing_cycle: BillingCycle;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  category_info?: {
    id: string;
    code: string;
    name: string;
    slug: string;
  } | null;
}

export const serviceKeys = {
  all: ["services"] as const,
  categories: ["service-categories"] as const,
  basic: ["services-basic"] as const,
};

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function useServiceCategories() {
  const supabase = createClient();

  return useQuery({
    queryKey: serviceKeys.categories,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("service_categories")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("code", { ascending: true });

      if (error) throw error;
      return (data ?? []) as ServiceCategory[];
    },
  });
}

export function useServices() {
  const supabase = createClient();

  return useQuery({
    queryKey: serviceKeys.all,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("services")
        .select("*, category_info:service_categories(id, code, name, slug)")
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true });

      if (error) throw error;
      return (data ?? []) as unknown as ServiceRecord[];
    },
  });
}

export function useCreateServiceCategory() {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: async (payload: {
      code: string;
      name: string;
      slug?: string;
      description?: string | null;
      sort_order?: number;
      is_active?: boolean;
    }) => {
      const { data, error } = await supabase
        .from("service_categories")
        .insert({
          code: payload.code.trim(),
          name: payload.name.trim(),
          slug: payload.slug?.trim() || slugify(payload.name),
          description: payload.description?.trim() || null,
          sort_order: payload.sort_order ?? 0,
          is_active: payload.is_active ?? true,
        })
        .select()
        .single();

      if (error) throw error;
      return data as ServiceCategory;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.categories });
      queryClient.invalidateQueries({ queryKey: serviceKeys.all });
      queryClient.invalidateQueries({ queryKey: serviceKeys.basic });
      toast.success("Service category created");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateServiceCategory() {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: {
      id: string;
      code?: string;
      name?: string;
      slug?: string;
      description?: string | null;
      sort_order?: number;
      is_active?: boolean;
    }) => {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from("service_categories")
        .update({ ...updates, updated_at: now })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;

      if (updates.name) {
        await supabase
          .from("services")
          .update({ category: updates.name, updated_at: now })
          .eq("category_id", id);
      }

      return data as ServiceCategory;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.categories });
      queryClient.invalidateQueries({ queryKey: serviceKeys.all });
      queryClient.invalidateQueries({ queryKey: serviceKeys.basic });
      toast.success("Service category updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteServiceCategory() {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("service_categories")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.categories });
      queryClient.invalidateQueries({ queryKey: serviceKeys.all });
      queryClient.invalidateQueries({ queryKey: serviceKeys.basic });
      toast.success("Service category deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useCreateService() {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: async (payload: {
      name: string;
      slug?: string;
      category: string;
      category_id: string | null;
      description?: string | null;
      base_price: number;
      billing_cycle: BillingCycle;
      sort_order?: number;
      is_active?: boolean;
    }) => {
      const { data, error } = await supabase
        .from("services")
        .insert({
          name: payload.name.trim(),
          slug: payload.slug?.trim() || slugify(payload.name),
          category: payload.category,
          category_id: payload.category_id,
          description: payload.description?.trim() || null,
          base_price: Number(payload.base_price) || 0,
          billing_cycle: payload.billing_cycle,
          sort_order: payload.sort_order ?? 0,
          is_active: payload.is_active ?? true,
        })
        .select("*, category_info:service_categories(id, code, name, slug)")
        .single();

      if (error) throw error;
      return data as unknown as ServiceRecord;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.all });
      queryClient.invalidateQueries({ queryKey: serviceKeys.basic });
      toast.success("Service created");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateService() {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: {
      id: string;
      name?: string;
      slug?: string;
      category?: string;
      category_id?: string | null;
      description?: string | null;
      base_price?: number;
      billing_cycle?: BillingCycle;
      sort_order?: number;
      is_active?: boolean;
    }) => {
      const { data, error } = await supabase
        .from("services")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select("*, category_info:service_categories(id, code, name, slug)")
        .single();

      if (error) throw error;
      return data as unknown as ServiceRecord;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.all });
      queryClient.invalidateQueries({ queryKey: serviceKeys.basic });
      toast.success("Service updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteService() {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("services").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.all });
      queryClient.invalidateQueries({ queryKey: serviceKeys.basic });
      toast.success("Service deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
