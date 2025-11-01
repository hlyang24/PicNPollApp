import { supabase } from "@/lib/supabaseClient";

export async function uploadImageToStorage(file: File) {
  const fileExt = file.name.split(".").pop();
  const fileName = `${crypto.randomUUID()}.${fileExt}`;
  const filePath = `uploads/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from("images")
    .upload(filePath, file, { cacheControl: "3600", upsert: false });

  if (uploadError) {
    console.error("upload error", uploadError);
    return null;
  }

  const { data } = supabase.storage.from("images").getPublicUrl(filePath);
  return data?.publicUrl ?? null;
}
