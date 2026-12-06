"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/providers/toast-provider";

export type CareerStatus = "draft" | "open" | "closed";
export type WorkPlace = "Onsite" | "Hybrid" | "Remote";
export type ApplicationStatus =
  | "new"
  | "reviewing"
  | "shortlisted"
  | "interview"
  | "offered"
  | "hired"
  | "rejected";

export interface CareerDepartment {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CareerEmploymentType {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CareerPost {
  id: string;
  title: string;
  slug: string;
  short_description: string;
  description: string | null;
  responsibilities: string[];
  requirements: string[];
  benefits: string[];
  department_id: string | null;
  employment_type_id: string | null;
  location: string;
  work_place: WorkPlace;
  status: CareerStatus;
  created_at: string;
  updated_at: string;
  department?: { id: string; name: string; slug: string } | null;
  employment_type?: { id: string; name: string; slug: string } | null;
}

export interface CareerApplication {
  id: string;
  career_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  working_rights: string;
  security_clearance: string | null;
  linkedin_url: string | null;
  why_this_role: string | null;
  cv_file_name: string;
  cv_file_path: string;
  cv_file_size: number | null;
  privacy_accepted: boolean;
  status: ApplicationStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
  career?: { id: string; title: string; slug: string } | null;
}

export const careerKeys = {
  posts: ["careers"] as const,
  departments: ["career-departments"] as const,
  employmentTypes: ["career-employment-types"] as const,
  applications: (careerId?: string) =>
    ["career-applications", careerId ?? "all"] as const,
};

export function slugifyCareer(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function useCareerDepartments() {
  const supabase = createClient();
  return useQuery({
    queryKey: careerKeys.departments,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("career_departments")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true });
      if (error) throw error;
      return (data ?? []) as CareerDepartment[];
    },
  });
}

export function useCreateCareerDepartment() {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (payload: {
      name: string;
      sort_order?: number;
      is_active?: boolean;
    }) => {
      const { data, error } = await supabase
        .from("career_departments")
        .insert({
          name: payload.name.trim(),
          slug: slugifyCareer(payload.name),
          sort_order: payload.sort_order ?? 0,
          is_active: payload.is_active ?? true,
        })
        .select()
        .single();
      if (error) throw error;
      return data as CareerDepartment;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: careerKeys.departments });
      toast.success("Department created");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateCareerDepartment() {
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
      sort_order?: number;
      is_active?: boolean;
    }) => {
      const patch: Record<string, unknown> = {
        ...updates,
        updated_at: new Date().toISOString(),
      };
      if (updates.name) {
        patch.name = updates.name.trim();
        patch.slug = slugifyCareer(updates.name);
      }
      const { data, error } = await supabase
        .from("career_departments")
        .update(patch)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data as CareerDepartment;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: careerKeys.departments });
      queryClient.invalidateQueries({ queryKey: careerKeys.posts });
      toast.success("Department updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteCareerDepartment() {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("career_departments")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: careerKeys.departments });
      queryClient.invalidateQueries({ queryKey: careerKeys.posts });
      toast.success("Department deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useCareerEmploymentTypes() {
  const supabase = createClient();
  return useQuery({
    queryKey: careerKeys.employmentTypes,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("career_employment_types")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true });
      if (error) throw error;
      return (data ?? []) as CareerEmploymentType[];
    },
  });
}

export function useCreateCareerEmploymentType() {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (payload: {
      name: string;
      sort_order?: number;
      is_active?: boolean;
    }) => {
      const { data, error } = await supabase
        .from("career_employment_types")
        .insert({
          name: payload.name.trim(),
          slug: slugifyCareer(payload.name),
          sort_order: payload.sort_order ?? 0,
          is_active: payload.is_active ?? true,
        })
        .select()
        .single();
      if (error) throw error;
      return data as CareerEmploymentType;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: careerKeys.employmentTypes });
      toast.success("Employment type created");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateCareerEmploymentType() {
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
      sort_order?: number;
      is_active?: boolean;
    }) => {
      const patch: Record<string, unknown> = {
        ...updates,
        updated_at: new Date().toISOString(),
      };
      if (updates.name) {
        patch.name = updates.name.trim();
        patch.slug = slugifyCareer(updates.name);
      }
      const { data, error } = await supabase
        .from("career_employment_types")
        .update(patch)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data as CareerEmploymentType;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: careerKeys.employmentTypes });
      queryClient.invalidateQueries({ queryKey: careerKeys.posts });
      toast.success("Employment type updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteCareerEmploymentType() {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("career_employment_types")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: careerKeys.employmentTypes });
      queryClient.invalidateQueries({ queryKey: careerKeys.posts });
      toast.success("Employment type deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useCareers() {
  const supabase = createClient();
  return useQuery({
    queryKey: careerKeys.posts,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("careers")
        .select(
          "*, department:career_departments(id, name, slug), employment_type:career_employment_types(id, name, slug)"
        )
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as CareerPost[];
    },
  });
}

export function useCreateCareer() {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (payload: {
      title: string;
      slug?: string;
      short_description: string;
      description?: string | null;
      responsibilities?: string[];
      requirements?: string[];
      benefits?: string[];
      department_id: string | null;
      employment_type_id: string | null;
      location: string;
      work_place: WorkPlace;
      status: CareerStatus;
    }) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { data, error } = await supabase
        .from("careers")
        .insert({
          title: payload.title.trim(),
          slug: payload.slug?.trim() || slugifyCareer(payload.title),
          short_description: payload.short_description.trim(),
          description: payload.description?.trim() || null,
          responsibilities: payload.responsibilities ?? [],
          requirements: payload.requirements ?? [],
          benefits: payload.benefits ?? [],
          department_id: payload.department_id,
          employment_type_id: payload.employment_type_id,
          location: payload.location.trim() || "Sydney, Australia",
          work_place: payload.work_place,
          status: payload.status,
          created_by: user?.id ?? null,
        })
        .select(
          "*, department:career_departments(id, name, slug), employment_type:career_employment_types(id, name, slug)"
        )
        .single();
      if (error) throw error;
      return data as unknown as CareerPost;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: careerKeys.posts });
      toast.success("Career post created");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateCareer() {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: {
      id: string;
      title?: string;
      slug?: string;
      short_description?: string;
      description?: string | null;
      responsibilities?: string[];
      requirements?: string[];
      benefits?: string[];
      department_id?: string | null;
      employment_type_id?: string | null;
      location?: string;
      work_place?: WorkPlace;
      status?: CareerStatus;
    }) => {
      const { data, error } = await supabase
        .from("careers")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select(
          "*, department:career_departments(id, name, slug), employment_type:career_employment_types(id, name, slug)"
        )
        .single();
      if (error) throw error;
      return data as unknown as CareerPost;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: careerKeys.posts });
      toast.success("Career post updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteCareer() {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("careers").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: careerKeys.posts });
      queryClient.invalidateQueries({ queryKey: careerKeys.applications() });
      toast.success("Career post deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useCareerApplications(careerId?: string) {
  const supabase = createClient();
  return useQuery({
    queryKey: careerKeys.applications(careerId),
    queryFn: async () => {
      let query = supabase
        .from("career_applications")
        .select("*, career:careers(id, title, slug)")
        .order("created_at", { ascending: false });

      if (careerId) {
        query = query.eq("career_id", careerId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as unknown as CareerApplication[];
    },
  });
}

export function useUpdateApplicationStatus() {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string;
      status: ApplicationStatus;
    }) => {
      const { error } = await supabase
        .from("career_applications")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["career-applications"] });
      toast.success("Applicant status updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteApplication() {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (app: CareerApplication) => {
      if (app.cv_file_path) {
        await supabase.storage.from("career-cvs").remove([app.cv_file_path]);
      }
      const { error } = await supabase
        .from("career_applications")
        .delete()
        .eq("id", app.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["career-applications"] });
      toast.success("Application deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export async function getCvSignedUrl(filePath: string): Promise<string> {
  const supabase = createClient();
  const { data, error } = await supabase.storage
    .from("career-cvs")
    .createSignedUrl(filePath, 60);
  if (error || !data?.signedUrl) {
    throw new Error(error?.message || "Could not generate CV download link");
  }
  return data.signedUrl;
}
